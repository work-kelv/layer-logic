"""AvantLink Affiliate API: live retail product feeds.

  API docs: https://www.avantlink.com/api.php
  Integration guide: https://support.avantlink.com/hc/en-us/articles/203644699-Affiliate-API-Technical-Integration

Uses the ProductSearch module. Required parameters: `module`, `affiliate_id`, `website_id`,
`search_term`. We request `output=json` and the result fields listed in RESULT_FIELDS. The
documented frequency limit is 3600 requests/hour and 15000/day. Credentials are read from the
environment (AVANTLINK_AFFILIATE_ID, AVANTLINK_WEBSITE_ID), never from source code.
Check the response shape against your account's live output before relying on it.
"""

import json
import os
import urllib.parse
import urllib.request
from typing import Any, Dict, Iterator, List, Optional

from . import Record, as_text_list

# The api.php help pages currently show the classic.avantlink.com host as the base URL; override
# with AVANTLINK_API_BASE if your account's docs say otherwise.
API_BASE = os.environ.get("AVANTLINK_API_BASE", "https://www.avantlink.com/api.php")
RESULT_FIELDS = [
    "Product Id", "Product Name", "Brand Name", "Abbreviated Description", "Short Description",
    "Description", "Category Name", "Subcategory Name", "Retail Price", "Sale Price",
    "Buy URL", "Medium Image", "Merchant Name",
]


def build_params(search_term: str, affiliate_id: str, website_id: str, count: int = 25, base: int = 0) -> Dict[str, str]:
    return {
        "module": "ProductSearch",
        "affiliate_id": affiliate_id,
        "website_id": website_id,
        "search_term": search_term,
        "search_results_count": str(count),
        "search_results_base": str(base),
        "search_results_fields": "|".join(RESULT_FIELDS),
        "output": "json",
    }


def fetch_products(search_term: str, count: int = 25, affiliate_id: Optional[str] = None,
                   website_id: Optional[str] = None, timeout: float = 30.0) -> List[Dict[str, Any]]:
    affiliate_id = affiliate_id or os.environ.get("AVANTLINK_AFFILIATE_ID")
    website_id = website_id or os.environ.get("AVANTLINK_WEBSITE_ID")
    if not affiliate_id or not website_id:
        raise SystemExit("Set AVANTLINK_AFFILIATE_ID and AVANTLINK_WEBSITE_ID (or pass them explicitly).")
    url = f"{API_BASE}?{urllib.parse.urlencode(build_params(search_term, affiliate_id, website_id, count))}"
    req = urllib.request.Request(url, headers={"User-Agent": "layer-logic-tagger/0.1"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return extract_rows(json.loads(resp.read().decode("utf-8")))


def extract_rows(payload: Any) -> List[Dict[str, Any]]:
    """Accept either a bare list of product objects or an object wrapping one."""
    if isinstance(payload, list):
        return [r for r in payload if isinstance(r, dict)]
    if isinstance(payload, dict):
        for value in payload.values():
            rows = extract_rows(value)
            if rows:
                return rows
    return []


def iter_avantlink_rows(rows: List[Dict[str, Any]]) -> Iterator[Record]:
    for i, row in enumerate(rows):
        description = next((d for d in as_text_list([row.get("Description"), row.get("Short Description"),
                                                      row.get("Abbreviated Description")]) if d), "")
        yield {
            "id": f"avantlink:{row.get('Product Id', i)}",
            "source": "avantlink",
            "brand": str(row.get("Brand Name", "") or ""),
            "title": str(row.get("Product Name", "") or ""),
            "description": description,
            "specs": as_text_list([row.get("Category Name"), row.get("Subcategory Name")]),
            "url": row.get("Buy URL") or None,
            "meta": {k: row.get(k) for k in ("Retail Price", "Sale Price", "Merchant Name", "Medium Image") if row.get(k)},
        }
