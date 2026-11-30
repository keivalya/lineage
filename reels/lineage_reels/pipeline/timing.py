"""Turn a storyboard into a timing plan: scene windows and caption cues.

Two modes:

- measured (default): one narration clip per scene (lineage_reels.audio.voice). Each scene lasts
  as long as its clip plus a short lead-in and tail; cue times are the spoken spans measured inside
  the clip. Durations are never estimated from text when audio exists.
- planned (`--silent`): no narration. Scene windows come from the storyboard and cues are spread
  over each window in proportion to their length; captions carry the narration on screen.

The plan is written to out/timing.json; the scene code, captions and the audio mix all read it,
so burned-in captions, the WebVTT file and the voice cannot drift apart.
"""

from __future__ import annotations

import json
import subprocess
from dataclasses import asdict, dataclass
from pathlib import Path

from .storyboard import MAX_CUE_CHARS_PER_SECOND, Plan

LEAD = {"hook": 0.25}  # seconds of picture before the voice starts in a scene
DEFAULT_LEAD = 0.3
TAIL = {"implication": 0.9}  # the last frame holds a moment after the last word
DEFAULT_TAIL = 0.4
MIN_SHARE = 0.75  # a narrated scene keeps at least this share of its storyboard length
CUE_GAP = 0.06
MIN_CUE = 0.8


@dataclass
class Cue:
    index: int
    scene: str
    start: float
    end: float
    text: str


@dataclass
class SceneWindow:
    id: str
    start: float
    end: float
    audio: str | None
    audio_duration: float | None
    voice_start: float | None


def probe_duration(path: Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "json", str(path)],
        check=True, capture_output=True, text=True,
    ).stdout
    return float(json.loads(out)["format"]["duration"])


def _spread(cues: list[str], start: float, end: float) -> list[tuple[float, float]]:
    weights = [len(c) + 8 for c in cues]  # +8: every cue needs a beat to be read at all
    span = end - start - CUE_GAP * (len(cues) - 1)
    total = sum(weights)
    out, t = [], start
    for w in weights:
        d = span * w / total
        out.append((t, t + d))
        t += d + CUE_GAP
    return out


def build(plan: Plan, voice: dict | None = None) -> dict:
    """`voice` is the dict written by audio.voice.narrate (or None for a silent reel)."""
    sb = plan.storyboard
    windows: list[SceneWindow] = []
    cues: list[Cue] = []
    t = 0.0
    for s in sb["scenes"]:
        planned = s["end"] - s["start"]
        v = (voice or {}).get("scenes", {}).get(s["id"])
        if v:
            lead = LEAD.get(s["id"], DEFAULT_LEAD)
            tail = TAIL.get(s["id"], DEFAULT_TAIL)
            length = max(lead + v["duration"] + tail, MIN_SHARE * planned)
            v0 = t + lead
            spans = [(v0 + a, v0 + b) for a, b in v["cues"]]
            # A cue stays up through the pause that follows it, until the next one starts.
            timed = []
            for i, (a, b) in enumerate(spans):
                end = spans[i + 1][0] - CUE_GAP if i + 1 < len(spans) else min(b + 0.35, t + length - 0.05)
                timed.append((a, max(end, b)))
            windows.append(SceneWindow(s["id"], t, t + length, v["path"], v["duration"], v0))
        else:
            length = planned
            timed = _spread(s["caption_cues"], t + (0.05 if t else 0.0), t + length - 0.15)
            windows.append(SceneWindow(s["id"], t, t + length, None, None, None))
        for text, (a, b) in zip(s["caption_cues"], timed):
            cues.append(Cue(len(cues) + 1, s["id"], round(a, 3), round(b, 3), text))
        t += length

    voiced = [w for w in windows if w.audio]
    if voiced and len(voiced) != len(windows):
        plan.errors.append(f"narration exists for some scenes but not {[w.id for w in windows if not w.audio]}")
    for c in cues:
        d = c.end - c.start
        if d < MIN_CUE:
            plan.errors.append(f"cue {c.index} ({c.text!r}) is on screen for only {d:.2f}s")
        if not voiced and len(c.text) / d > MAX_CUE_CHARS_PER_SECOND:
            plan.warnings.append(f"cue {c.index} needs {len(c.text) / d:.1f} characters per second to read")
    if not 15 <= t <= 30:
        plan.errors.append(f"timed duration {t:.2f}s is outside 15-30s; shorten the narration or narrow the thesis")
    if voiced:
        words = len(sb["narration"].split())
        speech = sum(w.audio_duration or 0 for w in voiced)
        wpm = words / speech * 60
        if not 130 <= wpm <= 175:
            plan.warnings.append(f"narration pace {wpm:.0f} wpm (contract 135-165)")

    return {
        "reel_id": plan.reel_id,
        "mode": "measured" if voiced else "planned",
        "duration": round(t, 3),
        "voice": {k: voice[k] for k in ("voice", "speed", "model", "model_sha256")} if voice else None,
        "music": sb.get("music"),
        "scenes": [asdict(w) for w in windows],
        "cues": [asdict(c) for c in cues],
    }


def _stamp(seconds: float, sep: str) -> str:
    ms = round(seconds * 1000)
    h, rem = divmod(ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d}{sep}{ms:03d}"


def to_vtt(timing: dict) -> str:
    lines = ["WEBVTT", ""]
    for c in timing["cues"]:
        lines += [str(c["index"]), f"{_stamp(c['start'], '.')} --> {_stamp(c['end'], '.')}", c["text"], ""]
    return "\n".join(lines)


def to_srt(timing: dict) -> str:
    lines = []
    for c in timing["cues"]:
        lines += [str(c["index"]), f"{_stamp(c['start'], ',')} --> {_stamp(c['end'], ',')}", c["text"], ""]
    return "\n".join(lines)
