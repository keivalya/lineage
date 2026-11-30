"""Filesystem locations shared by the reel pipeline."""

from pathlib import Path

REELS = Path(__file__).resolve().parent.parent
REPO = REELS.parent
SCHEMAS = REELS / "schemas"
LIBRARY = REELS / "library"  # one folder per reel: library/<reel-id>/
REGISTRY = REELS / "registry.json"  # generated index of every reel; the site reads this
PLAN = REELS / "plan.json"  # which papers get reels, in which batch
CACHE = REELS / ".cache"
TOKENS_CSS = REPO / "src" / "styles" / "tokens.css"
FONT_DIR = REPO / "src" / "styles" / "fonts"
PUBLIC_REELS = REPO / "public" / "reels"


def reel_dir(reel_id: str) -> Path:
    path = LIBRARY / reel_id
    if not path.is_dir():
        raise FileNotFoundError(f"no reel directory at {path}")
    return path


def out_dir(reel_id: str) -> Path:
    path = reel_dir(reel_id) / "out"
    path.mkdir(exist_ok=True)
    return path
