"""Static Roboto Flex instances for Manim, cut from the site's self-hosted variable font.

Pango cannot set variable-font axes through Manim, so each typographic role gets its own
static instance with a unique family name. The source is the committed woff2 subset, so this
runs offline and matches the site. Roboto Flex is SIL OFL 1.1 (src/styles/fonts/OFL.txt).
"""

from __future__ import annotations

from functools import cache
from pathlib import Path

from ..paths import CACHE, FONT_DIR

# role -> (family name, axis coordinates). GRAD -25 matches the site's dark-ground weight fix.
INSTANCES: dict[str, tuple[str, dict[str, float]]] = {
    "text": ("Lineage Reel Text", {"wght": 480, "wdth": 100, "GRAD": -25}),
    "strong": ("Lineage Reel Strong", {"wght": 640, "wdth": 100, "GRAD": -25}),
    "label": ("Lineage Reel Label", {"wght": 520, "wdth": 78, "GRAD": -25}),
    "display": ("Lineage Reel Display", {"wght": 620, "wdth": 135, "GRAD": -25}),
}

SOURCE = FONT_DIR / "roboto-flex-latin.woff2"


def _build(family: str, axes: dict[str, float], target: Path) -> None:
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont

    font = TTFont(SOURCE)
    font.flavor = None
    static = instantiateVariableFont(font, axes)
    names = static["name"]
    ps = family.replace(" ", "")
    for record in list(names.names):
        if record.nameID in (16, 17, 25):
            names.removeNames(nameID=record.nameID)
    names.setName(family, 1, 3, 1, 0x409)
    names.setName("Regular", 2, 3, 1, 0x409)
    names.setName(f"{family} Regular", 4, 3, 1, 0x409)
    names.setName(f"{ps}-Regular", 6, 3, 1, 0x409)
    names.setName(f"{family};Regular", 3, 3, 1, 0x409)
    static["OS/2"].usWeightClass = 400
    static["OS/2"].usWidthClass = 5
    static.save(target)


@cache
def ensure_fonts() -> dict[str, str]:
    """Build (once) and register every instance. Returns role -> family name."""
    import manimpango

    out = CACHE / "fonts"
    out.mkdir(parents=True, exist_ok=True)
    families: dict[str, str] = {}
    for role, (family, axes) in INSTANCES.items():
        target = out / f"{family.replace(' ', '')}.ttf"
        if not target.exists() or target.stat().st_mtime < SOURCE.stat().st_mtime:
            _build(family, axes, target)
        if not manimpango.register_font(str(target)):
            raise RuntimeError(f"could not register font {target}")
        families[role] = family
    available = set(manimpango.list_fonts())
    missing = [f for f in families.values() if f not in available]
    if missing:
        raise RuntimeError(f"fonts registered but not visible to Pango: {missing}")
    return families


def family(role: str) -> str:
    return ensure_fonts()[role]
