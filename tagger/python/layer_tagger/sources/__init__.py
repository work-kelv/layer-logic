"""Source adapters. Each yields normalized product records:

    {"id", "source", "brand", "title", "description", "specs", "url", "meta"}

which the CLI passes through `tag_product`. Adapters never download anything themselves
(except avantlink.fetch_products, which calls the live API only when you ask it to):
download the datasets yourself from the URLs in the README and point the CLI at the files.
"""

import re
from typing import Any, Dict, List

Record = Dict[str, Any]

# Cheap pre-filter so multi-million-row dumps are cut down to plausible layering garments.
LAYER_KEYWORDS = re.compile(
    r"\b(jacket|parka|coat|fleece|hoody|hoodie|pullover|vest|gilet|base ?layer|thermal|leggings|"
    r"tights|long underwear|heattech|merino|shell|anorak|puff(er|y)?|down|insulated|midlayer|mid-layer)\b",
    re.IGNORECASE,
)


def looks_like_layer(*texts: str) -> bool:
    return any(t and LAYER_KEYWORDS.search(t) for t in texts)


def as_text_list(value: Any) -> List[str]:
    """Datasets mix strings, lists of strings and nested lists; flatten to a list of strings."""
    if value is None:
        return []
    if isinstance(value, (bytes, bytearray)):
        return [value.decode("utf-8", errors="replace")]
    if isinstance(value, str):
        return [value] if value.strip() else []
    if isinstance(value, (list, tuple)):
        out: List[str] = []
        for v in value:
            out.extend(as_text_list(v))
        return out
    return [str(value)]
