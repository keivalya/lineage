"""Colour roles for reels.

Two sources, one rule: a colour means the same thing in every reel.

- Action families come from the site's tokens (src/styles/tokens.css), so a diffusion policy is
  gold in a reel and in the tree, and a regression head is mint in both.
- The reel palette adds a few hues the site doesn't need: a deep navy ground, sky blue for
  demonstrations, coral for physical objects, an indigo-to-sky ramp for density landscapes.
  Few hues, each with one job, on a flat ground: colourful, never decorative.
"""

from __future__ import annotations

import re
from functools import cache

from ..paths import TOKENS_CSS

_TOKEN = re.compile(r"--([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})\s*;")

REEL = {
    "ground": "#0C1120",  # deep navy, flat
    "ink": "#EEF1F7",
    "muted": "#98A3B8",
    "rule": "#2A3550",
    "wash": "#161E33",  # inset panels
    "grid": "#1C2640",  # floor grid
    "demo": "#6EC1FF",  # human demonstrations (sky)
    "object": "#F2896B",  # physical objects (coral)
    "object-edge": "#FFC2AE",
    "object-side": "#B95C45",  # shaded faces of extruded objects
    "noise": "#A9B2D9",  # pure noise (lavender grey)
    "valley": "#1F2A66",  # density ramp: low
    "slope": "#3D57C9",  # density ramp: middle
    "ridge": "#6EC1FF",  # density ramp: high (where the demos went, so it matches them)
    "baseline": "#56627D",  # bars for methods other than the reel's subject
}

FAMILIES = {
    "diffusion": "rep-diffusion-stroke",
    "diffusion-fill": "rep-diffusion",
    "regression": "rep-regression-stroke",
    "regression-fill": "rep-regression",
    "flow": "rep-flow-stroke",
    "tokens": "rep-tokens-discrete-stroke",
    "video": "rep-video-stroke",
    "latent": "rep-latent-stroke",
}

ROLES = {**{k: k for k in REEL}, **FAMILIES}


@cache
def tokens() -> dict[str, str]:
    """Every `--name: #rrggbb;` custom property in tokens.css, keyed by name."""
    found = {name: value.upper() for name, value in _TOKEN.findall(TOKENS_CSS.read_text())}
    if not found:
        raise RuntimeError(f"no colour tokens found in {TOKENS_CSS}")
    return found


def token(name: str) -> str:
    try:
        return tokens()[name]
    except KeyError:
        raise KeyError(f"token --{name} is not defined in {TOKENS_CSS}") from None


def role(name: str) -> str:
    if name in REEL:
        return REEL[name]
    if name in FAMILIES:
        return token(FAMILIES[name])
    raise KeyError(f"unknown colour role {name!r}")
