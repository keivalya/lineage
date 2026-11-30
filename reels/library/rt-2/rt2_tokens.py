"""Text-side pieces for the RT-2 reel: token tiles, a line of action tokens, the 256-bin ruler,
and the uniform binning that turns a motion into eight integers.

Binning follows the paper (§3.2): each continuous dimension is cut into 256 uniform bins and an
action is written as 8 integers, "terminate dx dy dz drx dry drz gripper". The ranges below are
assumed for the drawing; the paper does not give them.
"""

from __future__ import annotations

import numpy as np
from manim import LEFT, RIGHT, Line, RoundedRectangle, VGroup

from lineage_reels.design import theme
from lineage_reels.primitives.text import text

N_BINS = 256
POS_RANGE = 1.0  # world units per step, each way (assumed for the drawing)
ROT_RANGE = 0.5  # radians per step, each way (assumed)
GRIP_RANGE = (0.0, 2.0)  # gripper opening in the arm primitive's units (assumed)

TILE_W, TILE_H, TILE_GAP = 0.74, 0.6, 0.06
NUMBER_SIZE = 29
WORD_SIZE = 30


def to_bin(value: float, lo: float, hi: float) -> int:
    """Uniform 256-bin discretization of value in [lo, hi]."""
    f = (float(value) - lo) / (hi - lo)
    return int(np.clip(np.floor(f * N_BINS), 0, N_BINS - 1))


def bin_center(b: int, lo: float, hi: float) -> float:
    return lo + (b + 0.5) * (hi - lo) / N_BINS


def action_tokens(dpos, drot=(0.0, 0.0, 0.0), grip: float = 1.0, flag: int = 1) -> list[int]:
    """The eight integers of one action: flag, three position deltas, three rotation deltas, gripper."""
    out = [int(flag)]
    out += [to_bin(v, -POS_RANGE, POS_RANGE) for v in dpos]
    out += [to_bin(v, -ROT_RANGE, ROT_RANGE) for v in drot]
    out += [to_bin(grip, *GRIP_RANGE)]
    return out


class Tile(VGroup):
    """One token: a rounded box with its text. Number tokens are outlined in the token colour,
    word tokens in muted grey, so the two read differently without relying on colour alone
    (numbers are set in the strong instance, words in the text instance)."""

    def __init__(self, content: str, kind: str = "number", width: float | None = None, height: float = TILE_H, size: float | None = None):
        super().__init__()
        self.kind = kind
        self.content = content
        label = text(content, role="strong" if kind == "number" else "text", size=size or (NUMBER_SIZE if kind == "number" else WORD_SIZE), color="ink")
        w = width if width is not None else (TILE_W if kind == "number" else max(TILE_W, label.width + 0.3))
        box = RoundedRectangle(width=w, height=height, corner_radius=0.1)
        stroke = theme.role("tokens") if kind == "number" else theme.role("muted")
        box.set_stroke(stroke, width=3, opacity=1).set_fill(theme.role("wash"), opacity=1)
        label.move_to(box)
        self.box, self.label = box, label
        self.add(box, label)
        self.lineage_text = content


def row(tiles: list[Tile], left: float, y: float, gap: float = TILE_GAP) -> VGroup:
    group = VGroup(*tiles).arrange(RIGHT, buff=gap)
    group.move_to([left, y, 0], aligned_edge=LEFT)
    return group


def number_tiles(values: list[int]) -> list[Tile]:
    return [Tile(str(v), "number") for v in values]


class Ruler(VGroup):
    """A horizontal axis cut into 256 bins: a fine comb of ticks, every 32nd taller."""

    def __init__(self, left: float, right: float, y: float, *, tick: float = 0.11):
        super().__init__()
        self.left, self.right, self.y = left, right, y
        self.base = Line([left, y, 0], [right, y, 0]).set_stroke(theme.role("muted"), width=2)
        ticks = VGroup()
        for i in range(N_BINS + 1):
            x = left + (right - left) * i / N_BINS
            h = tick * (2.0 if i % 32 == 0 else 1.0)
            ticks.add(Line([x, y, 0], [x, y + h, 0]))
        ticks.set_stroke(theme.role("muted"), width=1.1, opacity=0.9)
        self.ticks = ticks
        self.add(self.base, ticks)

    def x_of(self, f: float) -> float:
        """Screen x of a fraction 0..1 along the axis."""
        return self.left + (self.right - self.left) * f

    def bin_x(self, b: int) -> float:
        return self.x_of((b + 0.5) / N_BINS)
