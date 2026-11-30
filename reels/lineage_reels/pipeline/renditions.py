"""Renditions derived from the archived master, so any of them can be rebuilt without Manim.

- master  out/reel.mp4    1080x1920 H.264 CRF 18 + AAC 160k: the archival copy (release asset only)
- web     out/web.mp4     720x1280 H.264 CRF 24 (capped 900 kb/s) + AAC 96k mono: what the site serves
- poster  out/poster.jpg  720x1280 JPEG from the poster still: the <video> poster and social card

The web budget keeps ~130 reels near 250 MB on GitHub Pages (1 GB site limit).
"""

from __future__ import annotations

import subprocess
from pathlib import Path

WEB_WIDTH, WEB_HEIGHT = 720, 1280
WEB_BUDGET_BYTES = 3_000_000
POSTER_BUDGET_BYTES = 250_000


def web(master: Path, target: Path) -> Path:
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(master),
            "-vf", f"scale={WEB_WIDTH}:{WEB_HEIGHT}:flags=lanczos",
            "-c:v", "libx264", "-preset", "slow", "-crf", "24", "-maxrate", "900k", "-bufsize", "1800k",
            "-pix_fmt", "yuv420p", "-profile:v", "high", "-movflags", "+faststart", "-tag:v", "avc1",
            "-c:a", "aac", "-b:a", "96k", "-ac", "1",
            str(target),
        ],
        check=True,
    )
    return target


def poster(still: Path, target: Path) -> Path:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(still), "-vf", f"scale={WEB_WIDTH}:{WEB_HEIGHT}:flags=lanczos", "-q:v", "4", str(target)],
        check=True,
    )
    return target


def build(out: Path) -> dict[str, Path]:
    """(Re)build every rendition in out/ from out/reel.mp4 and out/poster.png."""
    return {"web": web(out / "reel.mp4", out / "web.mp4"), "poster": poster(out / "poster.png", out / "poster.jpg")}
