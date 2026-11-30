"""Frame geometry for vertical reels, in Manim units (120 px per unit at 1080 x 1920).

Safe areas are conservative defaults for social export, not platform guarantees:
top 10% and bottom 20% stay free of essential content, and a side margin keeps text
clear of overlay controls.
"""

from __future__ import annotations

from dataclasses import dataclass

PIXEL_WIDTH = 1080
PIXEL_HEIGHT = 1920
FRAME_RATE = 30
FRAME_WIDTH = 9.0
FRAME_HEIGHT = 16.0
PX = FRAME_WIDTH / PIXEL_WIDTH  # one pixel in Manim units

TOP_RESERVE = 0.10 * FRAME_HEIGHT
BOTTOM_RESERVE = 0.20 * FRAME_HEIGHT
SIDE_MARGIN = 1.0  # 120 px each side; covers the right-hand control column


@dataclass(frozen=True)
class Box:
    left: float
    right: float
    bottom: float
    top: float

    @property
    def width(self) -> float:
        return self.right - self.left

    @property
    def height(self) -> float:
        return self.top - self.bottom

    @property
    def center(self) -> tuple[float, float]:
        return ((self.left + self.right) / 2, (self.bottom + self.top) / 2)

    def contains(self, other: "Box", tol: float = 1e-6) -> bool:
        return (
            other.left >= self.left - tol
            and other.right <= self.right + tol
            and other.bottom >= self.bottom - tol
            and other.top <= self.top + tol
        )

    def overlaps(self, other: "Box") -> bool:
        return not (
            other.left >= self.right
            or other.right <= self.left
            or other.bottom >= self.top
            or other.top <= self.bottom
        )


FRAME = Box(-FRAME_WIDTH / 2, FRAME_WIDTH / 2, -FRAME_HEIGHT / 2, FRAME_HEIGHT / 2)
# Everything essential (labels, captions, attribution) must sit inside SAFE.
SAFE = Box(
    FRAME.left + SIDE_MARGIN,
    FRAME.right - SIDE_MARGIN,
    FRAME.bottom + BOTTOM_RESERVE,
    FRAME.top - TOP_RESERVE,
)

# Bands inside SAFE, top to bottom.
HEADER = Box(SAFE.left, SAFE.right, SAFE.top - 1.05, SAFE.top)
STAGE = Box(SAFE.left, SAFE.right, SAFE.bottom + 1.75, HEADER.bottom - 0.2)
CAPTION = Box(SAFE.left, SAFE.right, SAFE.bottom, SAFE.bottom + 1.55)
