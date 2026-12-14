"""Small file helpers shared by the adapters."""

import ast
import gzip
import json
from pathlib import Path
from typing import Any, Dict, Iterator


def open_text(path: str):
    p = Path(path)
    if p.suffix == ".gz":
        return gzip.open(p, "rt", encoding="utf-8")
    return open(p, encoding="utf-8")


def iter_json_lines(path: str) -> Iterator[Dict[str, Any]]:
    """One object per line. Falls back to ast.literal_eval for the older UCSD dumps,
    which are Python dict literals rather than strict JSON."""
    with open_text(path) as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                yield json.loads(line)
            except json.JSONDecodeError:
                yield ast.literal_eval(line)


def load_json(path: str) -> Any:
    with open_text(path) as fh:
        return json.load(fh)
