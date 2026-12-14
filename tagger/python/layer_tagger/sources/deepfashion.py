"""DeepFashion family.

  Project page: https://liuziwei7.github.io/projects/DeepFashion.html
  DeepFashion2: https://github.com/switchablenorms/deepfashion2
  DeepFashion-MultiModal: https://github.com/yumingj/deepfashion-multimodal

These are image datasets, so text is thin:
  * DeepFashion-MultiModal ships a captions JSON ({image_name: caption}); captions mention
    garment type and fabric, which the tagger can use (expect low/medium confidence).
  * DeepFashion2 annotations (one JSON per image, items under "item1", "item2", ...) carry only a
    `category_name`. We can't infer warmth from that, so records get a coarse `slot_hint` that is
    useful for joining image-side labels onto text-side records.
Check the file layout against the release you download; follow each repo's licence/access terms.
"""

import json
import re
from pathlib import Path
from typing import Iterator, Optional

from . import Record

DF2_SLOT_HINTS = {
    "long sleeve outwear": "outer: shell or insulator (S/H/D), needs text to decide",
    "short sleeve outwear": "outer, light: probably S or F",
    "long sleeve top": "base or mid (B/F), needs text to decide",
    "short sleeve top": "not a winter layer",
    "trousers": "bottoms (outside the 3-slot top-half model)",
}

_SENTENCE = re.compile(r"(?<=[.!?])\s+")


def iter_multimodal_captions(path: str, outer_only: bool = False) -> Iterator[Record]:
    with open(path, encoding="utf-8") as fh:
        captions = json.load(fh)
    for image, caption in captions.items():
        if outer_only and not re.search(r"\b(jacket|coat|sweater|hoodie|outer)", caption, re.I):
            continue
        sentences = _SENTENCE.split(caption.strip())
        yield {
            "id": f"deepfashion-mm:{image}",
            "source": "deepfashion-multimodal",
            "brand": "",
            "title": sentences[0] if sentences else caption,
            "description": " ".join(sentences[1:]),
            "specs": [],
            "url": None,
            "meta": {"image": image},
        }


def slot_hint(category_name: str) -> Optional[str]:
    return DF2_SLOT_HINTS.get(category_name.strip().lower())


def iter_deepfashion2_annotations(anno_dir: str) -> Iterator[Record]:
    for path in sorted(Path(anno_dir).glob("*.json")):
        with open(path, encoding="utf-8") as fh:
            anno = json.load(fh)
        for key, item in anno.items():
            if not key.startswith("item") or not isinstance(item, dict):
                continue
            category = str(item.get("category_name", ""))
            yield {
                "id": f"deepfashion2:{path.stem}:{key}",
                "source": "deepfashion2",
                "brand": "",
                "title": category,
                "description": "",
                "specs": [],
                "url": None,
                "meta": {"image": f"{path.stem}.jpg", "category_id": item.get("category_id"), "slot_hint": slot_hint(category)},
            }
