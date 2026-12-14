/**
 * Rule-based auto-tagger: product text -> warmth points (1–10) + function code (B/F/D/S/H).
 *
 * The algorithm is deliberately simple and explainable; every decision is recorded as
 * Evidence so a human can audit (and override) it. It is mirrored line-for-line in
 * tagger/python/layer_tagger/tagger.py, and both read tagger/rules.json. Keep them in sync:
 * tagger/fixtures/products.json is the shared parity test.
 */
import type { FunctionCode } from "../domain/types";
import { DEFAULT_RULES, type DeltaRule, type TaggerRules, type Thresholds } from "./rules";
import type { Confidence, Evidence, ProductInput, TagResult } from "./types";

const regexCache = new Map<string, RegExp>();
function re(pattern: string): RegExp {
  let r = regexCache.get(pattern);
  if (!r) {
    r = new RegExp(pattern, "i");
    regexCache.set(pattern, r);
  }
  return r;
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-–]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

export function lookup(thresholds: Thresholds, value: number): number {
  for (const [limit, points] of thresholds) {
    if (value <= limit) return points;
  }
  return thresholds[thresholds.length - 1][1];
}

const clamp = (n: number) => Math.max(1, Math.min(10, Math.round(n)));

function emptyScores(): Record<FunctionCode, number> {
  return { B: 0, F: 0, D: 0, S: 0, H: 0 };
}

function scoreFunctions(title: string, body: string, rules: TaggerRules, evidence: Evidence[]) {
  const scores = emptyScores();
  for (const code of rules.precedence) {
    for (const rule of rules.functionRules[code]) {
      const r = re(rule.pattern);
      const inTitle = r.exec(title);
      const m = inTitle ?? r.exec(body);
      if (!m) continue;
      const value = inTitle ? rule.weight * rules.titleWeightMultiplier : rule.weight;
      scores[code] += value;
      evidence.push({ kind: "function", code, match: m[0], note: inTitle ? "title match" : "description/spec match", value, effect: "add" });
    }
  }
  return scores;
}

function pickCode(scores: Record<FunctionCode, number>, precedence: FunctionCode[]) {
  // Sort by score desc; ties fall back to precedence order (H > S > D > F > B by default).
  const ranked = [...precedence].sort((a, b) => scores[b] - scores[a] || precedence.indexOf(a) - precedence.indexOf(b));
  return { top: ranked[0], second: ranked[1] };
}

function applyDeltas(list: DeltaRule[], text: string, mode: "strongest" | "sum", numericUsed: boolean, code: FunctionCode, evidence: Evidence[]): number {
  const hits: { rule: DeltaRule; match: string }[] = [];
  for (const rule of list) {
    if (mode === "sum" && rule.skipWhenNumeric && numericUsed) continue;
    const m = re(rule.pattern).exec(text);
    if (m) hits.push({ rule, match: m[0] });
  }
  if (hits.length === 0) return 0;
  const chosen =
    mode === "sum"
      ? hits
      : [hits.reduce((best, h) => (Math.abs(h.rule.delta) > Math.abs(best.rule.delta) ? h : best))];
  let total = 0;
  for (const h of chosen) {
    total += h.rule.delta;
    evidence.push({ kind: "warmth", code, match: h.match, note: h.rule.label, value: h.rule.delta, effect: "add" });
  }
  return total;
}

export function computeWarmth(code: FunctionCode, text: string, rules: TaggerRules, evidence: Evidence[]): number {
  const rule = rules.warmth[code];
  let points = rule.baseline;
  let numericUsed = false;
  const np = rules.numericPatterns;

  if (rule.numeric?.kind === "gsm") {
    const m = re(np.gsm).exec(text);
    if (m) {
      const gsm = Number(m[1]);
      points = lookup(rule.numeric.thresholds, gsm);
      numericUsed = true;
      evidence.push({ kind: "warmth", code, match: m[0], note: `fabric weight ${gsm} g/m² sets base points`, value: points, effect: "set" });
    }
  } else if (rule.numeric?.kind === "insulation") {
    const n = rule.numeric;
    const fpMatch = re(np.fillPower).exec(text);
    const fwMatch = re(np.fillWeight).exec(text);
    const swMatch = re(np.syntheticWeight).exec(text);
    const fillPower = fpMatch ? Number(fpMatch[1]) : null;
    const fillWeight = fwMatch ? Number(fwMatch[1] ?? fwMatch[2]) : null;
    if (fillWeight !== null) {
      const fp = fillPower ?? n.referenceFillPower;
      const equivalent = (fillWeight * fp) / n.referenceFillPower;
      points = lookup(n.downThresholds, equivalent);
      numericUsed = true;
      evidence.push({
        kind: "warmth",
        code,
        match: fwMatch![0],
        note: `${fillWeight} g × ${fp} fp ≈ ${Math.round(equivalent)} g of ${n.referenceFillPower}-fill equivalent`,
        value: points,
        effect: "set",
      });
    } else if (swMatch) {
      const grams = Number(swMatch[1]);
      points = lookup(n.syntheticThresholds, grams);
      numericUsed = true;
      evidence.push({ kind: "warmth", code, match: swMatch[0], note: `synthetic insulation ${grams} g/m² sets base points`, value: points, effect: "set" });
    } else if (fillPower !== null) {
      evidence.push({ kind: "warmth", code, match: fpMatch![0], note: `fill power ${fillPower} describes quality, not quantity: no fill weight given`, value: 0, effect: "add" });
    }
  }

  if (!numericUsed) points += applyDeltas(rule.weightClass, text, "strongest", numericUsed, code, evidence);
  points += applyDeltas(rule.features, text, "sum", numericUsed, code, evidence);
  return clamp(points);
}

function confidenceFor(top: number, second: number, rules: TaggerRules): Confidence {
  if (top <= 0) return "none";
  if (top >= rules.confidence.high.minScore && top - second >= rules.confidence.high.minMargin) return "high";
  if (top >= rules.confidence.medium.minScore) return "medium";
  return "low";
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export function tagProduct(input: ProductInput, rules: TaggerRules = DEFAULT_RULES): TagResult {
  const title = normalize(input.title ?? "");
  const body = normalize([input.description ?? "", ...(input.specs ?? [])].join(" . "));
  const full = `${title} . ${body}`;
  const evidence: Evidence[] = [];
  const flags: string[] = [];

  for (const ex of rules.exclude) {
    const m = re(ex.pattern).exec(title);
    if (m) {
      return { code: null, warmth: null, tag: null, confidence: "none", scores: emptyScores(), evidence: [], flags: [], excluded: `${ex.reason} ("${m[0]}")` };
    }
  }

  const raw = scoreFunctions(title, body, rules, evidence);
  const scores = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, round1(v)])) as Record<FunctionCode, number>;
  const { top, second } = pickCode(scores, rules.precedence);
  const confidence = confidenceFor(scores[top], scores[second], rules);
  if (confidence === "none") {
    return { code: null, warmth: null, tag: null, confidence, scores, evidence, flags: ["no-function-signal"] };
  }

  if ((top === "H" || top === "S") && scores.D >= rules.insulatedShell.minInsulationScore) flags.push("insulated-shell");
  if (confidence === "low") flags.push("needs-review");

  const warmth = computeWarmth(top, full, rules, evidence);
  return { code: top, warmth, tag: `${warmth}${top}`, confidence, scores, evidence, flags };
}
