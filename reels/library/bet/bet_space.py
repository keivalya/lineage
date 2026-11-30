"""Geometry for the BeT reel: a two-dimensional move space, the demonstrated moves in it, k-means
stones, the nearest-stone cells they cut the space into, and the ripples that draw those cells.

Pure numpy, no Manim, so it can be checked on its own. Everything here is an illustration of the
method (storyboard `simplifications`), but the computations are the real ones: Lloyd's algorithm
for k-means, exact nearest-stone (Voronoi) boundaries clipped to the disc, and the BeT encoding
move = stone + offset, with the offset the move minus its nearest stone.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

RADIUS = 3.0  # the move disc, world units
SEED = 2206


def _polar(rng, angle: float, radius: float, n: int, spread_deg: float, spread_r: float) -> np.ndarray:
    a = np.radians(angle + rng.normal(0, spread_deg, n))
    r = radius + rng.normal(0, spread_r, n)
    return np.column_stack([r * np.cos(a), r * np.sin(a)])


def moves(seed: int = SEED) -> tuple[np.ndarray, np.ndarray]:
    """(n, 2) demonstrated moves (90 degrees = straight ahead) and a mask of the fork situation's moves.

    One dataset from many situations, mirrored left to right so the drawing stays symmetric. The
    fork moves are what demonstrators did in the situation the problem beat zooms in on: a fast
    move forward-left or forward-right. Slower moves in the same directions come from other
    situations, so the stones sit between the two and the fork offset is visible.
    """
    rng = np.random.default_rng(seed)
    groups = [
        (_polar(rng, 126, 2.42, 26, 11, 0.13), True),  # fork, forward-left
        (_polar(rng, 132, 1.72, 20, 12, 0.14), False),  # slower, same direction
        (_polar(rng, 196, 1.75, 20, 8, 0.18), False),  # left
    ]
    left = np.vstack([g for g, _ in groups])
    fork_left = np.concatenate([[f] * len(g) for g, f in groups])
    back = _polar(rng, 270, 1.5, 10, 9, 0.18)
    fine = rng.normal(0, 0.24, (9, 2)) + np.array([0, -0.12])  # small corrections near zero
    mirror = np.array([-1.0, 1.0])
    pts = np.vstack([left, left * mirror, back, back * mirror, fine, fine * mirror])
    fork = np.concatenate([fork_left, fork_left, np.zeros(2 * (len(back) + len(fine)), bool)])
    r = np.linalg.norm(pts, axis=1, keepdims=True)
    pts = np.where(r > RADIUS - 0.08, pts / r * (RADIUS - 0.08), pts)
    return pts, fork


def kmeans_start() -> np.ndarray:
    """A fixed, symmetric start for Lloyd's algorithm, so the drawing stays symmetric."""
    def p(a, r):
        return np.array([r * np.cos(np.radians(a)), r * np.sin(np.radians(a))])

    left = [p(100, 1.5), p(158, 2.55), p(215, 1.25)]
    return np.array(left + [s * np.array([-1.0, 1.0]) for s in left] + [np.array([0.0, -1.9]), np.array([0.0, 0.45])])


def nearest(points: np.ndarray, stones: np.ndarray) -> np.ndarray:
    d2 = ((points[:, None, :] - stones[None]) ** 2).sum(-1)
    return d2.argmin(1)


def lloyd(points: np.ndarray, start: np.ndarray, iters: int = 60) -> list[np.ndarray]:
    """Stone positions after each Lloyd step, starting with `start`, until they stop moving."""
    out = [start.copy()]
    c = start.copy()
    for _ in range(iters):
        lab = nearest(points, c)
        new = np.array([points[lab == i].mean(0) if (lab == i).any() else c[i] for i in range(len(c))])
        out.append(new)
        if np.abs(new - c).max() < 1e-7:
            break
        c = new
    return out


@dataclass
class Edge:
    i: int
    j: int
    mid: np.ndarray  # closest point of the bisector to both stones
    d: np.ndarray  # unit direction along the bisector
    s0: float
    s1: float
    h: float  # distance from either stone to `mid`

    def segment(self, reach: float | None = None) -> tuple[np.ndarray, np.ndarray] | None:
        """Endpoints of the part of the edge a ripple of radius `reach` has touched (all if None)."""
        a, b = self.s0, self.s1
        if reach is not None:
            if reach <= self.h:
                return None
            w = np.sqrt(reach**2 - self.h**2)
            a, b = max(a, -w), min(b, w)
        if b - a < 1e-4:
            return None
        return self.mid + a * self.d, self.mid + b * self.d


def voronoi_edges(stones: np.ndarray, radius: float = RADIUS) -> list[Edge]:
    """Exact nearest-stone boundaries inside the disc: for each pair, the interval of their bisector
    where they are the two nearest stones."""
    edges = []
    k = len(stones)
    for i in range(k):
        for j in range(i + 1, k):
            si, sj = stones[i], stones[j]
            mid = (si + sj) / 2
            n = sj - si
            dist = np.linalg.norm(n)
            if dist < 1e-9:
                continue
            d = np.array([-n[1], n[0]]) / dist
            lo, hi = -np.inf, np.inf
            ok = True
            for m in range(k):
                if m in (i, j):
                    continue
                g = stones[m] - si
                # |P - si|^2 <= |P - sm|^2  <=>  2 P.g <= |sm|^2 - |si|^2, with P = mid + s d
                rhs = stones[m] @ stones[m] - si @ si - 2 * mid @ g
                coef = 2 * d @ g
                if abs(coef) < 1e-12:
                    if rhs < 0:
                        ok = False
                        break
                    continue
                if coef > 0:
                    hi = min(hi, rhs / coef)
                else:
                    lo = max(lo, rhs / coef)
            if not ok or hi <= lo:
                continue
            # clip to the disc: |mid + s d|^2 <= R^2
            b = mid @ d
            c = mid @ mid - radius**2
            disc = b * b - c
            if disc <= 0:
                continue
            r0, r1 = -b - np.sqrt(disc), -b + np.sqrt(disc)
            lo, hi = max(lo, r0), min(hi, r1)
            if hi - lo > 1e-4:
                edges.append(Edge(i, j, mid, d, lo, hi, dist / 2))
    return edges


def ripple_arcs(stones: np.ndarray, i: int, r: float, radius: float = RADIUS, samples: int = 160) -> list[np.ndarray]:
    """Arcs of the circle of radius r around stone i that lie in its own cell and inside the disc."""
    if r <= 1e-3:
        return []
    t = np.linspace(0, 2 * np.pi, samples, endpoint=False)
    pts = stones[i] + r * np.column_stack([np.cos(t), np.sin(t)])
    own = (nearest(pts, stones) == i) & (np.linalg.norm(pts, axis=1) <= radius)
    if not own.any():
        return []
    if own.all():
        return [np.vstack([pts, pts[:1]])]
    # contiguous runs, wrapping around
    start = int(np.flatnonzero(~own)[0])
    order = np.roll(np.arange(samples), -start)
    arcs, cur = [], []
    for idx in order:
        if own[idx]:
            cur.append(pts[idx])
        elif cur:
            arcs.append(np.array(cur))
            cur = []
    if cur:
        arcs.append(np.array(cur))
    return [a for a in arcs if len(a) >= 2]


@dataclass
class Space:
    """Everything the reel draws, computed once."""

    points: np.ndarray
    fork: np.ndarray
    steps: list[np.ndarray]  # stone positions: k-means++ start, then each Lloyd step
    stones: np.ndarray  # converged
    label: np.ndarray  # nearest stone of every move
    probs: np.ndarray  # share of the fork situation's moves that round to each stone
    mean_fork: np.ndarray  # what MSE regression outputs in the fork situation

    def target(self, stone: int) -> np.ndarray:
        """BeT's continuous action after sampling `stone` in the fork situation: the stone plus the
        mean offset of the fork moves in its cell (the target of the masked offset loss)."""
        sel = self.fork & (self.label == stone)
        return self.stones[stone] + (self.points[sel] - self.stones[stone]).mean(0)


def build() -> Space:
    pts, fork = moves()
    steps = lloyd(pts, kmeans_start())
    stones = steps[-1]
    label = nearest(pts, stones)
    counts = np.bincount(label[fork], minlength=len(stones)).astype(float)
    probs = (counts + 0.35) / (counts + 0.35).sum()  # a little mass everywhere, like a softmax
    return Space(pts, fork, steps, stones, label, probs, pts[fork].mean(0))


if __name__ == "__main__":
    s = build()
    print("moves", len(s.points), "fork", int(s.fork.sum()), "lloyd steps", len(s.steps) - 1)
    for i, (st, p) in enumerate(zip(s.stones, s.probs)):
        n_all = int((s.label == i).sum())
        n_fork = int((s.fork & (s.label == i)).sum())
        ang = np.degrees(np.arctan2(st[1], st[0]))
        print(f"stone {i}: ({st[0]:+.2f},{st[1]:+.2f}) r={np.linalg.norm(st):.2f} ang={ang:6.1f} n={n_all:3d} fork={n_fork:2d} p={p:.3f}")
    print("mean of fork moves", s.mean_fork, "nearest move to it", np.linalg.norm(s.points - s.mean_fork, axis=1).min())
    for i in np.argsort(-s.probs)[:4]:
        print("target", i, s.target(i), "offset", np.linalg.norm(s.target(i) - s.stones[i]))
    print("edges", len(voronoi_edges(s.stones)))
    print("step shifts", [float(np.abs(s.steps[t + 1] - s.steps[t]).max()) for t in range(min(5, len(s.steps) - 1))])
