"""Layer Logic auto-tagger: product text -> warmth points (1-10) + function code (B/F/D/S/H)."""

from .tagger import ProductInput, TagResult, load_rules, tag_product

__all__ = ["ProductInput", "TagResult", "load_rules", "tag_product"]
