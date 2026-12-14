"""Command-line entry point.

    python -m layer_tagger.cli tag ../fixtures/products.json
    python -m layer_tagger.cli amazon meta_Clothing_Shoes_and_Jewelry.json.gz --reviews Clothing_Shoes_and_Jewelry.json.gz --brand Columbia
    python -m layer_tagger.cli deepfashion-mm captions.json
    python -m layer_tagger.cli deepfashion2 path/to/annos/
    python -m layer_tagger.cli fashion-gen fashiongen_train.h5 --limit 5000
    python -m layer_tagger.cli avantlink --search "fleece jacket" --count 50
    python -m layer_tagger.cli avantlink --from-file saved_response.json

Every command accepts --out FILE (JSON array the web app's Catalog view can import),
--min-confidence {low,medium,high}, --evidence and --limit N.
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from typing import Any, Dict, Iterable, List

from .sources import Record
from .sources.amazon_ucsd import iter_amazon_meta, review_signals
from .sources.avantlink import extract_rows, fetch_products, iter_avantlink_rows
from .sources.deepfashion import iter_deepfashion2_annotations, iter_multimodal_captions
from .sources.fashion_gen import iter_fashion_gen
from .sources.io_utils import iter_json_lines, load_json
from .tagger import tag_product

CONF_RANK = {"none": 0, "low": 1, "medium": 2, "high": 3}


def iter_generic(path: str) -> Iterable[Record]:
    rows = load_json(path) if path.endswith(".json") else iter_json_lines(path)
    for i, r in enumerate(rows):
        yield {
            "id": r.get("id", f"row:{i}"),
            "source": r.get("source", "file"),
            "brand": r.get("brand", ""),
            "title": r.get("title") or r.get("name", ""),
            "description": r.get("description", ""),
            "specs": r.get("specs") or [],
            "url": r.get("url"),
            "meta": {},
        }


def tag_records(records: Iterable[Record], min_conf: str, evidence: bool, limit: int | None) -> List[Dict[str, Any]]:
    out = []
    for rec in records:
        if limit is not None and len(out) >= limit:
            break
        result = tag_product(rec).to_dict()
        if CONF_RANK[result["confidence"]] < CONF_RANK[min_conf]:
            continue
        row = {k: v for k, v in rec.items() if v not in (None, {}, [])}
        row.update({k: result[k] for k in ("code", "warmth", "tag", "confidence", "flags")})
        if result.get("excluded"):
            row["excluded"] = result["excluded"]
        if evidence:
            row["evidence"] = result["evidence"]
        out.append(row)
    return out


def main(argv: List[str] | None = None) -> int:
    ap = argparse.ArgumentParser(prog="layer_tagger", description="Tag garments with warmth points + B/F/D/S/H codes.")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def common(p: argparse.ArgumentParser) -> None:
        p.add_argument("--out", help="write a JSON array here instead of stdout")
        p.add_argument("--min-confidence", choices=["none", "low", "medium", "high"], default="none")
        p.add_argument("--evidence", action="store_true", help="include the evidence trail")
        p.add_argument("--limit", type=int, default=None, help="stop after N tagged records")
        p.add_argument("--summary", action="store_true", help="print a tag histogram to stderr")

    p = sub.add_parser("tag", help="generic JSON array / JSONL with title, description, specs, brand")
    p.add_argument("path"); common(p)
    p = sub.add_parser("amazon", help="UCSD Amazon metadata (.json / .json.gz)")
    p.add_argument("path"); p.add_argument("--reviews", help="matching reviews file for warmth sentiment signals")
    p.add_argument("--brand", action="append", help="keep only these brands (repeatable)")
    p.add_argument("--no-prefilter", action="store_true"); common(p)
    p = sub.add_parser("deepfashion-mm", help="DeepFashion-MultiModal captions JSON")
    p.add_argument("path"); common(p)
    p = sub.add_parser("deepfashion2", help="DeepFashion2 annotation directory (category -> slot hints only)")
    p.add_argument("path"); common(p)
    p = sub.add_parser("fashion-gen", help="Fashion-Gen .h5 (needs h5py) or JSON/JSONL export")
    p.add_argument("path"); common(p)
    p = sub.add_parser("avantlink", help="AvantLink ProductSearch (live, or a saved response)")
    p.add_argument("--search", help="search_term for a live request")
    p.add_argument("--count", type=int, default=25)
    p.add_argument("--from-file", help="tag a saved JSON response instead of calling the API"); common(p)

    a = ap.parse_args(argv)

    if a.cmd == "tag":
        records: Iterable[Record] = iter_generic(a.path)
    elif a.cmd == "amazon":
        records = list(iter_amazon_meta(a.path, brands=a.brand, prefilter=not a.no_prefilter))
        if a.reviews:
            signals = review_signals(a.reviews, {r["meta"]["asin"] for r in records})
            for r in records:
                if r["meta"]["asin"] in signals:
                    r["meta"]["review_signals"] = signals[r["meta"]["asin"]]
    elif a.cmd == "deepfashion-mm":
        records = iter_multimodal_captions(a.path)
    elif a.cmd == "deepfashion2":
        records = iter_deepfashion2_annotations(a.path)
    elif a.cmd == "fashion-gen":
        records = iter_fashion_gen(a.path)
    else:
        if a.from_file:
            rows = extract_rows(load_json(a.from_file))
        elif a.search:
            rows = fetch_products(a.search, count=a.count)
        else:
            ap.error("avantlink needs --search or --from-file")
        records = iter_avantlink_rows(rows)

    tagged = tag_records(records, a.min_confidence, a.evidence, a.limit)
    text = json.dumps(tagged, indent=2, ensure_ascii=False)
    if a.out:
        with open(a.out, "w", encoding="utf-8") as fh:
            fh.write(text)
        print(f"tagged {len(tagged)} records -> {a.out}", file=sys.stderr)
    else:
        sys.stdout.reconfigure(encoding="utf-8")  # type: ignore[attr-defined]
        print(text)
    if a.summary:
        hist = Counter(r.get("tag") or "untagged" for r in tagged)
        print("tags: " + ", ".join(f"{k} x{v}" for k, v in hist.most_common()), file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
