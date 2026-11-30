"""Inspect a rendered reel. A successful Manim run is not evidence of a good video.

Checks: decodable H.264/yuv420p at 1080x1920 and 30 fps; duration matches the timing plan and
sits in 15-30 s; audio present exactly when narration was recorded; no empty frames; captions
well-formed and identical to the storyboard; the layout report shows no clipped, overlapping or
out-of-safe-area text; fonts were the Lineage instances. Writes out/validation.json, a contact
sheet and one frame per caption cue for visual inspection.
"""

from __future__ import annotations

import hashlib
import json
import re
import subprocess
from pathlib import Path

import numpy as np

from ..design import layout, theme
from ..paths import out_dir, reel_dir

SAMPLE_W, SAMPLE_H = 270, 480


def _probe(path: Path) -> dict:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)],
        check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(out)


def _frames(path: Path, fps: float) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-vf", f"fps={fps},scale={SAMPLE_W}:{SAMPLE_H}", "-f", "rawvideo", "-pix_fmt", "gray", "-"],
        check=True, capture_output=True,
    ).stdout
    return np.frombuffer(raw, dtype=np.uint8).reshape(-1, SAMPLE_H, SAMPLE_W)


def _parse_vtt(text: str) -> list[tuple[float, float, str]]:
    def secs(stamp: str) -> float:
        h, m, s = stamp.split(":")
        return int(h) * 3600 + int(m) * 60 + float(s)

    cues = []
    for block in text.strip().split("\n\n")[1:]:
        lines = block.strip().splitlines()
        a, b = lines[1].split(" --> ")
        cues.append((secs(a), secs(b), " ".join(lines[2:])))
    return cues


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def contact_sheet(video: Path, timing: dict, out: Path) -> None:
    frames_dir = out / "frames"
    frames_dir.mkdir(exist_ok=True)
    for old in frames_dir.glob("*.png"):
        old.unlink()
    marks = [(0.0, "00-first")]
    marks += [((c["start"] + c["end"]) / 2, f"{c['index']:02d}-{c['scene']}") for c in timing["cues"]]
    marks += [(timing["duration"] - 0.05, f"{len(timing['cues']) + 1:02d}-last")]
    for t, name in marks:
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(video), "-frames:v", "1", str(frames_dir / f"{name}.png")],
            check=True,
        )
    n = len(marks)
    cols = 7
    rows = -(-n // cols)
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-pattern_type", "glob", "-i", str(frames_dir / "*.png"),
         "-vf", f"scale=216:384,tile={cols}x{rows}:padding=8:color={theme.role('wash')}", "-frames:v", "1", str(out / "contact_sheet.png")],
        check=True,
    )


def validate(reel_id: str) -> dict:
    out = out_dir(reel_id)
    root = reel_dir(reel_id)
    video = out / "reel.mp4"
    checks: list[dict] = []

    def check(name: str, ok: bool, detail: str) -> None:
        checks.append({"name": name, "ok": bool(ok), "detail": detail})

    if not video.exists():
        check("video exists", False, f"{video} not found; run final first")
        return _finish(out, checks, None)
    timing = json.loads((out / "timing.json").read_text())
    storyboard = json.loads((root / "storyboard.json").read_text())

    info = _probe(video)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    audio = [s for s in info["streams"] if s["codec_type"] == "audio"]
    check("video stream", v is not None, "found" if v else "no video stream")
    if v is None:
        return _finish(out, checks, video)
    check("codec", v["codec_name"] == "h264", v["codec_name"])
    check("pixel format", v.get("pix_fmt") == "yuv420p", str(v.get("pix_fmt")))
    check("resolution", (v["width"], v["height"]) == (layout.PIXEL_WIDTH, layout.PIXEL_HEIGHT), f"{v['width']}x{v['height']}")
    num, den = (int(x) for x in v["avg_frame_rate"].split("/"))
    check("frame rate", abs(num / den - layout.FRAME_RATE) < 0.01, f"{num / den:.3f} fps")
    duration = float(info["format"]["duration"])
    check("duration range", 15 <= duration <= 30, f"{duration:.2f}s")
    check("duration matches timing", abs(duration - timing["duration"]) <= 0.1, f"video {duration:.2f}s, plan {timing['duration']:.2f}s")
    want_audio = timing["mode"] == "measured"
    check("audio", bool(audio) == want_audio, f"{len(audio)} audio stream(s); narration {'recorded' if want_audio else 'not recorded, captions carry it'}")
    if audio:
        a_dur = float(audio[0].get("duration", duration))
        check("audio sync", abs(a_dur - duration) <= 0.1, f"audio {a_dur:.2f}s, video {duration:.2f}s")

    if want_audio and audio:
        _audio_checks(video, out, timing, check)

    decode = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-f", "null", "-"], capture_output=True, text=True)
    check("decodes cleanly", decode.returncode == 0 and not decode.stderr.strip(), decode.stderr.strip()[:200] or "no decoder errors")

    frames = _frames(video, 4)
    bg = int(round(np.mean([int(theme.role("ground")[i : i + 2], 16) for i in (1, 3, 5)])))
    content = (np.abs(frames.astype(int) - bg) > 14).mean(axis=(1, 2))
    empty = content < 0.004
    # Two consecutive empty samples (half a second at 4 per second) is an empty stretch; one is a dip.
    runs = [i for i in range(len(empty) - 1) if empty[i] and empty[i + 1]]
    edge = bool(empty[0] or empty[-1])
    detail = f"min content {content.min():.2%} over {len(frames)} samples"
    if empty.any():
        detail += f"; dark samples at {[round(i / 4, 2) for i in np.flatnonzero(empty)[:5]]}s"
    check("no empty stretches", not runs and not edge, detail)
    a_png, b_png = out / "loop-first.png", out / "loop-last.png"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-frames:v", "1", str(a_png)], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-sseof", "-0.1", "-i", str(video), "-frames:v", "1", str(b_png)], check=True)
    loop = subprocess.run(["ffmpeg", "-v", "info", "-i", str(a_png), "-i", str(b_png), "-lavfi", "ssim", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.search(r"All:([0-9.]+)", loop)
    check("loop (first vs last frame, informational)", True, f"SSIM {float(m.group(1)):.3f}; 1.0 is a perfect loop" if m else "not measured")
    from .frames import glitches

    left = glitches(video)
    repairs = json.loads((out / "repairs.json").read_text()) if (out / "repairs.json").exists() else []
    fixed = ", ".join(f"{r['first']}" + (f"-{r['last']}" if r['last'] != r['first'] else "") + f" ({r.get('method', 'held')})" for r in repairs)
    check("no corrupted frames", not left, (f"glitch runs at {[(g.first, g.last) for g in left]}" if left else "none remain") + (f"; repaired in the render: frames {fixed}" if repairs else ""))
    first = frames[0]
    check("first frame has content", (np.abs(first.astype(int) - bg) > 14).mean() > 0.02, f"{(np.abs(first.astype(int) - bg) > 14).mean():.2%} of pixels drawn")

    for ext in ("vtt", "srt"):
        check(f"captions.{ext} exists", (root / f"captions.{ext}").exists(), str(root / f"captions.{ext}"))
    vtt = _parse_vtt((root / "captions.vtt").read_text())
    starts_ok = all(a < b for a, b, _ in vtt) and all(vtt[i][1] <= vtt[i + 1][0] for i in range(len(vtt) - 1))
    check("caption timestamps", starts_ok and vtt[-1][1] <= duration, f"{len(vtt)} cues, last ends {vtt[-1][1]:.2f}s")
    spoken = " ".join(t for _, _, t in vtt)
    check("captions match narration", " ".join(spoken.split()) == " ".join(storyboard["narration"].split()), "identical text" if " ".join(spoken.split()) == " ".join(storyboard["narration"].split()) else "differs")

    report_path = out / "layout.json"
    if report_path.exists():
        report = json.loads(report_path.read_text())
        check("layout: text inside safe area, no overlaps, at most two labels", not report["problems"], "; ".join(report["problems"][:4]) or f"{len(report['snapshots'])} snapshots clean")
        fonts = report.get("fonts", {})
        check("fonts", all(re.match(r"^Lineage Reel ", f) for f in fonts.values()) and bool(fonts), ", ".join(fonts.values()))
    else:
        check("layout report", False, "out/layout.json missing; re-render")

    for name in ("poster.png", "poster.jpg"):
        check(name, (out / name).exists(), str(out / name))
    _rendition_checks(out, duration, want_audio, check)

    contact_sheet(video, timing, out)
    check("contact sheet", (out / "contact_sheet.png").exists(), str(out / "contact_sheet.png"))
    return _finish(out, checks, video)


def _audio_checks(video: Path, out: Path, timing: dict, check) -> None:
    """Loudness for phones, voice clearly above the music, captions starting with the voice."""
    import soundfile as sf

    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(video), "-af", "loudnorm=print_format=json", "-f", "null", "-"],
        capture_output=True, text=True,
    ).stderr
    stats = json.loads(probe[probe.rindex("{") : probe.rindex("}") + 1])
    lufs, peak = float(stats["input_i"]), float(stats["input_tp"])
    check("loudness", -17.5 <= lufs <= -14.5 and peak <= -0.8, f"{lufs:.1f} LUFS integrated, {peak:.1f} dBTP peak (target -16, <= -1)")

    voice, sr = sf.read(out / "narration.wav")
    music, _ = sf.read(out / "music.wav")
    music = music.mean(axis=1) if music.ndim > 1 else music
    hop = int(0.01 * sr)
    n = len(voice) // hop
    env = np.abs(voice[: n * hop]).reshape(n, hop).max(axis=1)
    speech = env > 0.02

    def rms_db(x):
        return 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9)

    v_db = rms_db(voice[: n * hop].reshape(n, hop)[speech])
    m_db = rms_db(music[: n * hop].reshape(n, hop)[speech])
    check("voice above music", v_db - m_db >= 6, f"voice {v_db:.1f} dB vs music {m_db:.1f} dB before ducking ({v_db - m_db:.1f} dB; ducking adds about 7)")

    late = []
    for c in timing["cues"]:
        i0 = int(max(0, c["start"] - 0.1) / 0.01)
        onset = next((i for i in range(i0, min(n, i0 + 80)) if speech[i]), None)
        delta = None if onset is None else onset * 0.01 - c["start"]
        if delta is None or abs(delta) > 0.2:
            late.append(f"cue {c['index']} ({'no speech' if delta is None else f'{delta:+.2f}s'})")
    check("captions start with the voice", not late, "; ".join(late) or f"all {len(timing['cues'])} cues within 0.2 s of speech onset")


def _rendition_checks(out: Path, duration: float, want_audio: bool, check) -> None:
    """The web copy the site serves: right size, same length, inside the storage budget."""
    from .renditions import POSTER_BUDGET_BYTES, WEB_BUDGET_BYTES, WEB_HEIGHT, WEB_WIDTH

    web = out / "web.mp4"
    if not web.exists():
        check("web rendition", False, "out/web.mp4 missing; run final")
        return
    info = _probe(web)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = [s for s in info["streams"] if s["codec_type"] == "audio"]
    d = float(info["format"]["duration"])
    size = web.stat().st_size
    ok = (v["width"], v["height"]) == (WEB_WIDTH, WEB_HEIGHT) and v["codec_name"] == "h264" and abs(d - duration) <= 0.1 and bool(a) == want_audio
    check("web rendition", ok, f"{v['width']}x{v['height']} {v['codec_name']}, {d:.2f}s, {len(a)} audio stream(s)")
    check("web size budget", size <= WEB_BUDGET_BYTES, f"{size / 1e6:.2f} MB (budget {WEB_BUDGET_BYTES / 1e6:.1f} MB)")
    poster = out / "poster.jpg"
    if poster.exists():
        check("poster size budget", poster.stat().st_size <= POSTER_BUDGET_BYTES, f"{poster.stat().st_size / 1e3:.0f} KB (budget {POSTER_BUDGET_BYTES / 1e3:.0f} KB)")


def _finish(out: Path, checks: list[dict], video: Path | None) -> dict:
    result = {
        "passed": all(c["ok"] for c in checks),
        "visual_inspection": "unverified",
        "video_sha256": sha256(video) if video and video.exists() else None,
        "checks": checks,
    }
    (out / "validation.json").write_text(json.dumps(result, indent=2))
    return result
