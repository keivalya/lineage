"""ReelScene and ReelScene3D: the shared frame every reel is drawn in.

It owns what must be identical across reels: geometry, background, attribution, the honesty
tag ("Conceptual illustration" or "Reported result"), burned-in captions timed from
out/timing.json, beat timing helpers, and a layout report that the validator reads to catch
clipped, overlapping or out-of-safe-area text. A reel subclasses it and writes one method per
beat (`beat_hook`, `beat_problem`, ...); paper-specific storytelling lives only there.

ReelScene3D adds a 3D camera. Chrome, captions, labels and charts are fixed in the frame (`fix`),
so the layout report stays in screen coordinates while the world turns behind them.
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
from manim import DOWN, LEFT, RIGHT, UP, Mobject, Scene, ThreeDScene, VGroup
from manim.camera.camera import Camera
from manim.camera.three_d_camera import ThreeDCamera

from .design import fonts, layout, theme
from .design.layout import Box
from .paths import out_dir, reel_dir
from .primitives.text import text, wrap

FADE = 0.14  # caption and tag cross-fade, seconds


class ReelBase:
    """Behaviour shared by the 2D and 3D reel scenes. Mixed in before a Manim scene class."""

    reel_id: str = ""

    # ----- setup -------------------------------------------------------------------------
    def setup(self):
        fonts.ensure_fonts()
        root = reel_dir(self.reel_id)
        self.source = json.loads((root / "source.json").read_text())
        self.storyboard = json.loads((root / "storyboard.json").read_text())
        self.evidence = json.loads((root / "evidence.json").read_text())
        self.timing = json.loads((out_dir(self.reel_id) / "timing.json").read_text())
        self.windows = {w["id"]: w for w in self.timing["scenes"]}
        self.sb_scenes = {s["id"]: s for s in self.storyboard["scenes"]}
        self.camera.background_color = theme.role("ground")
        self.tracked: list[tuple[str, Mobject]] = []
        self.clear_zones: list[tuple[str, Mobject, list[Box] | None]] = []
        self.sfx_events: list[dict] = []
        self.snapshots: list[dict] = []
        self._snap_times = sorted(
            {round((c["start"] + c["end"]) / 2, 3) for c in self.timing["cues"]}
            | {round(w["end"] - 0.05, 3) for w in self.timing["scenes"]}
        )

    @property
    def now(self) -> float:
        return float(self.renderer.time)

    def window(self, scene_id: str) -> tuple[float, float]:
        w = self.windows[scene_id]
        return w["start"], w["end"]

    def cues(self, scene_id: str) -> list[dict]:
        return [c for c in self.timing["cues"] if c["scene"] == scene_id]

    def cue(self, scene_id: str, i: int) -> dict:
        return self.cues(scene_id)[i]

    # ----- timing helpers ----------------------------------------------------------------
    def at(self, t: float) -> None:
        """Hold until absolute time t."""
        dt = t - self.now
        if dt > 0.5 / self.camera.frame_rate:
            self.wait(dt)

    def play_to(self, t_end: float, *animations, **kwargs) -> None:
        """Play animations so they finish at absolute time t_end."""
        run_time = t_end - self.now
        if run_time < 1 / self.camera.frame_rate:
            raise RuntimeError(f"no time left to play at {self.now:.2f}s (target {t_end:.2f}s)")
        self.play(*animations, run_time=run_time, **kwargs)

    # ----- chrome ------------------------------------------------------------------------
    def track(self, mob: Mobject, role: str = "label") -> Mobject:
        """Register text for the layout report. Roles: caption, label, data, chrome."""
        self.tracked.append((role, mob))
        return mob

    def sfx(self, kind: str, at: float | None = None, *, gain: float = 1.0, pan: float = 0.0, dur: float | None = None) -> None:
        """Mark a sound-design event (see audio/sfx.py) at `at` seconds, default now. `reveal` also accents the music."""
        from .audio.sfx import KINDS

        if kind not in KINDS:
            raise ValueError(f"unknown sfx kind {kind!r}")
        event = {"t": round(self.now if at is None else at, 3), "kind": kind, "gain": gain, "pan": pan}
        if dur is not None:
            event["dur"] = dur
        self.sfx_events.append(event)

    def fix(self, *mobs: Mobject) -> None:
        """Add screen-space mobjects (text, insets, charts). Overridden in 3D."""
        self.add(*mobs)

    def keep_clear(self, name: str, mob: Mobject, boxes: list[Box] | None = None) -> Mobject:
        """Graphics no text may cover while visible. `boxes` overrides the bounding box (e.g. a T shape)."""
        self.clear_zones.append((name, mob, boxes))
        return mob

    def build_chrome(self) -> None:
        h = layout.HEADER
        title = text(self.source["short_title"], role="display", size="title")
        title.move_to([h.left, h.top - 0.22, 0], aligned_edge=LEFT + UP)
        credit = text(self.source["attribution"], role="text", size="small", color="muted")
        credit.next_to(title, DOWN, buff=0.14, aligned_edge=LEFT)
        mark = text("Lineage", role="label", size="small", color="muted")
        mark.move_to([h.right, title.get_center()[1], 0], aligned_edge=RIGHT)
        self.fix(title, credit, mark)
        for m in (title, credit, mark):
            self.track(m, "chrome")

        # One honesty tag per scene, cross-faded on scene boundaries.
        claims = {c["id"]: c for c in self.evidence["claims"]}
        tags = VGroup()
        for s in self.storyboard["scenes"]:
            if s["honesty"] == "none":
                tag = VGroup()
            elif s["honesty"] == "reported":
                where = next((claims[c]["figure_or_table"] for c in s["claim_ids"] if claims[c]["figure_or_table"]), None)
                tag = text(f"Reported result, {where}" if where else "Reported result", role="label", size="small", color="ink")
            else:
                tag = text("Conceptual illustration", role="label", size="small", color="muted")
            if len(tag):
                tag.move_to([h.right, credit.get_center()[1], 0], aligned_edge=RIGHT)
                self.track(tag, "chrome")
            tag.window = self.window(s["id"])  # type: ignore[attr-defined]
            tags.add(tag)

        # Burned-in captions, one mobject per cue, shown by time.
        c = layout.CAPTION
        captions = VGroup()
        for cue in self.timing["cues"]:
            mob = wrap(cue["text"], c.width, role="text", size="caption", color="ink")
            mob.move_to([0, c.top - 0.12, 0], aligned_edge=UP)
            mob.window = (cue["start"], cue["end"])  # type: ignore[attr-defined]
            captions.add(mob)
            self.track(mob, "caption")

        total = self.timing["duration"]

        def by_time(group: VGroup, dt: float) -> None:
            t = self.now
            for m in group:
                if not len(m):
                    continue
                a, b = m.window
                # No fade at the very first or last frame: the tag must be legible on both.
                rise = 1.0 if a <= 1e-6 else max(0.0, (t - a) / FADE)
                fall = 1.0 if b >= total - 1e-6 else max(0.0, (b - t) / FADE)
                m.set_opacity(min(1.0, rise, fall) if a - FADE <= t <= b + FADE else 0.0)
            self._maybe_snapshot(t)

        for group in (tags, captions):
            group.set_opacity(0)
            group.add_updater(by_time)
            self.fix(group)
        self._tags, self._captions = tags, captions
        by_time(captions, 0)
        by_time(tags, 0)

    # ----- layout report -----------------------------------------------------------------
    def _maybe_snapshot(self, t: float) -> None:
        while self._snap_times and t >= self._snap_times[0]:
            self._snapshot(self._snap_times.pop(0))

    def _snapshot(self, t: float) -> None:
        on_stage = {id(m) for m in self.get_mobject_family_members()}
        visible = []
        for role, mob in self.tracked:
            if id(mob) not in on_stage or not len(mob.family_members_with_points()):
                continue
            opacity = max(sm.get_fill_opacity() for sm in mob.family_members_with_points())
            if opacity < 0.5:
                continue
            left, bottom = mob.get_corner(LEFT + DOWN)[:2]
            right, top = mob.get_corner(RIGHT + UP)[:2]
            visible.append({"role": role, "text": getattr(mob, "lineage_text", "?"), "box": Box(left, right, bottom, top)})
        problems = []
        for v in visible:
            if not layout.SAFE.contains(v["box"]):
                problems.append(f"{v['role']} {v['text']!r} leaves the safe area")
        for i, a in enumerate(visible):
            for b in visible[i + 1:]:
                if a["box"].overlaps(b["box"]):
                    problems.append(f"{a['role']} {a['text']!r} overlaps {b['role']} {b['text']!r}")
        for name, mob, boxes in self.clear_zones:
            if id(mob) not in on_stage or not len(mob.family_members_with_points()):
                continue
            if max(max(sm.get_fill_opacity(), sm.get_stroke_opacity()) for sm in mob.family_members_with_points()) < 0.3:
                continue
            if boxes is None:
                (l, b), (r, t_) = mob.get_corner(LEFT + DOWN)[:2], mob.get_corner(RIGHT + UP)[:2]
                boxes = [Box(l, r, b, t_)]
            for v in visible:
                if v["role"] != "chrome" and any(v["box"].overlaps(z) for z in boxes):
                    problems.append(f"{v['role']} {v['text']!r} covers {name}")
        labels = [v["text"] for v in visible if v["role"] == "label"]
        if len(labels) > 2:
            problems.append(f"{len(labels)} explanatory labels at once: {labels}")
        self.snapshots.append({
            "t": t,
            "texts": [{"role": v["role"], "text": v["text"], "box": [round(x, 3) for x in (v["box"].left, v["box"].right, v["box"].bottom, v["box"].top)]} for v in visible],
            "problems": problems,
        })

    # ----- driver ------------------------------------------------------------------------
    def construct(self):
        self.build_chrome()
        self.build()
        for w in self.timing["scenes"]:
            getattr(self, f"beat_{w['id']}")()
            self.at(w["end"])
        self._maybe_snapshot(self.now + 1)
        report = {
            "reel_id": self.reel_id,
            "duration": self.now,
            "fonts": fonts.ensure_fonts(),
            "snapshots": self.snapshots,
            "problems": sorted({p for s in self.snapshots for p in s["problems"]}),
        }
        Path(out_dir(self.reel_id) / "layout.json").write_text(json.dumps(report, indent=2))
        events = sorted(self.sfx_events, key=lambda e: e["t"])
        Path(out_dir(self.reel_id) / "sfx.json").write_text(json.dumps({"reel_id": self.reel_id, "events": events}, indent=2))

    def build(self) -> None:  # pragma: no cover - reels override
        raise NotImplementedError


class ReelScene(ReelBase, Scene):
    pass


class ReelCamera(ThreeDCamera):
    """ThreeDCamera that orbits `frame_center` but draws it at `screen_offset`.

    Stock Manim subtracts frame_center from screen-fixed mobjects too, so moving the orbit point
    would drag captions and labels with it. Here fixed mobjects stay exactly where they are placed
    (so the layout report is true), and the world is shifted on screen instead.
    """

    screen_offset = np.zeros(3)

    # Draw order. Stock Manim depth-sorts shaded solids and draws every line last, so a floor grid
    # or a floor path would paint over a block standing on it. Layers fix that explicitly.
    LAYERS = {"floor": -1e12, "lines": 1e11, "solid-top": 1e12}

    def get_mobjects_to_display(self, *args, **kwargs):
        mobjects = Camera.get_mobjects_to_display(self, *args, **kwargs)
        rot = self.get_rotation_matrix()

        def key(mob):
            layer = getattr(mob, "reel_layer", None)
            if layer in self.LAYERS:
                return self.LAYERS[layer]
            if not getattr(mob, "shade_in_3d", False):
                return np.inf
            return float(np.dot(mob.get_z_index_reference_point(), rot.T)[2])

        return sorted(mobjects, key=key)

    def transform_points_pre_display(self, mobject, points):
        points = Camera.transform_points_pre_display(self, mobject, points)
        center = np.array([*self.frame_center[:2], 0.0])
        if mobject in self.fixed_in_frame_mobjects:
            return points + center
        if mobject in self.fixed_orientation_mobjects:
            c = self.fixed_orientation_mobjects[mobject]()
            return points + (self.project_point(c) - c) + center + self.screen_offset
        return self.project_points(points) + center + self.screen_offset


class ReelScene3D(ReelBase, ThreeDScene):
    def __init__(self, **kwargs):
        super().__init__(camera_class=ReelCamera, **kwargs)

    def fix(self, *mobs: Mobject) -> None:
        self.add_fixed_in_frame_mobjects(*mobs)

    def camera_to(self, *, phi=None, theta=None, zoom=None, center=None):
        """Animations that move the 3D camera; pass them to play/play_to with other animations."""
        cam = self.renderer.camera
        anims = []
        if phi is not None:
            anims.append(cam.phi_tracker.animate.set_value(phi))
        if theta is not None:
            anims.append(cam.theta_tracker.animate.set_value(theta))
        if zoom is not None:
            anims.append(cam.zoom_tracker.animate.set_value(zoom))
        if center is not None:
            anims.append(cam._frame_center.animate.move_to(center))
        return anims


def set_layer(mob: Mobject, layer: str | None) -> Mobject:
    """Put a mobject and its family on a ReelCamera draw layer (floor, lines, solid-top) or back to depth order."""
    for m in mob.get_family():
        m.reel_layer = layer
    return mob


def lerp_points(a: np.ndarray, b: np.ndarray, t: float) -> np.ndarray:
    return a + (b - a) * t
