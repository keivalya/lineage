"""3D tabletop pieces for ThreeDScene reels: floor grid, extruded blocks, pucks, floor paths and
density landscapes. The table is the z = 0 plane; z is up.

Landscapes are how a reel shows a distribution: height is density, colour follows height on the
valley -> slope -> ridge ramp, so "where the data is" reads the same in every reel.
"""

from __future__ import annotations

import numpy as np
from manim import (
    OUT,
    Circle,
    Cylinder,
    DashedVMobject,
    Line,
    Prism,
    Surface,
    VGroup,
    VMobject,
    interpolate_color,
    ManimColor,
)

from ..design import theme


def floor_grid(x_range=(-3.5, 3.5), y_range=(-4, 4), step: float = 0.5, *, opacity: float = 0.9) -> VGroup:
    lines = VGroup()
    for x in np.arange(x_range[0], x_range[1] + 1e-6, step):
        lines.add(Line([x, y_range[0], 0], [x, y_range[1], 0]))
    for y in np.arange(y_range[0], y_range[1] + 1e-6, step):
        lines.add(Line([x_range[0], y, 0], [x_range[1], y, 0]))
    lines.set_stroke(theme.role("grid"), width=1.6, opacity=opacity)
    return lines


def extruded_t(center, *, bar_w=2.5, bar_h=0.62, stem_w=0.62, stem_h=1.5, height=0.5) -> VGroup:
    """An upright T standing on the table. `center` is the middle of the bar, on the floor."""
    cx, cy = center[0], center[1]
    bar = Prism(dimensions=[bar_w, bar_h, height]).move_to([cx, cy, height / 2])
    stem = Prism(dimensions=[stem_w, stem_h, height]).move_to([cx, cy - bar_h / 2 - stem_h / 2, height / 2])
    block = VGroup(bar, stem)
    block.set_fill(theme.role("object"), opacity=1)
    block.set_stroke(theme.role("object-edge"), width=1.2, opacity=0.9)
    block.stem_front = cy - bar_h / 2 - stem_h  # type: ignore[attr-defined]
    block.footprint = [  # type: ignore[attr-defined]
        (cx - bar_w / 2, cx + bar_w / 2, cy - bar_h / 2, cy + bar_h / 2),
        (cx - stem_w / 2, cx + stem_w / 2, cy - bar_h / 2 - stem_h, cy - bar_h / 2),
    ]
    return block


def puck(radius: float = 0.2, height: float = 0.16, *, color: str = "ink", opacity: float = 1.0) -> Cylinder:
    body = Cylinder(radius=radius, height=height, direction=OUT, resolution=(2, 22), show_ends=True)
    body.set_fill(theme.role(color), opacity=opacity)
    body.set_stroke(width=0)
    body.move_to([0, 0, height / 2])
    body.radius = radius  # type: ignore[attr-defined]
    body.lift = height / 2  # type: ignore[attr-defined]
    return body


def floor_ring(center, radius: float = 0.32, *, dashed: bool = True, color: str = "ink") -> VMobject:
    ring = Circle(radius=radius).move_to([center[0], center[1], 0.02])
    if dashed:
        ring = DashedVMobject(ring, num_dashes=14, dashed_ratio=0.55)
    ring.set_stroke(theme.role(color), width=3.5, opacity=0.95)
    return ring


def floor_path(points, *, z: float | np.ndarray = 0.03, color: str = "demo", width: float = 6, opacity: float = 1.0, smooth: bool = True) -> VMobject:
    pts = np.array([[p[0], p[1], 0.0] for p in points])
    pts[:, 2] = z
    path = VMobject()
    (path.set_points_smoothly if smooth else path.set_points_as_corners)(pts)
    path.set_stroke(theme.role(color), width=width, opacity=opacity)
    path.set_fill(opacity=0)
    return path


def floor_cross(center, size: float = 0.18, *, z: float = 0.05, color: str = "ink", width: float = 6) -> VGroup:
    c = np.array([center[0], center[1], z])
    mark = VGroup(Line(c + [-size, -size, 0], c + [size, size, 0]), Line(c + [-size, size, 0], c + [size, -size, 0]))
    mark.set_stroke(theme.role(color), width=width)
    return mark


def ramp(t: float) -> ManimColor:
    """valley -> slope -> ridge, t in 0..1."""
    t = float(np.clip(t, 0, 1))
    lo, mid, hi = (ManimColor(theme.role(k)) for k in ("valley", "slope", "ridge"))
    return interpolate_color(lo, mid, t / 0.5) if t < 0.5 else interpolate_color(mid, hi, (t - 0.5) / 0.5)


def landscape(height, x_range, y_range, *, peak: float, resolution=(30, 34), opacity: float = 0.88) -> Surface:
    """A density surface z = height(x, y), coloured by height on the ramp."""
    surface = Surface(
        lambda u, v: np.array([u, v, height(u, v)]),
        u_range=x_range,
        v_range=y_range,
        resolution=resolution,
        fill_opacity=opacity,
        stroke_width=0.6,
        stroke_color=theme.role("ridge"),
        stroke_opacity=0.18,
        should_make_jagged=False,
    )
    for face in surface:
        z = face.get_center()[2]
        face.set_fill(ramp(z / peak), opacity=opacity)
    return surface


class PathDensity:
    """Height field for 'where the demonstrations went': a ridge along each demo path.

    h = peak * (1 - prod(1 - g_i)), g_i a Gaussian of the distance to path i, so ridges that
    meet (at the shared start and goal) don't double in height.
    """

    def __init__(self, paths: list[np.ndarray], *, peak: float = 1.5, width: float = 0.42):
        self.paths = [np.asarray(p)[:, :2] for p in paths]
        self.peak = peak
        self.width = width

    def __call__(self, x, y):
        p = np.stack([np.asarray(x, float), np.asarray(y, float)], axis=-1)
        keep = np.ones(p.shape[:-1])
        for path in self.paths:
            d2 = ((p[..., None, :] - path) ** 2).sum(-1).min(-1)
            keep *= 1 - np.exp(-d2 / (2 * self.width**2))
        return self.peak * (1 - keep)
