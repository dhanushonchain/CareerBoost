import json
import re
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).parent


@lru_cache
def load_knowledge(name: str) -> dict | list:
    if name not in {"skills", "relationships", "roles"}:
        raise ValueError("Unknown knowledge set")
    return json.loads((ROOT / f"{name}.json").read_text())


def mentions_alias(text: str, alias: str) -> bool:
    left_boundary = r"(?<![\w.])" if len(alias) <= 2 else r"(?<!\w)"
    return bool(re.search(left_boundary + re.escape(alias) + r"(?!\w)", text, re.I))
