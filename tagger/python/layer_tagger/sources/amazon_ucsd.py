"""UCSD Amazon review data (McAuley lab).

  2018 release: https://cseweb.ucsd.edu/~jmcauley/datasets/amazon_v2/
  Older (2014) release: https://cseweb.ucsd.edu/~jmcauley/datasets/amazon/links.html

Use the *metadata* file of the clothing category (e.g. "Clothing, Shoes and Jewelry") for
titles/descriptions. Optionally pass the matching *reviews* file to collect warmth sentiment
signals. Both are gzipped, one record per line. The 2018 metadata has `title`, `brand`,
`feature` (list), `description` (list), `category` (list); the 2014 metadata has `title`,
`brand`, `description` (string), `categories` (list of lists) and is a Python literal per line.
Check field names against the files you actually download.
"""

import re
from collections import defaultdict
from typing import Dict, Iterable, Iterator, Optional, Set

from . import Record, as_text_list, looks_like_layer
from .io_utils import iter_json_lines

WARM_RE = re.compile(r"\b(very warm|so warm|super warm|toasty|kept me warm|warmest)\b", re.I)
COLD_RE = re.compile(r"\b(not (very |that )?warm|wasn'?t warm|still cold|freezing in it|too thin)\b", re.I)


def iter_amazon_meta(path: str, brands: Optional[Iterable[str]] = None, prefilter: bool = True) -> Iterator[Record]:
    wanted = {b.lower() for b in brands} if brands else None
    for row in iter_json_lines(path):
        title = " ".join(as_text_list(row.get("title")))
        brand = " ".join(as_text_list(row.get("brand")))
        if not title:
            continue
        if wanted and brand.lower() not in wanted:
            continue
        categories = as_text_list(row.get("category") or row.get("categories"))
        if prefilter and not looks_like_layer(title, " ".join(categories)):
            continue
        yield {
            "id": f"amazon:{row.get('asin', '')}",
            "source": "amazon-ucsd",
            "brand": brand,
            "title": title,
            "description": " ".join(as_text_list(row.get("description"))),
            "specs": as_text_list(row.get("feature")),
            "url": None,
            "meta": {"asin": row.get("asin"), "categories": categories},
        }


def review_signals(path: str, asins: Set[str]) -> Dict[str, Dict[str, int]]:
    """Count warm vs cold phrases in reviews for the given ASINs.

    The result is attached as evidence only; it never changes the rule-based points.
    Use it to find items whose tags deserve a manual second look."""
    counts: Dict[str, Dict[str, int]] = defaultdict(lambda: {"reviews": 0, "warm": 0, "cold": 0})
    for row in iter_json_lines(path):
        asin = row.get("asin")
        if asin not in asins:
            continue
        text = f"{row.get('summary', '')} {row.get('reviewText', '')}"
        c = counts[asin]
        c["reviews"] += 1
        # Check "cold" first: "not very warm" contains "very warm".
        if COLD_RE.search(text):
            c["cold"] += 1
        elif WARM_RE.search(text):
            c["warm"] += 1
    return dict(counts)
