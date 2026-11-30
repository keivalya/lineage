/**
 * Octo geometry: the token sequence, Octo's block-wise attention mask, and the drawn arcs.
 *
 * Everything here illustrates the architecture (storyboard `simplifications`): token counts are
 * reduced, but which pairs are joined follows the paper's rules exactly (§III-A):
 *   - observation tokens attend to task tokens and to observation tokens of the same or earlier
 *     time steps (c11);
 *   - readout tokens attend to task and observation tokens before them, and nothing attends to a
 *     readout (c7);
 *   - tokens of an input the example lacks are masked out: no pair touches them (c3).
 * Task tokens' attention among themselves is not described, so it is not drawn.
 * Deterministic: the same numbers on every render.
 */

export type V2 = [number, number]
export type P3 = [number, number, number]
export type Kind = 'task' | 'cam' | 'wrist' | 'force' | 'readout'
export type Tok = { i: number; kind: Kind; step: number; slot: number }

export const STEPS = 2 // Octo trains with 2 frames of observation history (§III-D)
export const COUNT: Record<Kind, number> = { task: 4, cam: 5, wrist: 3, force: 2, readout: 1 }
const STEP_ORDER: Kind[] = ['cam', 'wrist', 'force', 'readout']

/** The full sequence, force tokens included; whether they are present is decided per frame. */
export function sequence(): Tok[] {
  const out: Tok[] = []
  const push = (kind: Kind, step: number) => {
    for (let s = 0; s < COUNT[kind]; s++) out.push({ i: out.length, kind, step, slot: s })
  }
  push('task', -1)
  for (let t = 0; t < STEPS; t++) for (const k of STEP_ORDER) push(k, t)
  return out
}

export const SEQ = sequence()
export const isObs = (k: Kind) => k === 'cam' || k === 'wrist' || k === 'force'

/** Does query q attend to key k under Octo's block-wise mask, given the kinds present? */
export function attends(q: Tok, k: Tok, present: (t: Tok) => boolean): boolean {
  if (q.i === k.i || !present(q) || !present(k)) return false
  if (k.kind === 'readout') return false // nothing reads a readout
  if (q.kind === 'task') return false // not described in the paper; not drawn
  if (k.kind === 'task') return true // observations and readouts read the task
  if (isObs(q.kind) && isObs(k.kind)) return k.step <= q.step
  if (q.kind === 'readout' && isObs(k.kind)) return k.step <= q.step
  return false
}

/** Unordered pairs (a earlier in the sequence than b) joined by attention in either direction. */
export type Pair = { a: number; b: number }
export function pairs(present: (t: Tok) => boolean): Pair[] {
  const out: Pair[] = []
  for (let b = 0; b < SEQ.length; b++) for (let a = 0; a < b; a++) if (attends(SEQ[b], SEQ[a], present) || attends(SEQ[a], SEQ[b], present)) out.push({ a, b })
  return out
}

/** Every pair that could ever be drawn (all inputs present); per-frame weights switch them. */
export const ALL_PAIRS = pairs(() => true)

/**
 * x positions of the tokens for a given amount of force-sensor insertion (0 none, 1 inserted).
 * Spacing tightens as the row grows so it always fits the frame.
 */
export function layout(open: number): number[] {
  const s = 0.27 - 0.045 * open
  const g = 0.25 - 0.06 * open
  const xs: number[] = []
  let x = 0
  let prev: Tok | null = null
  for (const t of SEQ) {
    if (prev) {
      const sameBlock = prev.kind === t.kind && prev.step === t.step
      // A force token's own gap scales with `open`, so with open = 0 the row closes up exactly.
      x += (sameBlock ? s : s + g) * (t.kind === 'force' ? open : 1)
    }
    xs.push(x)
    prev = t
  }
  const mid = (xs[0] + xs[xs.length - 1]) / 2
  return xs.map((v) => v - mid)
}

/** A half-ellipse arc above the row from xa to xb, n points. */
export function arc(xa: number, xb: number, y0: number, h: number, n = 28): V2[] {
  const mid = (xa + xb) / 2
  const r = (xb - xa) / 2
  return Array.from({ length: n + 1 }, (_, k) => {
    const th = Math.PI - (Math.PI * k) / n
    return [mid + r * Math.cos(th), y0 + h * Math.sin(th)] as V2
  })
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

/**
 * An action chunk: `dims` smooth traces over 4 steps (Octo-Base predicts 7-dimensional actions
 * 4 steps ahead, c15). Values are illustrative.
 */
export function chunk(dims: number, seed: number): number[][] {
  const r = rng(seed)
  return Array.from({ length: dims }, () => {
    const a = r.gauss() * 0.5
    const b = r.gauss() * 0.35
    return Array.from({ length: 4 }, (_, k) => Math.tanh(a + b * k + 0.15 * r.gauss()))
  })
}

/** Catmull-Rom through points, n samples per segment. */
export function spline(points: V2[], n = 10): V2[] {
  const out: V2[] = []
  const P = [points[0], ...points, points[points.length - 1]]
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]]
    for (let s = 0; s < n; s++) {
      const t = s / n
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  out.push(points[points.length - 1])
  return out
}
