"""Narration with Kokoro-82M (Apache-2.0 weights, run locally through kokoro-onnx, MIT).

One clip per scene, synthesised in a single pass so the sentence keeps its natural prosody.
Caption cues are then located inside the clip by measuring its pauses, so caption timing comes
from the audio itself, never from a words-per-minute estimate. The written narration stays on
screen; the lexicon only changes what the voice says ("T-block" is spoken "tee block").
"""

from __future__ import annotations

import json
import re
from dataclasses import dataclass
from functools import cache
from pathlib import Path

import numpy as np

from ..paths import CACHE

MODEL = CACHE / "voice" / "kokoro-v1.0.onnx"
VOICES = CACHE / "voice" / "voices-v1.0.bin"
MODEL_SHA256 = "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5"
VOICES_SHA256 = "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d"
RELEASE = "https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0"

# The Lineage narrator. Change it here and every reel changes with it.
VOICE = "af_heart"
SPEED = 1.03
LANG = "en-us"
SAMPLE_RATE = 24000

LEXICON_FILE = Path(__file__).with_name("lexicon.json")
HOP = 0.01  # seconds per envelope frame
MIN_PAUSE = 0.07


@dataclass
class SceneVoice:
    scene: str
    path: Path
    duration: float
    cues: list[tuple[float, float]]  # spoken span of each caption cue, seconds from clip start
    split: str  # "pauses" when every cue boundary was found in the audio, else "per-cue"


_EXTRA: dict[str, str] = {}  # the current reel's own lexicon (library/<id>/lexicon.json), set by narrate()


def spoken(text: str) -> str:
    lexicon = {**json.loads(LEXICON_FILE.read_text()), **_EXTRA}
    out = text
    for written, said in sorted(lexicon.items(), key=lambda kv: -len(kv[0])):
        out = re.sub(rf"(?<!\w){re.escape(written)}(?!\w)", said, out)
    return out


@cache
def _engine():
    import hashlib

    from kokoro_onnx import Kokoro

    for path, digest in ((MODEL, MODEL_SHA256), (VOICES, VOICES_SHA256)):
        if not path.exists():
            raise FileNotFoundError(f"{path} missing. Download it from {RELEASE} (see reels/CONTRACT.md).")
        h = hashlib.sha256()
        with path.open("rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        if h.hexdigest() != digest:
            raise RuntimeError(f"{path.name} does not match its pinned checksum")
    return Kokoro(str(MODEL), str(VOICES))


def synthesize(text: str) -> np.ndarray:
    samples, sr = _engine().create(spoken(text), voice=VOICE, speed=SPEED, lang=LANG)
    if sr != SAMPLE_RATE:
        raise RuntimeError(f"unexpected sample rate {sr}")
    return np.asarray(samples, dtype=np.float32)


def _envelope(x: np.ndarray) -> np.ndarray:
    hop = int(HOP * SAMPLE_RATE)
    n = len(x) // hop
    frames = x[: n * hop].reshape(n, hop)
    return np.sqrt((frames**2).mean(axis=1) + 1e-12)


def _silences(x: np.ndarray) -> tuple[list[tuple[float, float]], float, float]:
    """Pauses inside the clip, plus where speech starts and ends."""
    env = _envelope(x)
    thresh = max(env.max() * 0.04, 1e-4)
    voiced = env > thresh
    idx = np.flatnonzero(voiced)
    if not len(idx):
        raise RuntimeError("synthesised clip is silent")
    first, last = idx[0] * HOP, (idx[-1] + 1) * HOP
    runs, start = [], None
    for i, v in enumerate(voiced):
        if not v and start is None:
            start = i
        elif v and start is not None:
            if (i - start) * HOP >= MIN_PAUSE and start * HOP > first:
                runs.append((start * HOP, i * HOP))
            start = None
    return runs, first, last


def _trim(x: np.ndarray, first: float, last: float, pad: float = 0.03) -> np.ndarray:
    a = max(0, int((first - pad) * SAMPLE_RATE))
    b = min(len(x), int((last + pad) * SAMPLE_RATE))
    return x[a:b]


def scene_voice(scene: dict, out: Path) -> SceneVoice:
    """Synthesise one scene and locate its caption cues inside the clip."""
    import soundfile as sf

    cues = scene["caption_cues"]
    x = synthesize(scene["narration"])
    pauses, first, last = _silences(x)
    x = _trim(x, first, last)
    pauses = [(a - first + 0.03, b - first + 0.03) for a, b in pauses]
    total = len(x) / SAMPLE_RATE

    spans: list[tuple[float, float]] | None = None
    if len(cues) == 1:
        spans = [(0.0, total)]
    else:
        # Expected boundary positions from spoken length; take the nearest unused pause, in order.
        lengths = np.array([len(spoken(c)) for c in cues], dtype=float)
        expected = np.cumsum(lengths)[:-1] / lengths.sum() * total
        chosen, used = [], -1
        for e in expected:
            options = [(abs((a + b) / 2 - e), j) for j, (a, b) in enumerate(pauses) if j > used]
            if not options:
                break
            dist, j = min(options)
            if dist > 0.22 * total:
                break
            chosen.append(j)
            used = j
        if len(chosen) == len(cues) - 1:
            bounds = [0.0] + [v for j in chosen for v in pauses[j]] + [total]
            spans = [(bounds[2 * i], bounds[2 * i + 1]) for i in range(len(cues))]

    split = "pauses"
    if spans is None:
        # Fall back to one clip per cue, joined with short measured gaps.
        split = "per-cue"
        parts, spans, t = [], [], 0.0
        for c in cues:
            y = synthesize(c)
            _, f, l = _silences(y)
            y = _trim(y, f, l)
            gap = 0.28 if c.rstrip()[-1:] in ".?!:" else 0.14
            spans.append((t, t + len(y) / SAMPLE_RATE))
            parts += [y, np.zeros(int(gap * SAMPLE_RATE), dtype=np.float32)]
            t += len(y) / SAMPLE_RATE + gap
        x = np.concatenate(parts[:-1])
        total = len(x) / SAMPLE_RATE

    path = out / f"{scene['id']}.wav"
    sf.write(path, x, SAMPLE_RATE, subtype="PCM_16")
    return SceneVoice(scene["id"], path, total, [(round(a, 3), round(b, 3)) for a, b in spans], split)


def narrate(plan, out: Path) -> dict:
    """Synthesise every scene; returns {scene: SceneVoice as dict} and writes voice.json."""
    out.mkdir(parents=True, exist_ok=True)
    own = plan.root / "lexicon.json"
    _EXTRA.clear()
    if own.exists():
        _EXTRA.update(json.loads(own.read_text()))
    result = {}
    for s in plan.storyboard["scenes"]:
        v = scene_voice(s, out)
        result[s["id"]] = {"path": str(v.path), "duration": round(v.duration, 3), "cues": v.cues, "split": v.split}
    meta = {"voice": VOICE, "speed": SPEED, "model": MODEL.name, "model_sha256": MODEL_SHA256, "scenes": result}
    (out / "voice.json").write_text(json.dumps(meta, indent=2))
    return meta
