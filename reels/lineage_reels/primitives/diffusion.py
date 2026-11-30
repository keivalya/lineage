"""Diffusion sampling you can draw: a real DDPM reverse process over action sequences.

The denoiser is exact for a data distribution made of a few known action sequences (modes),
so the picture behaves the way a trained diffusion policy is meant to: every run starts from
Gaussian noise, the whole sequence is refined together, and different noise settles into
different modes instead of their average. It is an illustration of the mechanism, not a
trained network; reels that use it must say so (storyboard `simplifications`).
"""

from __future__ import annotations

import numpy as np
from manim import Dot, VGroup, VMobject, interpolate_color, ManimColor

from ..design import theme


def cosine_alpha_bar(steps: int, s: float = 0.008) -> np.ndarray:
    """Cumulative signal level for k = 0..steps (Nichol and Dhariwal's cosine schedule)."""
    t = np.linspace(0, steps, steps + 1) / steps
    f = np.cos((t + s) / (1 + s) * np.pi / 2) ** 2
    return np.clip(f / f[0], 1e-5, 1.0)


def posterior_mean(x: np.ndarray, modes: np.ndarray, alpha_bar: float, spread: float) -> np.ndarray:
    """E[x0 | xk] when x0 is one of `modes` (equal weight) plus isotropic Gaussian `spread`."""
    scale = np.sqrt(alpha_bar)
    var = 1 - alpha_bar + alpha_bar * spread**2
    d2 = ((x[None] - scale * modes) ** 2).reshape(len(modes), -1).sum(axis=1)
    logits = -d2 / (2 * var)
    w = np.exp(logits - logits.max())
    w /= w.sum()
    # Within a mode, the Gaussian posterior shrinks toward the noisy sample slightly.
    gain = alpha_bar * spread**2 / var
    x0_given_mode = modes + gain * (x[None] / max(scale, 1e-6) - modes)
    return np.tensordot(w, x0_given_mode, axes=1)


def sample(modes: np.ndarray, *, steps: int = 48, seed: int = 0, eta: float = 1.0, spread: float = 0.02) -> np.ndarray:
    """Reverse diffusion from pure noise. Returns states for k = steps..0, shape (steps+1, *mode)."""
    rng = np.random.default_rng(seed)
    ab = cosine_alpha_bar(steps)
    x = rng.standard_normal(modes.shape[1:])
    states = [x.copy()]
    for k in range(steps, 0, -1):
        a_k, a_prev = ab[k], ab[k - 1]
        beta = 1 - a_k / a_prev
        x0 = posterior_mean(x, modes, a_k, spread)
        mean = (np.sqrt(a_prev) * beta / (1 - a_k)) * x0 + (np.sqrt(a_k / a_prev) * (1 - a_prev) / (1 - a_k)) * x
        var = eta * beta * (1 - a_prev) / (1 - a_k)
        x = mean + (np.sqrt(var) * rng.standard_normal(x.shape) if k > 1 else 0)
        states.append(x.copy())
    return np.array(states)


def nearest_mode(x: np.ndarray, modes: np.ndarray) -> int:
    return int(np.argmin(((modes - x[None]) ** 2).reshape(len(modes), -1).sum(axis=1)))


def find_seed(modes: np.ndarray, target: int, *, start: int = 0, **kw) -> int:
    """First seed whose run ends in mode `target`. Deterministic."""
    for seed in range(start, start + 500):
        if nearest_mode(sample(modes, seed=seed, **kw)[-1], modes) == target:
            return seed
    raise RuntimeError(f"no seed in 500 tries ends in mode {target}")


def noise_level(steps: int) -> np.ndarray:
    """sqrt(1 - alpha_bar) for k = steps..0: 1 at pure noise, 0 when clean."""
    return np.sqrt(1 - cosine_alpha_bar(steps))[::-1]


class ActionSequence(VGroup):
    """A sequence of planar actions drawn as dots joined in order.

    `set_state(points, noise)` moves the dots (2D or 3D points); colour runs from the noise grey to the action
    family colour as noise falls, and the joining line firms up as the sequence becomes coherent.
    """

    def __init__(self, n: int, *, family: str = "diffusion", radius: float = 0.075, start=None):
        super().__init__()
        self.n = n
        self.start = None if start is None else np.array([start[0], start[1], start[2] if len(start) > 2 else 0.0])
        self.noisy = ManimColor(theme.role("noise"))
        self.clean = ManimColor(theme.role(family))
        self.line = VMobject().set_stroke(self.noisy, width=2.5, opacity=0.35)
        self.dots = VGroup(*[Dot(radius=radius, color=self.noisy) for _ in range(n)])
        self.add(self.line, self.dots)

    def set_state(self, points: np.ndarray, noise: float) -> "ActionSequence":
        pts = [np.array([p[0], p[1], p[2] if len(p) > 2 else 0.0]) for p in points]
        for dot, p in zip(self.dots, pts):
            dot.move_to(p)
        clean = float(np.clip(1 - noise, 0, 1))
        color = interpolate_color(self.noisy, self.clean, clean**1.5)
        self.dots.set_color(color)
        corners = ([self.start] if self.start is not None else []) + pts
        self.line.set_points_as_corners(corners)
        self.line.set_stroke(color, width=2.5 + 2.5 * clean, opacity=0.3 + 0.6 * clean)
        return self
