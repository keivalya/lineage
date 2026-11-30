"""Frame-level integrity: find and repair corrupted frames in a render.

Headless GPU rendering can very occasionally capture a corrupted frame (e.g. a tiled mosaic of
the page). A glitch is a run of 1-4 frames that differs sharply from the frame before and the
frame after, while those two frames match each other. Such runs are repaired by holding the last
good frame, but only when the surrounding motion is slow enough that a hold is invisible;
anything else must be re-rendered.
"""

from __future__ import annotations

import subprocess
from dataclasses import dataclass
from pathlib import Path

import numpy as np

W, H = 90, 160
JUMP = 6.0  # mean absolute grey-level change that marks a cut into or out of a glitch
MAX_RUN = 4
HOLDABLE = 1.5  # max change across the run (before vs after) for a hold to be invisible


@dataclass
class Glitch:
    first: int
    last: int
    bridge: float  # change between the frame before and the frame after the run

    @property
    def holdable(self) -> bool:
        return self.bridge <= HOLDABLE


def _frames(path: Path) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)


def glitches(path: Path) -> list[Glitch]:
    f = _frames(path)
    diff = lambda a, b: float(np.abs(f[a] - f[b]).mean())  # noqa: E731
    found: list[Glitch] = []
    i = 1
    while i < len(f) - 1:
        hit = None
        if diff(i, i - 1) > JUMP:
            for run in range(1, MAX_RUN + 1):
                after = i + run
                if after >= len(f):
                    break
                bridge = diff(after, i - 1)
                if diff(after, after - 1) > JUMP and bridge < 0.5 * min(diff(i, i - 1), diff(after, after - 1)):
                    hit = Glitch(i, after - 1, bridge)
                    break
        if hit:
            found.append(hit)
            i = hit.last + 2
        else:
            i += 1
    return found


def hold_filter(found: list[Glitch]) -> tuple[str, str] | None:
    """An ffmpeg filter chain that replaces each glitch run with the frame before it."""
    if not found:
        return None
    parts, label = [], "0:v"
    for k, g in enumerate(found):
        parts.append(f"[{label}]split[s{k}][r{k}];[s{k}][r{k}]freezeframes=first={g.first}:last={g.last}:replace={g.first - 1}[v{k}]")
        label = f"v{k}"
    return ";".join(parts), f"[{label}]"


def repair_graph(found: list[Glitch], patch_dir: Path | None) -> tuple[str, list[Path], str] | None:
    """Filter graph that replaces each glitch run: with re-rendered stills when they exist
    (out/patch/f<N>.png), otherwise by holding the frame before it. Returns (graph, extra inputs, out label)."""
    if not found:
        return None
    parts, inputs, label = [], [], "0:v"
    for k, g in enumerate(found):
        stills = [patch_dir / f"f{n}.png" for n in range(g.first, g.last + 1)] if patch_dir else []
        if stills and all(p.exists() for p in stills):
            for j, (n, still) in enumerate(zip(range(g.first, g.last + 1), stills)):
                idx = len(inputs) + 2  # input 0 is the video, 1 is the audio mix
                inputs.append(still)
                parts.append(f"[{label}][{idx}:v]overlay=enable='eq(n,{n})'[p{k}_{j}]")
                label = f"p{k}_{j}"
        else:
            parts.append(f"[{label}]split[s{k}][r{k}];[s{k}][r{k}]freezeframes=first={g.first}:last={g.last}:replace={g.first - 1}[v{k}]")
            label = f"v{k}"
    return ";".join(parts), inputs, f"[{label}]"
