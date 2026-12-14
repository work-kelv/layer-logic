"""Run from tagger/python:  python -m unittest discover -s tests -v"""

import json
import unittest
from pathlib import Path

from layer_tagger import tag_product
from layer_tagger.cli import tag_records
from layer_tagger.sources.amazon_ucsd import iter_amazon_meta, review_signals
from layer_tagger.sources.avantlink import build_params, extract_rows, iter_avantlink_rows
from layer_tagger.sources.deepfashion import iter_deepfashion2_annotations, iter_multimodal_captions
from layer_tagger.sources.fashion_gen import iter_fashion_gen

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures"
SAMPLES = FIXTURES / "samples"


class SharedFixtureTest(unittest.TestCase):
    """The same expectations are asserted by src/tagger/tagger.test.ts (TS/Python parity)."""

    def test_products_fixture(self):
        cases = json.loads((FIXTURES / "products.json").read_text(encoding="utf-8"))
        for case in cases:
            with self.subTest(case["id"]):
                r = tag_product(case)
                exp = case["expected"]
                self.assertEqual(r.code, exp["code"])
                self.assertEqual(r.warmth, exp["warmth"])
                self.assertEqual(r.confidence, exp["confidence"])
                self.assertEqual(r.flags, exp["flags"])
                self.assertEqual(r.excluded is not None, exp["excluded"])


class TaggerBehaviourTest(unittest.TestCase):
    def test_fill_power_alone_does_not_set_warmth(self):
        r = tag_product({"title": "Down Jacket", "specs": ["850 fill power"]})
        self.assertEqual(r.code, "D")
        self.assertEqual(r.warmth, 6)  # baseline: fill power is quality, not quantity
        self.assertTrue(any("quality, not quantity" in e.note for e in r.evidence))

    def test_tag_format(self):
        r = tag_product({"title": "Fleece Jacket"})
        self.assertEqual(r.tag, f"{r.warmth}F")

    def test_warmth_is_clamped(self):
        r = tag_product({"title": "Expedition Down Parka", "specs": ["900 fill power", "Fill weight: 600 g"]})
        self.assertEqual(r.warmth, 10)


class AdapterTest(unittest.TestCase):
    def test_amazon_2018_prefilter_and_reviews(self):
        recs = list(iter_amazon_meta(str(SAMPLES / "amazon_meta_2018.jsonl")))
        self.assertEqual([r["meta"]["asin"] for r in recs], ["SAMPLE0001", "SAMPLE0002", "SAMPLE0004"])
        sig = review_signals(str(SAMPLES / "amazon_reviews_2018.jsonl"), {"SAMPLE0002"})
        self.assertEqual(sig["SAMPLE0002"], {"reviews": 2, "warm": 1, "cold": 1})

    def test_amazon_2014_python_literal_lines(self):
        recs = list(iter_amazon_meta(str(SAMPLES / "amazon_meta_2014.txt")))
        self.assertEqual(tag_product(recs[0]).code, "B")

    def test_deepfashion(self):
        mm = list(iter_multimodal_captions(str(SAMPLES / "deepfashion_mm_captions.json")))
        self.assertEqual(len(mm), 3)
        self.assertEqual(tag_product(mm[1]).code, "F")  # "knitted sweater": weak F signal
        df2 = list(iter_deepfashion2_annotations(str(SAMPLES / "deepfashion2_annos")))
        self.assertIn("S/H/D", df2[0]["meta"]["slot_hint"])

    def test_fashion_gen_jsonl(self):
        recs = list(iter_fashion_gen(str(SAMPLES / "fashion_gen.jsonl")))
        self.assertEqual(len(recs), 1)
        self.assertEqual(tag_product(recs[0]).code, "D")

    def test_avantlink_offline(self):
        params = build_params("fleece", "123", "456", count=10)
        self.assertEqual(params["module"], "ProductSearch")
        self.assertEqual(params["output"], "json")
        rows = extract_rows({"wrapper": json.loads((SAMPLES / "avantlink_productsearch.json").read_text(encoding="utf-8"))})
        tagged = tag_records(iter_avantlink_rows(rows), "none", False, None)
        self.assertEqual([t["code"] for t in tagged], ["S", "D"])


if __name__ == "__main__":
    unittest.main()
