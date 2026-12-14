"""Fashion-Gen (product images + expert descriptions).

  https://github.com/menardai/FashionGenAttnGAN
  https://github.com/Wlodder/Fashion-Gen

The dataset itself is distributed as HDF5 files (access terms set by its authors). Common keys
include `input_name`, `input_description`, `input_category`, `input_subcategory` and
`input_brand`, stored as byte strings; inspect your copy with `h5py.File(path).keys()`.
Reading .h5 needs `pip install h5py` (optional). A JSONL/JSON export with the same column names
also works, without h5py.
"""

from pathlib import Path
from typing import Any, Iterator, Optional

from . import Record, as_text_list, looks_like_layer
from .io_utils import iter_json_lines, load_json

FIELDS = {
    "title": "input_name",
    "description": "input_description",
    "category": "input_category",
    "subcategory": "input_subcategory",
    "brand": "input_brand",
}


def _first(value: Any) -> str:
    items = as_text_list(value)
    return items[0].strip() if items else ""


def _rows_from_h5(path: str, limit: Optional[int]) -> Iterator[dict]:
    try:
        import h5py  # type: ignore
    except ImportError as exc:  # pragma: no cover - depends on environment
        raise SystemExit("Reading Fashion-Gen .h5 files needs h5py: pip install h5py") from exc
    with h5py.File(path, "r") as f:
        present = {name: col for name, col in FIELDS.items() if col in f}
        n = len(f[present["title"]])
        for i in range(n if limit is None else min(n, limit)):
            yield {col: f[col][i] for col in present.values()}


def iter_fashion_gen(path: str, limit: Optional[int] = None, prefilter: bool = True) -> Iterator[Record]:
    suffix = Path(path).suffix.lower()
    if suffix in (".h5", ".hdf5"):
        rows: Any = _rows_from_h5(path, limit)
    elif suffix == ".json":
        rows = load_json(path)
    else:
        rows = iter_json_lines(path)
    for i, row in enumerate(rows):
        if limit is not None and i >= limit:
            break
        title = _first(row.get(FIELDS["title"]))
        category = " / ".join(filter(None, [_first(row.get(FIELDS["category"])), _first(row.get(FIELDS["subcategory"]))]))
        if not title or (prefilter and not looks_like_layer(title, category)):
            continue
        yield {
            "id": f"fashion-gen:{i}",
            "source": "fashion-gen",
            "brand": _first(row.get(FIELDS["brand"])),
            "title": title,
            "description": _first(row.get(FIELDS["description"])),
            "specs": [],
            "url": None,
            "meta": {"category": category},
        }
