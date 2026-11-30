"""An original ambient score, synthesised in code so there is nothing to license.

Soft pad chords change on the story beats (one chord per scene, the core gets two), a sparse
glassy arpeggio carries motion, a sine sub holds the floor, and a synthetic room reverb glues it.
Deterministic for a given seed and timing. The voice mixes on top; the mix ducks this under it.
"""

from __future__ import annotations

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
BPM = 84

# Chords as MIDI notes: (root for the sub, pad voicing, arpeggio pool). D major, warm and unresolved
# until the last scene. Scenes not listed fall back to the first chord.
CHORDS = {
    "Dmaj9": (38, [54, 57, 61, 64], [69, 73, 76, 78, 81]),
    "Bm9": (35, [50, 54, 57, 61], [66, 69, 73, 74, 78]),
    "Gmaj9": (31, [47, 50, 54, 57], [66, 69, 71, 74, 78]),
    "A6sus": (33, [52, 54, 59, 61], [69, 71, 73, 76, 78]),
    "D/F#": (42, [50, 54, 57, 62], [66, 69, 74, 76, 78]),
    "Em9": (40, [55, 59, 62, 66], [71, 74, 78, 79, 83]),
    "Cmaj9": (36, [52, 55, 59, 62], [67, 71, 74, 76, 79]),
    "F#m7": (42, [57, 61, 64, 66], [69, 73, 76, 78, 81]),
    "Asus2": (33, [52, 57, 59, 64], [69, 71, 76, 78, 81]),
    "Bbmaj7": (34, [50, 53, 57, 62], [65, 69, 72, 74, 77]),
    "Fmaj9": (41, [53, 57, 60, 64], [67, 69, 72, 76, 79]),
    "Am9": (33, [55, 59, 60, 64], [67, 71, 72, 76, 79]),
}
SCENE_CHORDS = {
    "hook": ["Dmaj9"],
    "problem": ["Bm9"],
    "core": ["Gmaj9", "A6sus"],
    "evidence": ["D/F#"],
    "implication": ["Gmaj9", "Dmaj9"],
}


def hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def _pad_tone(f: float, n: int, rng) -> np.ndarray:
    t = np.arange(n) / SR
    out = np.zeros(n)
    for detune in (-0.0025, 0.0, 0.0028):  # three slightly detuned voices for width
        phase = rng.uniform(0, 2 * np.pi)
        for k, amp in ((1, 1.0), (2, 0.32), (3, 0.12), (4, 0.05)):
            out += amp * np.sin(2 * np.pi * f * (1 + detune) * k * t + phase * k)
    return out / 4.5


def _pluck(f: float, dur: float) -> np.ndarray:
    n = int(dur * SR)
    t = np.arange(n) / SR
    mod = 0.9 * np.exp(-t * 9) * np.sin(2 * np.pi * f * 2.0 * t)  # a touch of FM: glass, not piano
    tone = np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 3.2)
    attack = np.minimum(1, t / 0.006)
    return tone * attack


def _reverb_ir(seconds: float, rng) -> np.ndarray:
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal((2, n)) * np.exp(-t * 6.9 / seconds)
    sos = butter(2, 5200, "low", fs=SR, output="sos")
    ir = sosfilt(sos, ir, axis=1)
    ir[:, : int(0.012 * SR)] *= np.linspace(0, 1, int(0.012 * SR))
    return ir / np.abs(ir).sum(axis=1, keepdims=True) * 18


def score(
    scenes: list[dict],
    duration: float,
    seed: int = 7,
    accents: list[float] | None = None,
    *,
    transpose: int = 0,
    bpm: float = BPM,
    chords: dict[str, list[str]] | None = None,
) -> np.ndarray:
    """Stereo float array (2, n). `scenes` are timing windows: dicts with id, start, end.
    `accents` are reveal times: the pad swells and a low octave of the current root sounds there."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    pad = np.zeros(n)
    sub = np.zeros(n)
    arp = np.zeros((2, n))

    # Chord segments: split a scene evenly between its chords.
    segments = []
    for s in scenes:
        names = (chords or SCENE_CHORDS).get(s["id"], ["Dmaj9"])
        step = (s["end"] - s["start"]) / len(names)
        for i, name in enumerate(names):
            segments.append((s["start"] + i * step, s["start"] + (i + 1) * step, name))

    fade = 0.9
    for a, b, name in segments:
        root, voicing, pool = CHORDS[name]
        root, voicing, pool = root + transpose, [v + transpose for v in voicing], [p + transpose for p in pool]
        i0, i1 = int(max(0, a - fade / 2) * SR), int(min(duration, b + fade) * SR)
        m = i1 - i0
        t = np.arange(m) / SR
        env = np.minimum(1, t / fade) * np.minimum(1, (m / SR - t) / fade)
        chord = sum(_pad_tone(hz(p), m, rng) for p in voicing) / len(voicing)
        pad[i0:i1] += chord * env
        sub[i0:i1] += 0.5 * np.sin(2 * np.pi * hz(root + 12) * t) * env

        # Eighth-note arpeggio, sparse and gently panned.
        eighth = 60 / bpm / 2
        k = int(np.ceil(a / eighth))
        pattern = [0, 2, 1, 3, 2, 4, 3, 1]
        while k * eighth < b - 0.05:
            if rng.random() > 0.3:
                note = pool[pattern[k % len(pattern)]]
                tone = _pluck(hz(note), 1.6) * rng.uniform(0.55, 0.85)
                j0 = int(k * eighth * SR)
                j1 = min(n, j0 + len(tone))
                pan = 0.5 + 0.35 * np.sin(k * 0.9)
                arp[0, j0:j1] += tone[: j1 - j0] * (1 - pan)
                arp[1, j0:j1] += tone[: j1 - j0] * pan
            k += 1

    swell = np.ones(n)
    for t_acc in accents or []:
        i = int(t_acc * SR)
        seg = next((sg for sg in segments if sg[0] <= t_acc < sg[1]), segments[-1])
        root = CHORDS[seg[2]][0] + transpose
        m = min(n - i, int(2.5 * SR))
        if m <= 0:
            continue
        tt = np.arange(m) / SR
        sub[i : i + m] += 0.6 * np.sin(2 * np.pi * hz(root + 12) * tt) * np.minimum(1, tt / 0.05) * np.exp(-tt / 1.1)
        swell[i : i + m] += 0.45 * np.minimum(1, tt / 0.15) * np.exp(-tt / 0.9)
    pad = pad * swell
    dry = np.vstack([pad * 0.55 + sub * 0.35, pad * 0.55 + sub * 0.35]) + arp * 0.16
    sos = butter(2, 6500, "low", fs=SR, output="sos")
    dry = sosfilt(sos, dry, axis=1)
    ir = _reverb_ir(2.6, rng)
    wet = np.vstack([fftconvolve(dry[0], ir[0])[:n], fftconvolve(dry[1], ir[1])[:n]])
    mix = 0.72 * dry + 0.38 * wet

    t = np.arange(n) / SR
    mix *= np.minimum(1, t / 0.4) * np.minimum(1, (duration - t) / 1.6)  # swell in, ring out
    return mix / (np.abs(mix).max() + 1e-9) * 0.5
