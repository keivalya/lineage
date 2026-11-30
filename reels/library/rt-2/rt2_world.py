"""World pieces for the RT-2 reel: a tabletop with three symbol cards, a can, a generic arm, and
the scripted pick-and-place it performs, written as a list of actions (one per query, as in
closed-loop control). Paper-agnostic enough to promote (cards, can, contact shadow, rings,
pick-and-place plans), but kept here until another reel needs them.

World units, z up. The camera looks from -y toward +y, so larger y is farther away.
"""

from __future__ import annotations

import numpy as np
from manim import OUT, Circle, Cylinder, DashedVMobject, Line, Polygon, Square, VGroup, VMobject

from lineage_reels.design import theme
from lineage_reels.primitives import world
from lineage_reels.primitives.arm import RobotArm
from lineage_reels.primitives.text import text
from lineage_reels.scene_base import set_layer

import rt2_tokens as tk

CARD_Y = -0.85
CARD_SIDE = 0.92
CARDS = {"X": (-1.3, CARD_Y), "3": (0.0, CARD_Y), "Y": (1.3, CARD_Y)}
CAN_R = 0.13
CAN_H = 0.44
CAN_START = np.array([1.3, 0.75])
CAN_GOAL = np.array([0.0, -0.18])  # just behind the 3 card
ARM_BASE = (-0.6, 1.45, 0.0)
ARM_LENGTHS = (0.35, 1.3, 1.25, 0.3)
GRIP_Z = 0.2  # fingertips at the can's middle when grasping
HOME_TIP = (0.1, 0.25, 0.85)
OPEN, CLOSED = 1.55, 0.72  # gripper openings (fingers clear the can / touch it)


def card(glyph: str, center) -> VGroup:
    sq = Square(CARD_SIDE).move_to([center[0], center[1], 0.004])
    sq.set_fill(theme.role("wash"), 1).set_stroke(theme.role("ink"), width=2.2, opacity=0.85)
    g = text(glyph, role="display", size=64, color="ink")
    g.scale_to_fit_height(CARD_SIDE * 0.52)
    g.move_to([center[0], center[1], 0.008])
    group = VGroup(sq, g)
    set_layer(group, "floor")
    return group


def can() -> Cylinder:
    body = Cylinder(radius=CAN_R, height=CAN_H, direction=OUT, resolution=(2, 24), show_ends=True)
    body.set_fill(theme.role("object"), opacity=1).set_stroke(width=0)
    body.move_to([*CAN_START, CAN_H / 2])
    top = max((body.base_top, body.base_bottom), key=lambda m: m.get_center()[2])
    top.set_fill(theme.role("object-edge"), opacity=1)
    return body


def place_can(body, xy, z_bottom: float = 0.0):
    body.move_to([xy[0], xy[1], z_bottom + CAN_H / 2])
    return body


def shadow() -> Circle:
    s = Circle(radius=CAN_R * 1.3).set_fill("#000000", 0.42).set_stroke(width=0)
    s.stretch(0.85, 1)
    set_layer(s, "floor")
    s.base_width = s.width  # type: ignore[attr-defined]
    return s


def place_shadow(s, xy, height: float) -> None:
    k = 1 + 0.6 * height
    s.stretch_to_fit_width(s.base_width * k)  # type: ignore[attr-defined]
    s.stretch_to_fit_height(s.base_width * 0.85 * k)  # type: ignore[attr-defined]
    s.move_to([xy[0], xy[1] + 0.02, 0.003])
    s.set_fill(opacity=0.42 / (1 + 2.2 * height))


def ring(center, radius: float = 0.78) -> VMobject:
    r = DashedVMobject(Circle(radius=radius, num_components=48), num_dashes=28, dashed_ratio=0.55)
    r.move_to([center[0], center[1], 0.01])
    r.set_stroke(theme.role("ink"), width=3.5, opacity=0.95)
    set_layer(r, "floor")
    return r


def arrow(p0, p1, color: str = "tokens") -> VGroup:
    """A motion arrow in the world, drawn over everything (an annotation, not an object)."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    d = p1 - p0
    u = d / np.linalg.norm(d)
    side = np.cross(u, [0, 0, 1.0])
    side = side / (np.linalg.norm(side) + 1e-9)
    shaft = Line(p0, p1 - u * 0.05)
    head = VMobject().set_points_as_corners([p1 - u * 0.16 + side * 0.1, p1, p1 - u * 0.16 - side * 0.1])
    return VGroup(shaft, head).set_stroke(theme.role(color), width=6)


def carry_path(p0, p1, lift: float = 0.25, n: int = 32) -> VMobject:
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    pts = [p0 + (p1 - p0) * a + np.array([0, 0, lift * 4 * a * (1 - a)]) for a in np.linspace(0, 1, n)]
    path = VMobject()
    path.set_points_smoothly(pts)
    path.set_fill(opacity=0)
    return path


def table_plane() -> Polygon:
    p = Polygon([-2.9, -1.65, 0], [2.9, -1.65, 0], [2.9, 2.45, 0], [-2.9, 2.45, 0])
    p.set_fill("#101829", 1).set_stroke(width=0)
    set_layer(p, "floor")
    return p


class Table:
    def __init__(self):
        self.plane = table_plane()
        self.grid = set_layer(world.floor_grid((-2.8, 2.8), (-1.6, 2.4), 0.4, opacity=0.8), "floor")
        self.cards = {k: card(k, c) for k, c in CARDS.items()}
        self.can = can()
        self.arm = RobotArm(base=ARM_BASE, lengths=ARM_LENGTHS, thickness=0.07)
        self.arm.set_q(self.arm.ik(HOME_TIP), grip=OPEN)


# The task as actions. Each entry is one query to the policy: the fingertip move it makes and the
# gripper opening it ends with, written as the eight integers the drawing derives from that move.
# Step 1's x move is set inside bin 185, a little off the bin centre, so the snap is visible.
_S1_DX = -tk.POS_RANGE + 2 * tk.POS_RANGE * (185 + 0.18) / tk.N_BINS
WAYPOINTS = [
    # (fingertip, gripper)
    (HOME_TIP, OPEN),
    ((HOME_TIP[0] + _S1_DX, 0.45, 0.83), OPEN),  # 1 approach
    ((0.95, 0.62, 0.8), OPEN),  # 2
    ((1.3, 0.75, 0.78), OPEN),  # 3 above the can
    ((1.3, 0.75, GRIP_Z), CLOSED),  # 4 down and grip
    ((1.22, 0.62, 0.85), CLOSED),  # 5 lift
    ((0.72, 0.25, 0.9), CLOSED),  # 6 carry
    ((0.18, -0.08, 0.85), CLOSED),  # 7
    ((0.0, -0.18, GRIP_Z), CLOSED),  # 8 set down behind the 3
    ((0.0, -0.18, GRIP_Z), OPEN),  # 9 release
]


def action_plan() -> list[dict]:
    steps = []
    for (a, ga), (b, gb) in zip(WAYPOINTS, WAYPOINTS[1:]):
        a, b = np.array(a, float), np.array(b, float)
        d = b - a
        steps.append({
            "tip_from": a, "tip_to": b, "grip_from": ga, "grip_to": gb,
            "tokens": tk.action_tokens(d, (0.0, 0.0, 0.0), gb),
            "fx": (d[0] + tk.POS_RANGE) / (2 * tk.POS_RANGE),  # x move as a fraction of its axis
        })
    return steps
