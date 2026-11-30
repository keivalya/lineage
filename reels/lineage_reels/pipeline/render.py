"""Render a reel: plan -> timing and captions -> Manim -> H.264 MP4 (+ narration) -> poster.

Manim's own CLI flags can override frame geometry, so the scene is rendered in-process inside
`tempconfig` with the vertical geometry fixed here.
"""

from __future__ import annotations

import importlib.util
import json
import shutil
import subprocess
import sys
from pathlib import Path

from ..design import layout, theme
from ..paths import out_dir
from . import storyboard as sb_mod
from . import timing as timing_mod

QUALITIES = {
    "preview": {"pixel_width": 540, "pixel_height": 960, "crf": 26},
    "final": {"pixel_width": layout.PIXEL_WIDTH, "pixel_height": layout.PIXEL_HEIGHT, "crf": 18},
}


class RenderError(RuntimeError):
    pass


def _load_scene_module(reel_root: Path):
    spec = importlib.util.spec_from_file_location(f"reel_{reel_root.name.replace('-', '_')}", reel_root / "scene.py")
    if spec is None or spec.loader is None:
        raise RenderError(f"cannot import {reel_root / 'scene.py'}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _classes(module):
    from manim import Scene

    from ..scene_base import ReelBase, ReelScene, ReelScene3D

    bases = (ReelScene, ReelScene3D)
    reel = [c for c in vars(module).values() if isinstance(c, type) and issubclass(c, ReelBase) and c not in bases and c is not ReelBase]
    poster = [c for c in vars(module).values() if isinstance(c, type) and c.__name__.endswith("Poster") and issubclass(c, Scene)]
    if len(reel) != 1:
        raise RenderError(f"scene.py must define exactly one ReelScene subclass, found {len(reel)}")
    return reel[0], (poster[0] if poster else None)


def prepare(reel_id: str, *, silent: bool = False) -> tuple[sb_mod.Plan, dict]:
    """Check the plan, synthesise narration (unless silent) and write the timing plan and captions."""
    plan = sb_mod.load(reel_id)
    if not plan.ok:
        raise RenderError("plan check failed:\n  " + "\n  ".join(plan.errors))
    voice_meta = None
    if not silent:
        from ..audio import voice

        voice_meta = voice.narrate(plan, out_dir(reel_id) / "voice")
        rough = [s for s, v in voice_meta["scenes"].items() if v["split"] != "pauses"]
        if rough:
            plan.warnings.append(f"cue boundaries for {rough} came from per-cue synthesis, not pauses")
    timing = timing_mod.build(plan, voice_meta)
    if not plan.ok:
        raise RenderError("timing failed:\n  " + "\n  ".join(plan.errors))
    out = out_dir(reel_id)
    (out / "timing.json").write_text(json.dumps(timing, indent=2))
    from . import studio

    if studio.has_studio(reel_id):
        studio.write(plan, timing)  # props.json, sfx.json and the caption-fit report for Remotion
        if not plan.ok:
            raise RenderError("studio props failed:\n  " + "\n  ".join(plan.errors))
    (plan.root / "captions.vtt").write_text(timing_mod.to_vtt(timing))
    (plan.root / "captions.srt").write_text(timing_mod.to_srt(timing))
    (plan.root / "narration.txt").write_text(plan.storyboard["narration"].strip() + "\n")
    return plan, timing


def _manim_config(out: Path, quality: str, *, still: bool = False, name: str) -> dict:
    q = QUALITIES[quality]
    return {
        "pixel_width": q["pixel_width"],
        "pixel_height": q["pixel_height"],
        "frame_rate": layout.FRAME_RATE,
        "frame_height": layout.FRAME_HEIGHT,
        "frame_width": layout.FRAME_WIDTH,
        "background_color": theme.role("ground"),
        "media_dir": str(out / "media"),
        "output_file": name,
        "disable_caching": True,
        "write_to_movie": not still,
        "save_last_frame": still,
        "format": None if still else "mp4",
        "verbosity": "WARNING",
        "progress_bar": "none",
        "preview": False,
    }


def render_poster(poster_cls, out: Path, quality: str = "final") -> Path:
    from manim import tempconfig

    with tempconfig(_manim_config(out, quality, still=True, name="poster")):
        poster = poster_cls()
        poster.render()
        png = Path(poster.renderer.file_writer.image_file_path)
    shutil.copy(png, out / "poster.png")
    return out / "poster.png"


def render_studio(reel_ids: list[str], *, silent: bool = False) -> dict[str, Path]:
    """Remotion reels: prepare and mix locally, render frames on an Explorer GPU (one job for all),
    then mux the measured audio, build renditions. Returns each reel's master path."""
    from ..audio import mix
    from . import remote, renditions

    prepared = {}
    for rid in reel_ids:
        plan, timing = prepare(rid, silent=silent)
        out = out_dir(rid)
        (out / "render_error.txt").unlink(missing_ok=True)
        audio = None
        if timing["mode"] == "measured":
            audio, _, stats = mix.mix(timing, out)
            (out / "loudness.json").write_text(json.dumps(stats, indent=2))
        prepared[rid] = audio
    try:
        videos = remote.render(reel_ids)
    except Exception as exc:  # noqa: BLE001 - recorded per reel, then re-raised
        for rid in reel_ids:
            (out_dir(rid) / "render_error.txt").write_text(f"{type(exc).__name__}: {exc}\n")
        raise
    return {rid: finish(rid) for rid in videos}


def finish(reel_id: str) -> Path:
    """Master from Remotion's silent video and the measured mix: standard-range yuv420p H.264.
    Remotion writes full-range (yuvj420p) from JPEG frames; phones and browsers expect limited range."""
    from . import renditions

    from dataclasses import asdict

    from . import frames

    out = out_dir(reel_id)
    video, audio, target = out / "video.mp4", out / "mix.wav", out / "reel.mp4"
    found = frames.glitches(video)
    patched = lambda g: all((out / "patch" / f"f{n}.png").exists() for n in range(g.first, g.last + 1))  # noqa: E731
    (out / "repairs.json").write_text(json.dumps([{**asdict(g), "holdable": g.holdable, "method": "re-rendered" if patched(g) else "held"} for g in found], indent=2))
    patch_dir = out / "patch"
    need = [n for g in found if not g.holdable for n in range(g.first, g.last + 1) if not (patch_dir / f"f{n}.png").exists()]
    if need:
        raise RenderError(f"{reel_id}: corrupted frames during motion need re-rendered stills: run `pnpm reels patch {reel_id}` (frames {need})")
    tone = "scale=in_range=pc:out_range=tv,format=yuv420p"
    fixed = frames.repair_graph(found, patch_dir if patch_dir.exists() else None)
    graph = f"{fixed[0]};{fixed[2]}{tone}[vout]" if fixed else f"[0:v]{tone}[vout]"
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(video), "-i", str(audio if audio.exists() else video)]
    for still in (fixed[1] if fixed else []):
        cmd += ["-i", str(still)]
    cmd += ["-filter_complex", graph, "-map", "[vout]"]
    if audio.exists():
        cmd += ["-map", "1:a", "-c:a", "aac", "-b:a", "160k", "-shortest"]
    else:
        cmd += ["-an"]
    cmd += ["-c:v", "libx264", "-preset", "slow", "-crf", "17", "-profile:v", "high", "-color_range", "tv", "-movflags", "+faststart", "-tag:v", "avc1", str(target)]
    subprocess.run(cmd, check=True)
    renditions.build(out)
    (out / "render_error.txt").unlink(missing_ok=True)  # an earlier failed fetch no longer applies
    return target


def render(reel_id: str, quality: str = "preview", *, silent: bool = False) -> Path:
    from manim import tempconfig

    plan, timing = prepare(reel_id, silent=silent)
    out = out_dir(reel_id)
    name = "preview" if quality == "preview" else "reel"
    sys.path.insert(0, str(plan.root))  # before importing scene.py, so its local helpers resolve
    try:
        module = _load_scene_module(plan.root)
        reel_cls, poster_cls = _classes(module)
        if quality == "final" and poster_cls is not None:  # the still is quick, so it fails first
            render_poster(poster_cls, out, quality)
        with tempconfig(_manim_config(out, quality, name=f"{name}-raw")):
            scene = reel_cls()
            scene.render()
            raw = Path(scene.renderer.file_writer.movie_file_path)
    except Exception as exc:  # noqa: BLE001 - recorded, then re-raised for the CLI
        (out / "render_error.txt").write_text(f"{type(exc).__name__}: {exc}\n")
        raise
    finally:
        sys.path.remove(str(plan.root))

    narration = None
    if timing["mode"] == "measured":
        from ..audio import mix

        narration, _, stats = mix.mix(timing, out)
        (out / "loudness.json").write_text(json.dumps(stats, indent=2))
    target = out / f"{name}.mp4"
    cmd = ["ffmpeg", "-y", "-v", "error", "-i", str(raw)]
    if narration:
        cmd += ["-i", str(narration)]
    cmd += [
        "-c:v", "libx264", "-preset", "slow", "-crf", str(QUALITIES[quality]["crf"]),
        "-pix_fmt", "yuv420p", "-r", str(layout.FRAME_RATE), "-profile:v", "high",
        "-movflags", "+faststart", "-tag:v", "avc1",
    ]
    if narration:
        cmd += ["-c:a", "aac", "-b:a", "160k", "-shortest"]
    else:
        cmd += ["-an"]
    cmd += [str(target)]
    subprocess.run(cmd, check=True)
    if quality == "final":
        from . import renditions

        renditions.build(out)
    (out / "render_error.txt").unlink(missing_ok=True)
    return target
