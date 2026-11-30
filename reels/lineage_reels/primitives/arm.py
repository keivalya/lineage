"""A stylised robot arm for 3D reels: base, shoulder, elbow, wrist and a two-finger gripper.

Kinematics are real: `fk` chains the joints, `ik` solves the shoulder-elbow pair analytically
so the gripper reaches a point with the wrist pitched straight down. Link lengths never change
and joints stay connected, so motion stays physically plausible. It is a generic arm, drawn for
explanation; reels say "illustrative" when it stands in for a paper's robot.

    arm = RobotArm(base=(0, -2, 0))
    arm.set_q(arm.ik((0.8, 0.4, 0.3)))          # pose it
    self.play(arm.move_to_q(q_target))            # animate in joint space
"""

from __future__ import annotations

import numpy as np
from manim import Cylinder, Line3D, Sphere, UpdateFromAlphaFunc, VGroup

from ..design import theme

OUT = np.array([0.0, 0.0, 1.0])


class RobotArm(VGroup):
    def __init__(
        self,
        base=(0.0, 0.0, 0.0),
        lengths=(0.42, 1.35, 1.15, 0.32),  # column, upper arm, forearm, hand
        *,
        color: str = "ink",
        joint_color: str = "muted",
        thickness: float = 0.075,
    ):
        super().__init__()
        self.base = np.array(base, dtype=float)
        self.lengths = lengths
        self.color = theme.role(color)
        self.joint_color = theme.role(joint_color)
        self.thickness = thickness
        self.q = np.array([np.pi / 2, 1.0, -1.6, 0.0])  # yaw, shoulder pitch, elbow, wrist offset
        self.grip = 0.6  # 0 closed, 1 open
        self.pedestal = Cylinder(radius=0.32, height=0.12, direction=OUT, resolution=(1, 24))
        self.pedestal.set_fill(self.joint_color, opacity=1).set_stroke(width=0).move_to(self.base + [0, 0, 0.06])
        self.add(self.pedestal)
        self.parts = VGroup()
        self.add(self.parts)
        self._draw()

    # ---- kinematics ---------------------------------------------------------------------
    def fk(self, q=None) -> list[np.ndarray]:
        """Joint positions: column top (shoulder), elbow, wrist, fingertip centre."""
        yaw, sh, el, wr = self.q if q is None else q
        h, l1, l2, l3 = self.lengths
        heading = np.array([np.cos(yaw), np.sin(yaw), 0.0])
        shoulder = self.base + OUT * h
        a1 = sh
        elbow = shoulder + l1 * (np.cos(a1) * heading + np.sin(a1) * OUT)
        a2 = a1 + el
        wrist = elbow + l2 * (np.cos(a2) * heading + np.sin(a2) * OUT)
        a3 = -np.pi / 2 + wr  # hand points down by default
        tip = wrist + l3 * (np.cos(a3) * heading + np.sin(a3) * OUT)
        return [shoulder, elbow, wrist, tip]

    def ik(self, target, wrist_offset: float = 0.0) -> np.ndarray:
        """Joint angles that put the fingertips at `target` with the hand pointing down."""
        h, l1, l2, l3 = self.lengths
        t = np.asarray(target, dtype=float) - self.base
        yaw = np.arctan2(t[1], t[0])
        r = np.hypot(t[0], t[1])
        z = t[2] + l3 - h  # wrist sits a hand-length above the target
        d = np.clip(np.hypot(r, z), 1e-6, l1 + l2 - 1e-6)
        cos_el = (d**2 - l1**2 - l2**2) / (2 * l1 * l2)
        el = -np.arccos(np.clip(cos_el, -1, 1))  # elbow up
        sh = np.arctan2(z, r) - np.arctan2(l2 * np.sin(el), l1 + l2 * np.cos(el))
        return np.array([yaw, sh, el, wrist_offset])

    # ---- drawing ------------------------------------------------------------------------
    def _draw(self) -> None:
        shoulder, elbow, wrist, tip = self.fk()
        k = self.thickness
        links = [
            Line3D(self.base + [0, 0, 0.1], shoulder, thickness=k * 1.25, resolution=(2, 14), color=self.color),
            Line3D(shoulder, elbow, thickness=k, resolution=(2, 14), color=self.color),
            Line3D(elbow, wrist, thickness=k * 0.85, resolution=(2, 14), color=self.color),
        ]
        joints = [Sphere(center=p, radius=k * 1.45, resolution=(8, 12)).set_color(self.joint_color) for p in (shoulder, elbow, wrist)]
        # Two fingers either side of the hand axis, opening across the arm's heading.
        yaw = self.q[0]
        side = np.array([-np.sin(yaw), np.cos(yaw), 0.0])
        spread = 0.05 + 0.13 * self.grip
        palm = wrist + (tip - wrist) * 0.45
        fingers = [Line3D(palm + s * spread * side, tip + s * spread * side, thickness=k * 0.5, resolution=(2, 10), color=self.color) for s in (-1, 1)]
        bar = Line3D(palm - spread * side, palm + spread * side, thickness=k * 0.5, resolution=(2, 10), color=self.color)
        hand = Line3D(wrist, palm, thickness=k * 0.6, resolution=(2, 10), color=self.color)
        new = VGroup(*links, *joints, hand, bar, *fingers)
        for m in new.get_family():
            m.set_stroke(width=0)
        self.parts.become(new)

    def set_q(self, q, grip: float | None = None) -> "RobotArm":
        self.q = np.array(q, dtype=float)
        if grip is not None:
            self.grip = float(grip)
        self._draw()
        return self

    @property
    def tip(self) -> np.ndarray:
        return self.fk()[-1]

    def move_to_q(self, q_target, grip: float | None = None, **kwargs) -> UpdateFromAlphaFunc:
        """Animate in joint space (smooth, plausible), optionally opening or closing the gripper."""
        q0, g0 = self.q.copy(), self.grip
        q1 = np.array(q_target, dtype=float)
        g1 = g0 if grip is None else grip

        def update(mob, alpha):
            mob.set_q(q0 + (q1 - q0) * alpha, g0 + (g1 - g0) * alpha)

        return UpdateFromAlphaFunc(self, update, **kwargs)

    def follow(self, points, grip: float | None = None, **kwargs) -> UpdateFromAlphaFunc:
        """Animate the fingertips through a sequence of 3D points (IK at every frame)."""
        pts = np.asarray(points, dtype=float)
        g0 = self.grip
        g1 = g0 if grip is None else grip

        def update(mob, alpha):
            f = alpha * (len(pts) - 1)
            i = min(int(f), len(pts) - 2)
            p = pts[i] + (pts[i + 1] - pts[i]) * (f - i)
            mob.set_q(mob.ik(p), g0 + (g1 - g0) * alpha)

        return UpdateFromAlphaFunc(self, update, **kwargs)
