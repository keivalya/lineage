/**
 * Diffusion Policy geometry and mathematics, shared by every scene of this reel.
 * Mirrors scene.py (the Manim version): same table, same two demonstrated paths, same exact
 * two-mode DDPM sampler, so every engine draws the same science.
 */

export type V2 = [number, number]

export const START: V2 = [0, -3.2]
export const GOAL: V2 = [0, 3.2]
export const BAR_CENTER: V2 = [0, 1.05]
export const BAR = { w: 2.5, h: 0.62 }
export const STEM = { w: 0.62, h: 1.5 }
export const STEM_FRONT = BAR_CENTER[1] - BAR.h / 2 - STEM.h
export const LEFT_WAYPOINTS: V2[] = [START, [-1.15, -2.55], [-1.95, -1.1], [-2.1, 0.45], [-1.9, 1.95], [-1.0, 2.9], GOAL]
export const RIGHT_WAYPOINTS: V2[] = LEFT_WAYPOINTS.map(([x, y]) => [-x, y] as V2)

/** The T outline (counter-clockwise) for drawing. */
export function tOutline(): V2[] {
  const [cx, cy] = BAR_CENTER
  const top = cy + BAR.h / 2
  const barBottom = cy - BAR.h / 2
  return [
    [cx - BAR.w / 2, top], [cx + BAR.w / 2, top], [cx + BAR.w / 2, barBottom], [cx + STEM.w / 2, barBottom],
    [cx + STEM.w / 2, STEM_FRONT], [cx - STEM.w / 2, STEM_FRONT], [cx - STEM.w / 2, barBottom], [cx - BAR.w / 2, barBottom],
  ]
}

export function insideT([x, y]: V2, pad = 0): boolean {
  const [cx, cy] = BAR_CENTER
  const inBar = Math.abs(x - cx) <= BAR.w / 2 + pad && Math.abs(y - cy) <= BAR.h / 2 + pad
  const inStem = Math.abs(x - cx) <= STEM.w / 2 + pad && y <= cy && y >= STEM_FRONT - pad
  return inBar || inStem
}

/** Centripetal Catmull-Rom through points, resampled to n points evenly spaced by arc length. */
export function smooth(points: V2[], n: number): V2[] {
  const dense: V2[] = []
  const P = [points[0], ...points, points[points.length - 1]]
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]]
    for (let s = 0; s < 24; s++) {
      const t = s / 24
      const t2 = t * t
      const t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  dense.push(points[points.length - 1])
  const cum = [0]
  for (let i = 1; i < dense.length; i++) cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))
  const total = cum[cum.length - 1]
  const out: V2[] = []
  let j = 0
  for (let k = 0; k < n; k++) {
    const target = (total * k) / (n - 1)
    while (j < cum.length - 2 && cum[j + 1] < target) j++
    const u = (target - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j])
    out.push([dense[j][0] + (dense[j + 1][0] - dense[j][0]) * u, dense[j][1] + (dense[j + 1][1] - dense[j][1]) * u])
  }
  return out
}

export const DEMO_L = smooth(LEFT_WAYPOINTS, 160)
export const DEMO_R = smooth(RIGHT_WAYPOINTS, 160)
export const MEAN = DEMO_L.map(([x, y], i) => [(x + DEMO_R[i][0]) / 2, (y + DEMO_R[i][1]) / 2] as V2)

function nearest(path: V2[], [x, y]: V2): [V2, number] {
  let best = path[0]
  let d2 = Infinity
  for (const p of path) {
    const d = (p[0] - x) ** 2 + (p[1] - y) ** 2
    if (d < d2) {
      d2 = d
      best = p
    }
  }
  return [best, d2]
}

/** Density of demonstrated waypoints: a ridge along each path, 0..1 (merges without doubling). */
export function density(p: V2, width = 0.42): number {
  let keep = 1
  for (const path of [DEMO_L, DEMO_R]) keep *= 1 - Math.exp(-nearest(path, p)[1] / (2 * width * width))
  return 1 - keep
}

/**
 * Score of the demo distribution smoothed at noise level sigma: the direction a denoising step
 * moves a point. Near the middle the two pulls cancel and the field splits.
 */
export function score(p: V2, sigma: number): V2 {
  const [a, da] = nearest(DEMO_L, p)
  const [b, db] = nearest(DEMO_R, p)
  const s2 = sigma * sigma
  const la = -da / (2 * s2)
  const lb = -db / (2 * s2)
  const m = Math.max(la, lb)
  const wa = Math.exp(la - m)
  const wb = Math.exp(lb - m)
  const z = wa + wb
  return [((wa * (a[0] - p[0]) + wb * (b[0] - p[0])) / z) / s2, ((wa * (a[1] - p[1]) + wb * (b[1] - p[1])) / z) / s2]
}

/** Deterministic RNG (mulberry32) with Gaussian draws. */
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, next()))) * Math.cos(2 * Math.PI * next())
  return { next, gauss }
}

const N_ACTIONS = 16
export const NOISE_SCALE = 1.7
export const MODES: V2[][] = [smooth(LEFT_WAYPOINTS, N_ACTIONS + 1).slice(1), smooth(RIGHT_WAYPOINTS, N_ACTIONS + 1).slice(1)]

export function alphaBar(steps: number, s = 0.008): number[] {
  const f = (t: number) => Math.cos(((t / steps + s) / (1 + s)) * (Math.PI / 2)) ** 2
  const f0 = f(0)
  return Array.from({ length: steps + 1 }, (_, k) => Math.min(1, Math.max(1e-5, f(k) / f0)))
}

/**
 * The exact DDPM reverse process for a data distribution made of the two demonstrated 16-step
 * sequences (plus a small spread). Returns states for k = steps..0, in table coordinates.
 */
export function sample(seed: number, steps = 48, spread = 0.02, eta = 1): V2[][] {
  const r = rng(seed)
  const ab = alphaBar(steps)
  const modes = MODES.map((m) => m.map(([x, y]) => [x / NOISE_SCALE, y / NOISE_SCALE] as V2))
  let x: V2[] = Array.from({ length: N_ACTIONS }, () => [r.gauss(), r.gauss()] as V2)
  const states: V2[][] = [x]
  for (let k = steps; k > 0; k--) {
    const a = ab[k]
    const ap = ab[k - 1]
    const beta = 1 - a / ap
    const scale = Math.sqrt(a)
    const v = 1 - a + a * spread * spread
    const logits = modes.map((m) => -m.reduce((acc, p, i) => acc + (x[i][0] - scale * p[0]) ** 2 + (x[i][1] - scale * p[1]) ** 2, 0) / (2 * v))
    const mx = Math.max(...logits)
    const w = logits.map((l) => Math.exp(l - mx))
    const z = w[0] + w[1]
    const gain = (a * spread * spread) / v
    const x0 = x.map((xi, i) => {
      const est = modes.map((m) => [m[i][0] + gain * (xi[0] / Math.max(scale, 1e-6) - m[i][0]), m[i][1] + gain * (xi[1] / Math.max(scale, 1e-6) - m[i][1])])
      return [(w[0] * est[0][0] + w[1] * est[1][0]) / z, (w[0] * est[0][1] + w[1] * est[1][1]) / z] as V2
    })
    const c0 = (Math.sqrt(ap) * beta) / (1 - a)
    const c1 = (Math.sqrt(a / ap) * (1 - ap)) / (1 - a)
    const sd = Math.sqrt((eta * beta * (1 - ap)) / (1 - a))
    x = x.map((xi, i) => [c0 * x0[i][0] + c1 * xi[0] + (k > 1 ? sd * r.gauss() : 0), c0 * x0[i][1] + c1 * xi[1] + (k > 1 ? sd * r.gauss() : 0)] as V2)
    states.push(x)
  }
  return states.map((s) => s.map(([px, py]) => [px * NOISE_SCALE, py * NOISE_SCALE] as V2))
}

/** Which mode a final sequence landed in (0 left, 1 right). */
export function modeOf(seq: V2[]): number {
  const d = MODES.map((m) => m.reduce((acc, p, i) => acc + (seq[i][0] - p[0]) ** 2 + (seq[i][1] - p[1]) ** 2, 0))
  return d[0] <= d[1] ? 0 : 1
}

/** Table coordinates to world units on screen (the stage band, 120 px per unit). */
export const TABLE = { scale: 0.92, dx: 0, dy: 0.95 }
export const toWorld = ([x, y]: V2, z = 0): [number, number, number] => [x * TABLE.scale + TABLE.dx, y * TABLE.scale + TABLE.dy, z]
