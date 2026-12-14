"""Rule-based auto-tagger, a line-for-line mirror of src/tagger/tagger.ts.

Both implementations read ../../rules.json (tagger/rules.json). The shared fixture file
tagger/fixtures/products.json is the parity test: if you change one implementation,
run both test suites.
"""

from __future__ import annotations

import json
import re
from dataclasses import asdict, dataclass, field
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, List, Optional, Sequence, Tuple

RULES_PATH = Path(__file__).resolve().parents[2] / "rules.json"
CODES = ("B", "F", "D", "S", "H")


@dataclass
class ProductInput:
    title: str
    description: str = ""
    specs: Sequence[str] = ()
    brand: str = ""


@dataclass
class Evidence:
    kind: str  # "function" | "warmth"
    code: Optional[str]
    match: str
    note: str
    value: float
    effect: str = "add"  # "add" (score/delta) or "set" (numeric spec sets base points)


@dataclass
class TagResult:
    code: Optional[str]
    warmth: Optional[int]
    tag: Optional[str]
    confidence: str  # high | medium | low | none
    scores: Dict[str, float]
    evidence: List[Evidence] = field(default_factory=list)
    flags: List[str] = field(default_factory=list)
    excluded: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        if d["excluded"] is None:
            del d["excluded"]
        return d


@lru_cache(maxsize=4)
def load_rules(path: str = str(RULES_PATH)) -> Dict[str, Any]:
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


@lru_cache(maxsize=None)
def _re(pattern: str) -> "re.Pattern[str]":
    return re.compile(pattern, re.IGNORECASE)


def normalize(text: str) -> str:
    text = text.lower()
    text = re.sub("[\u2018\u2019]", "'", text)
    text = re.sub("[\u201c\u201d]", '"', text)
    text = re.sub("[\u2010-\u2013]", "-", text)
    return re.sub(r"\s+", " ", text).strip()


def lookup(thresholds: Sequence[Tuple[float, int]], value: float) -> int:
    for limit, points in thresholds:
        if value <= limit:
            return points
    return thresholds[-1][1]


def _clamp(n: float) -> int:
    return max(1, min(10, int(round(n))))


def _empty_scores() -> Dict[str, float]:
    return {c: 0.0 for c in CODES}


def _score_functions(title: str, body: str, rules: Dict[str, Any], evidence: List[Evidence]) -> Dict[str, float]:
    scores = _empty_scores()
    for code in rules["precedence"]:
        for rule in rules["functionRules"][code]:
            r = _re(rule["pattern"])
            in_title = r.search(title)
            m = in_title or r.search(body)
            if not m:
                continue
            value = rule["weight"] * rules["titleWeightMultiplier"] if in_title else rule["weight"]
            scores[code] += value
            evidence.append(Evidence("function", code, m.group(0), "title match" if in_title else "description/spec match", value))
    return scores


def _pick_code(scores: Dict[str, float], precedence: List[str]) -> Tuple[str, str]:
    ranked = sorted(precedence, key=lambda c: (-scores[c], precedence.index(c)))
    return ranked[0], ranked[1]


def _apply_deltas(rules_list, text: str, mode: str, numeric_used: bool, code: str, evidence: List[Evidence]) -> int:
    hits = []
    for rule in rules_list:
        if mode == "sum" and rule.get("skipWhenNumeric") and numeric_used:
            continue
        m = _re(rule["pattern"]).search(text)
        if m:
            hits.append((rule, m.group(0)))
    if not hits:
        return 0
    if mode == "sum":
        chosen = hits
    else:
        best = hits[0]
        for h in hits[1:]:
            if abs(h[0]["delta"]) > abs(best[0]["delta"]):
                best = h
        chosen = [best]
    total = 0
    for rule, match in chosen:
        total += rule["delta"]
        evidence.append(Evidence("warmth", code, match, rule["label"], rule["delta"]))
    return total


def compute_warmth(code: str, text: str, rules: Dict[str, Any], evidence: List[Evidence]) -> int:
    rule = rules["warmth"][code]
    points = rule["baseline"]
    numeric_used = False
    np_ = rules["numericPatterns"]
    numeric = rule.get("numeric")

    if numeric and numeric["kind"] == "gsm":
        m = _re(np_["gsm"]).search(text)
        if m:
            gsm = int(m.group(1))
            points = lookup(numeric["thresholds"], gsm)
            numeric_used = True
            evidence.append(Evidence("warmth", code, m.group(0), f"fabric weight {gsm} g/m² sets base points", points, "set"))
    elif numeric and numeric["kind"] == "insulation":
        fp_m = _re(np_["fillPower"]).search(text)
        fw_m = _re(np_["fillWeight"]).search(text)
        sw_m = _re(np_["syntheticWeight"]).search(text)
        fill_power = int(fp_m.group(1)) if fp_m else None
        fill_weight = int(fw_m.group(1) or fw_m.group(2)) if fw_m else None
        ref = numeric["referenceFillPower"]
        if fill_weight is not None:
            fp = fill_power if fill_power is not None else ref
            equivalent = fill_weight * fp / ref
            points = lookup(numeric["downThresholds"], equivalent)
            numeric_used = True
            note = f"{fill_weight} g × {fp} fp ≈ {int(equivalent + 0.5)} g of {ref}-fill equivalent"
            evidence.append(Evidence("warmth", code, fw_m.group(0), note, points, "set"))
        elif sw_m:
            grams = int(sw_m.group(1))
            points = lookup(numeric["syntheticThresholds"], grams)
            numeric_used = True
            evidence.append(Evidence("warmth", code, sw_m.group(0), f"synthetic insulation {grams} g/m² sets base points", points, "set"))
        elif fill_power is not None:
            note = f"fill power {fill_power} describes quality, not quantity: no fill weight given"
            evidence.append(Evidence("warmth", code, fp_m.group(0), note, 0))

    if not numeric_used:
        points += _apply_deltas(rule["weightClass"], text, "strongest", numeric_used, code, evidence)
    points += _apply_deltas(rule["features"], text, "sum", numeric_used, code, evidence)
    return _clamp(points)


def _confidence(top: float, second: float, rules: Dict[str, Any]) -> str:
    if top <= 0:
        return "none"
    c = rules["confidence"]
    if top >= c["high"]["minScore"] and top - second >= c["high"]["minMargin"]:
        return "high"
    if top >= c["medium"]["minScore"]:
        return "medium"
    return "low"


def tag_product(product: ProductInput | Dict[str, Any], rules: Optional[Dict[str, Any]] = None) -> TagResult:
    if isinstance(product, dict):
        product = ProductInput(
            title=product.get("title", "") or "",
            description=product.get("description", "") or "",
            specs=product.get("specs") or (),
            brand=product.get("brand", "") or "",
        )
    rules = rules or load_rules()
    title = normalize(product.title or "")
    body = normalize(" . ".join([product.description or "", *product.specs]))
    full = f"{title} . {body}"
    evidence: List[Evidence] = []
    flags: List[str] = []

    for ex in rules["exclude"]:
        m = _re(ex["pattern"]).search(title)
        if m:
            return TagResult(None, None, None, "none", _empty_scores(), [], [], f'{ex["reason"]} ("{m.group(0)}")')

    raw = _score_functions(title, body, rules, evidence)
    scores = {k: round(v, 1) for k, v in raw.items()}
    top, second = _pick_code(scores, rules["precedence"])
    confidence = _confidence(scores[top], scores[second], rules)
    if confidence == "none":
        return TagResult(None, None, None, confidence, scores, evidence, ["no-function-signal"])

    if top in ("H", "S") and scores["D"] >= rules["insulatedShell"]["minInsulationScore"]:
        flags.append("insulated-shell")
    if confidence == "low":
        flags.append("needs-review")

    warmth = compute_warmth(top, full, rules, evidence)
    return TagResult(top, warmth, f"{warmth}{top}", confidence, scores, evidence, flags)
