"""Top-down tabletop pieces: blocks, a round pusher, a goal, and paths between them.

Used for planar pushing and navigation stories (Push-T style tasks, obstacle avoidance).
Physical objects use the neutral object ramp, never an action-family hue.
"""

from __future__ import annotations

import numpy as np
from manim import (
    Circle,
    DashedVMobject,
    Dot,
    Line,
    Polygon,
    VGroup,
    VMobject,
)

from ..design import theme
from ..design.layout import Box


def t_block(center, *, bar_w: float = 2.7, bar_h: float = 0.66, stem_w: float = 0.66, stem_h: float = 1.55) -> Polygon:
    """An upright T as one outline. `center` is the middle of the bar."""
    cx, cy = center[0], center[1]
    top = cy + bar_h / 2
    bar_bottom = cy - bar_h / 2
    stem_bottom = bar_bottom - stem_h
    pts = [
        (cx - bar_w / 2, top), (cx + bar_w / 2, top), (cx + bar_w / 2, bar_bottom),
        (cx + stem_w / 2, bar_bottom), (cx + stem_w / 2, stem_bottom), (cx - stem_w / 2, stem_bottom),
        (cx - stem_w / 2, bar_bottom), (cx - bar_w / 2, bar_bottom),
    ]
    block = Polygon(*[np.array([x, y, 0.0]) for x, y in pts])
    block.set_fill(theme.role("object"), opacity=0.55)
    block.set_stroke(theme.role("object-edge"), width=3)
    block.round_corners(radius=0.06)
    block.stem_bottom = stem_bottom  # type: ignore[attr-defined]
    block.boxes = [  # type: ignore[attr-defined]
        Box(cx - bar_w / 2, cx + bar_w / 2, bar_bottom, top),
        Box(cx - stem_w / 2, cx + stem_w / 2, stem_bottom, bar_bottom),
    ]
    return block


def pusher(radius: float = 0.19, *, color: str = "ink", opacity: float = 1.0) -> VGroup:
    ring = Circle(radius=radius).set_stroke(theme.role(color), width=4, opacity=opacity)
    ring.set_fill(theme.role("ground"), opacity=opacity)
    core = Dot(radius=radius * 0.38, color=theme.role(color)).set_opacity(opacity)
    group = VGroup(ring, core)
    group.radius = radius  # type: ignore[attr-defined]
    return group


def goal(radius: float = 0.3) -> VGroup:
    ring = DashedVMobject(Circle(radius=radius), num_dashes=14, dashed_ratio=0.55)
    ring.set_stroke(theme.role("ink"), width=3, opacity=0.9)
    tick = 0.11
    cross = VGroup(Line([-tick, 0, 0], [tick, 0, 0]), Line([0, -tick, 0], [0, tick, 0]))
    cross.set_stroke(theme.role("ink"), width=3, opacity=0.9)
    return VGroup(ring, cross)


def smooth_path(points, *, color: str = "ink", width: float = 5, opacity: float = 1.0) -> VMobject:
    path = VMobject()
    path.set_points_smoothly([np.array([p[0], p[1], 0.0]) for p in points])
    path.set_stroke(theme.role(color), width=width, opacity=opacity)
    path.set_fill(opacity=0)
    return path


def sample(path: VMobject, n: int, *, include_start: bool = True) -> np.ndarray:
    """n points evenly spaced by arc length along a path, as an (n, 2) array."""
    alphas = np.linspace(0, 1, n) if include_start else np.linspace(1 / n, 1, n)
    return np.array([path.point_from_proportion(a)[:2] for a in alphas])


def mean_path(a: VMobject, b: VMobject, n: int = 64) -> np.ndarray:
    """Pointwise average of two paths at equal arc-length fractions."""
    return (sample(a, n) + sample(b, n)) / 2


def polyline(points, *, color: str = "ink", width: float = 4, opacity: float = 1.0) -> VMobject:
    line = VMobject()
    line.set_points_as_corners([np.array([p[0], p[1], 0.0]) for p in points])
    line.set_stroke(theme.role(color), width=width, opacity=opacity)
    return line


def chevron(path: VMobject, at: float, *, size: float = 0.16, color: str = "ink", opacity: float = 0.85) -> VMobject:
    """A small open arrowhead on a path, pointing along it: which way the motion goes."""
    p = path.point_from_proportion(at)
    q = path.point_from_proportion(min(at + 0.01, 1))
    d = (q - p) / np.linalg.norm(q - p)
    n = np.array([-d[1], d[0], 0.0])
    tip = p + d * size * 0.6
    mark = VMobject()
    mark.set_points_as_corners([tip - d * size + n * size * 0.75, tip, tip - d * size - n * size * 0.75])
    mark.set_stroke(theme.role(color), width=5, opacity=opacity)
    return mark


def viewfinder(target, *, color: str = "muted", arm: float = 0.22, pad: float = 0.06) -> VGroup:
    """Four corner brackets around a mobject: reads as 'camera view' without a word."""
    left, bottom = target.get_corner([-1, -1, 0])[:2] - pad
    right, top = target.get_corner([1, 1, 0])[:2] + pad
    corners = []
    for x, y, sx, sy in ((left, top, 1, -1), (right, top, -1, -1), (left, bottom, 1, 1), (right, bottom, -1, 1)):
        bracket = VMobject()
        bracket.set_points_as_corners([[x + sx * arm, y, 0], [x, y, 0], [x, y + sy * arm, 0]])
        corners.append(bracket)
    group = VGroup(*corners)
    group.set_stroke(theme.role(color), width=4)
    return group


def cross_mark(center, size: float = 0.2, *, color: str = "ink", width: float = 5) -> VGroup:
    c = np.array([center[0], center[1], 0.0])
    d = size
    mark = VGroup(Line(c + [-d, -d, 0], c + [d, d, 0]), Line(c + [-d, d, 0], c + [d, -d, 0]))
    mark.set_stroke(theme.role(color), width=width)
    return mark
