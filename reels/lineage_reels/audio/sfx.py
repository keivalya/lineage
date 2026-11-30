"""Procedural sound design: small, soft sounds synthesised in code and placed at the exact frame a
scene marks with `self.sfx(kind)`. Nothing is sampled, so nothing needs a licence.

Kinds (keep the palette small so every reel sounds like Lineage):
  pop       a point appears                     tick      a step, a token, a counter
  whoosh    a camera move or a large transition slide     an object glides into place
  rise      something grows from the floor      settle    a sequence commits; an object lands
  collide   a failure: contact, a wrong turn    reveal    the insight lands (also accents the music)
  shimmer   a process running over time (pass `dur`), e.g. denoising steps
"""

from __future__ import annotations

import numpy as np
from scipy.signal import butter, sosfilt

SR = 48000
KINDS = ("pop", "tick", "whoosh", "slide", "rise", "settle", "collide", "reveal", "shimmer")


def _t(dur: float) -> np.ndarray:
    return np.arange(int(dur * SR)) / SR


def _band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)


def _env(t: np.ndarray, attack: float, decay: float) -> np.ndarray:
    return np.minimum(1, t / max(attack, 1e-4)) * np.exp(-np.maximum(t - attack, 0) / decay)


def synth(kind: str, rng: np.random.Generator, dur: float | None = None) -> np.ndarray:
    if kind == "pop":
        t = _t(0.12)
        f = 900 * np.exp(-t * 18) + 500
        return 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * _env(t, 0.002, 0.03)
    if kind == "tick":
        t = _t(0.05)
        return 0.5 * _band(rng.standard_normal(len(t)), 2500, 7000) * _env(t, 0.001, 0.008)
    if kind in ("whoosh", "slide"):
        d = dur or (0.7 if kind == "whoosh" else 0.4)
        t = _t(d)
        noise = rng.standard_normal(len(t))
        lo, hi = (300, 2400) if kind == "whoosh" else (600, 3000)
        sweep = np.interp(t, [0, d * 0.6, d], [lo, hi, lo * 1.4])
        out = np.zeros_like(noise)
        step = 1024
        for i in range(0, len(t), step):  # time-varying band-pass in blocks
            c = sweep[i]
            out[i : i + step] = _band(noise[i : i + step], c * 0.7, min(c * 1.4, SR / 2 - 100))
        shape = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 1.5
        return 0.35 * out * shape
    if kind == "rise":
        d = dur or 1.4
        t = _t(d)
        f = np.interp(t, [0, d], [55, 82])
        tone = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(4 * np.pi * np.cumsum(f) / SR)
        air = _band(rng.standard_normal(len(t)), 400, 1800) * 0.25
        shape = (t / d) ** 1.6 * np.exp(-np.maximum(t - 0.85 * d, 0) / 0.15)
        return 0.4 * (tone + air) * shape
    if kind == "settle":
        t = _t(0.6)
        body = np.sin(2 * np.pi * 70 * t) * _env(t, 0.004, 0.12)
        click = _band(rng.standard_normal(len(t)), 1500, 5000) * _env(t, 0.001, 0.01) * 0.3
        return 0.55 * (body + click)
    if kind == "collide":
        t = _t(0.5)
        body = np.sin(2 * np.pi * 58 * t) * _env(t, 0.002, 0.09)
        knock = _band(rng.standard_normal(len(t)), 180, 900) * _env(t, 0.001, 0.05)
        return 0.7 * (body + 0.6 * knock)
    if kind == "reveal":
        t = _t(2.2)
        partials = [(1.0, 1.0), (2.76, 0.42), (5.4, 0.18), (8.93, 0.08)]  # bell-like, inharmonic
        tone = sum(a * np.sin(2 * np.pi * 587.3 * r * t) * np.exp(-t * (1.6 + r * 0.5)) for r, a in partials)
        return 0.32 * tone * np.minimum(1, t / 0.01)
    if kind == "shimmer":
        d = dur or 2.0
        out = np.zeros(int(d * SR))
        n = int(d * 14)
        for i in range(n):  # sparse glassy grains whose pitch climbs as the process converges
            start = int(i / n * d * SR)
            f = 1800 + 1400 * (i / max(n - 1, 1)) + rng.uniform(-120, 120)
            g = np.sin(2 * np.pi * f * _t(0.07)) * _env(_t(0.07), 0.002, 0.02) * rng.uniform(0.4, 1.0)
            out[start : start + len(g)] += g[: len(out) - start]
        return 0.12 * out * np.minimum(1, np.arange(len(out)) / (0.2 * SR))
    raise ValueError(f"unknown sfx kind {kind!r}; use one of {KINDS}")


def track(events: list[dict], duration: float, seed: int = 11) -> np.ndarray:
    """Stereo (2, n) track with every event placed and gently panned."""
    rng = np.random.default_rng(seed)
    n = int(duration * SR)
    out = np.zeros((2, n))
    for e in events:
        x = synth(e["kind"], rng, e.get("dur")) * e.get("gain", 1.0)
        i0 = int(e["t"] * SR)
        if i0 >= n:
            continue
        x = x[: n - i0]
        pan = float(np.clip(e.get("pan", 0.0), -1, 1))
        out[0, i0 : i0 + len(x)] += x * np.sqrt((1 - pan) / 2)
        out[1, i0 : i0 + len(x)] += x * np.sqrt((1 + pan) / 2)
    return out
