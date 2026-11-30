/**
 * ACT geometry and the three toy rollouts, shared by every scene of this reel.
 *
 * The table is a conceptual illustration (storyboard `simplifications`): one gripper carries a peg
 * along demonstrated paths into a hole in a block. Paths are the peg tip in world units (y up,
 * table at y = 0). One episode is STEPS steps; ACT's chunk size is CHUNK (Table III).
 *
 * The rollouts are designed toys that make the paper's argument visible, not simulations of its tasks:
 *   single step  one decision per step; each adds a small error, and errors grow once the path is
 *                off the demonstrations (compounding error, §II)
 *   chunked      one decision per CHUNK steps; each decision adds one error, so four errors in all
 *                instead of 400 (a k-fold shorter effective horizon, §I); kinks where chunks hand over
 *   ensemble     a chunk predicted at every step; the executed step is the weighted average of every
 *                chunk's prediction for it, oldest weighted most (Algorithm 2)
 */

export type V3 = [number, number, number]

export const STEPS = 400
export const CHUNK = 100

export const BLOCK = { x0: 0.7, x1: 2.9, z0: -0.62, z1: 0.62, top: 0.8 }
export const HOLE = { x: 1.8, z: 0, r: 0.2, bottom: 0.25 }
export const PEG = { r: 0.075, len: 0.68 }
/** Largest tip offset that still drops into the hole. */
export const CLEAR = HOLE.r - PEG.r

const WAYPOINTS: V3[] = [
  [-2.2, 1.25, 0.3],
  [-1.98, 2.45, 0.25],
  [-1.15, 3.55, 0.15],
  [0.2, 3.98, 0.06],
  [1.3, 3.45, 0.01],
  [1.76, 2.35, 0],
  [1.8, 1.3, 0],
  [1.8, 0.42, 0],
]

// ----- small maths ---------------------------------------------------------------------------------
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const smoothstep = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return u * u * (3 - 2 * u)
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

/** Catmull-Rom through points, densely sampled. */
function dense(points: V3[], per = 40): V3[] {
  const P = [points[0], ...points, points[points.length - 1]]
  const out: V3[] = []
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]]
    for (let s = 0; s < per; s++) {
      const t = s / per
      const t2 = t * t
      const t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1]), f(p0[2], p1[2], p2[2], p3[2])])
    }
  }
  out.push(points[points.length - 1])
  return out
}

/** Resample a dense curve at the given arc-length fractions. */
function atFractions(curve: V3[], fr: number[]): V3[] {
  const cum = [0]
  for (let i = 1; i < curve.length; i++) cum.push(cum[i - 1] + Math.hypot(...sub(curve[i], curve[i - 1])))
  const total = cum[cum.length - 1]
  let j = 0
  return fr.map((f) => {
    const target = total * f
    while (j < cum.length - 2 && cum[j + 1] < target) j++
    while (j > 0 && cum[j] > target) j--
    const u = (target - cum[j]) / Math.max(1e-9, cum[j + 1] - cum[j])
    return lerp3(curve[j], curve[j + 1], Math.min(1, Math.max(0, u)))
  })
}

// ----- the demonstrated path and its frame -----------------------------------------------------------
/** Arc-length fraction at step i: mostly steady, easing in and out like a real reach. */
export const S = Array.from({ length: STEPS + 1 }, (_, i) => {
  const x = i / STEPS
  return 0.6 * x + 0.4 * (0.5 - 0.5 * Math.cos(Math.PI * x))
})
/** BASE[i] = where the demonstrations put the peg tip at step i. */
export const BASE: V3[] = atFractions(dense(WAYPOINTS), S)
export const START = BASE[0]
export const SEAT = BASE[STEPS]

const TAN: V3[] = BASE.map((_, i) => norm(sub(BASE[Math.min(STEPS, i + 1)], BASE[Math.max(0, i - 1)])))
/** Two unit normals per step: in the drawing plane (side) and in depth. */
export const SIDE: V3[] = TAN.map((t) => norm(cross([0, 0, 1], t)))
export const DEPTH: V3[] = TAN.map((t, i) => norm(cross(t, SIDE[i])))

export const at = (i: number, dn: number, dz: number): V3 => add(BASE[i], add(scale(SIDE[i], dn), scale(DEPTH[i], dz)))

/** Half-width of the demonstrated corridor at step i: wide mid-reach, closing on the start and the hole. */
export function width(i: number): number {
  const s = i / STEPS
  return 0.03 + 0.24 * Math.sin(Math.PI * s) ** 0.8 * (1 - s) ** 0.35
}

/** Smooth noise in -1..1, n samples, correlation length `len` samples. */
function smoothNoise(r: ReturnType<typeof rng>, n: number, len: number): number[] {
  const raw = Array.from({ length: n + 4 * len }, () => r.gauss())
  const k = Array.from({ length: 4 * len + 1 }, (_, i) => Math.exp(-0.5 * ((i - 2 * len) / len) ** 2))
  const ks = k.reduce((a, b) => a + b, 0)
  const out = Array.from({ length: n }, (_, i) => k.reduce((acc, w, j) => acc + w * raw[i + j], 0) / ks)
  const m = Math.max(1e-9, ...out.map(Math.abs))
  return out.map((v) => v / m)
}

/** Demonstrations: the same reach with natural variation, all ending in the hole. */
export function demos(n = 72, seed = 4): V3[][] {
  const r = rng(seed)
  const out: V3[][] = []
  for (let j = 0; j < n; j++) {
    const a = Math.max(-2, Math.min(2, r.gauss())) * 0.5
    const b = Math.max(-2, Math.min(2, r.gauss())) * 0.5
    const wa = smoothNoise(r, STEPS + 1, 60)
    const wb = smoothNoise(r, STEPS + 1, 60)
    out.push(BASE.map((_, i) => at(i, width(i) * (a + 0.32 * wa[i]), width(i) * (b + 0.32 * wb[i]))))
  }
  return out
}

// ----- contact with the block and the table ------------------------------------------------------------
function solid([x, y, z]: V3): boolean {
  if (y < 0) return true
  const inBlock = x > BLOCK.x0 && x < BLOCK.x1 && z > BLOCK.z0 && z < BLOCK.z1 && y < BLOCK.top
  if (!inBlock) return false
  const inHole = Math.abs(x - HOLE.x) < CLEAR && Math.abs(z - HOLE.z) < CLEAR && y > HOLE.bottom
  return !inHole
}

export type Rollout = { path: V3[]; contact: number | null }

/** Stops a path at its first contact: the peg rests where it touched. */
function collide(path: V3[]): Rollout {
  for (let i = 1; i < path.length; i++) {
    if (solid(path[i])) {
      const p = path[i - 1]
      const rest: V3 = p[1] > BLOCK.top - 0.02 && p[0] > BLOCK.x0 && p[0] < BLOCK.x1 && Math.abs(p[2]) < BLOCK.z1 ? [p[0], BLOCK.top, p[2]] : [p[0], Math.max(0, p[1]), p[2]]
      return { path: path.map((q, k) => (k < i ? q : rest)), contact: i }
    }
  }
  return { path, contact: null }
}

// ----- single-step rollout ----------------------------------------------------------------------------------
export const SINGLE = { sigma: 0.0008, bias: 1, wander: 0.55, rho: 0.985, grow: 0.011, boost: 1, sat: 0.35 }

/**
 * One decision per step. Each adds a small error (a slight systematic bias plus slow wander);
 * off the demonstrations the policy errs more and the deviation feeds on itself (compounding error).
 */
export function singleStep(seed: number): Rollout & { dev: [number, number][] } {
  const r = rng(seed)
  const b: [number, number] = [SINGLE.bias * r.gauss(), SINGLE.bias * r.gauss()]
  let d: [number, number] = [0, 0]
  let n: [number, number] = [0, 0]
  const dev: [number, number][] = [[0, 0]]
  const k = Math.sqrt(1 - SINGLE.rho * SINGLE.rho)
  for (let i = 0; i < STEPS; i++) {
    const off = smoothstep(0.85, 1.7, Math.hypot(d[0], d[1]) / Math.max(0.12, width(i)))
    n = [SINGLE.rho * n[0] + k * r.gauss(), SINGLE.rho * n[1] + k * r.gauss()]
    const s = SINGLE.sigma * (1 + SINGLE.boost * off)
    const g = (SINGLE.grow * off) / Math.max(1, Math.hypot(d[0], d[1]) / SINGLE.sat) // growth turns linear far off
    d = [d[0] + s * (b[0] + SINGLE.wander * n[0]) + g * d[0], d[1] + s * (b[1] + SINGLE.wander * n[1]) + g * d[1]]
    dev.push([d[0], d[1]])
  }
  // The episode ends where the demonstrations end; the deviation never fades by itself.
  return { ...collide(dev.map(([dn, dz], i) => at(i, dn, dz))), dev }
}

/** First step at which a single-step rollout's deviation leaves the corridor. */
export function exitStep(dev: [number, number][]): number {
  for (let i = 0; i < dev.length; i++) if (Math.hypot(dev[i][0], dev[i][1]) > Math.max(0.12, width(i)) * 1.15) return i
  return dev.length - 1
}

// ----- chunked rollout -----------------------------------------------------------------------------------------
export const CHUNKED = { sigma: 0.13, shape: 1 }

/** One decision every CHUNK steps; each chunk carries one error, growing along the chunk. */
export function chunked(seed: number): Rollout & { errors: [number, number][] } {
  const r = rng(seed)
  const errors: [number, number][] = []
  const dev: [number, number][] = []
  let base: [number, number] = [0, 0]
  for (let j = 0; j < STEPS / CHUNK; j++) {
    const e: [number, number] = [CHUNKED.sigma * r.gauss(), CHUNKED.sigma * r.gauss()]
    errors.push(e)
    for (let m = j === 0 ? 0 : 1; m <= CHUNK; m++) {
      const u = (m / CHUNK) ** CHUNKED.shape
      dev.push([base[0] + e[0] * u, base[1] + e[1] * u])
    }
    base = [base[0] + e[0], base[1] + e[1]]
  }
  return { ...collide(dev.map(([dn, dz], i) => at(i, dn, dz))), errors }
}

// ----- temporal ensemble ------------------------------------------------------------------------------------------
export const ENSEMBLE = { m: 0.012 }

export type Ensemble = {
  path: V3[]
  dev: [number, number][]
  /** chunk predicted at step i: its deviations for steps i..min(STEPS, i + CHUNK) */
  chunks: { i: number; dev: [number, number][] }[]
}

/**
 * A chunk is predicted at every step from the executed state; the executed step is the weighted
 * average of every chunk's prediction for it, with w = exp(-m * age rank), rank 0 the oldest.
 */
export function ensemble(seed: number): Ensemble {
  const r = rng(seed)
  const dev: [number, number][] = [[0, 0]]
  const chunks: Ensemble['chunks'] = []
  const errs: [number, number][] = []
  const pred = (i: number, k: number): [number, number] => {
    const u = ((k - i) / CHUNK) ** CHUNKED.shape
    return [dev[i][0] + errs[i][0] * u, dev[i][1] + errs[i][1] * u]
  }
  for (let t = 0; t < STEPS; t++) {
    errs.push([CHUNKED.sigma * r.gauss(), CHUNKED.sigma * r.gauss()])
    // the chunk predicted at t is now known; execute step t + 1
    let sw = 0
    let a: [number, number] = [0, 0]
    const oldest = Math.max(0, t + 1 - CHUNK)
    for (let i = oldest; i <= t; i++) {
      const w = Math.exp(-ENSEMBLE.m * (i - oldest))
      const p = pred(i, t + 1)
      a = [a[0] + w * p[0], a[1] + w * p[1]]
      sw += w
    }
    dev.push([a[0] / sw, a[1] / sw])
  }
  for (let i = 0; i <= STEPS; i++) {
    if (i === STEPS) errs.push([0, 0])
    const end = Math.min(STEPS, i + CHUNK)
    const d: [number, number][] = []
    for (let k = i; k <= end; k++) d.push(pred(i, k))
    chunks.push({ i, dev: d })
  }
  return { path: dev.map(([dn, dz], i) => at(i, dn, dz)), dev, chunks }
}

/** World points of a chunk predicted at step i. */
export const chunkPoints = (c: { i: number; dev: [number, number][] }): V3[] => c.dev.map(([dn, dz], m) => at(c.i + m, dn, dz))

// ----- seeds chosen once, deterministically ------------------------------------------------------------------------
/** The single-step rollout the reel follows: leaves the corridor late and lands on the block, beside the hole. */
export function pickSingle(): number {
  for (let s = 1; s < 4000; s++) {
    const r = singleStep(s)
    if (r.contact === null) continue
    const p = r.path[STEPS]
    const ex = exitStep(r.dev)
    const off = Math.abs(p[0] - HOLE.x)
    const onTop = Math.abs(p[1] - BLOCK.top) < 1e-6 && off > 0.55 && off < 0.85 && p[0] > BLOCK.x0 + 0.2 && p[0] < BLOCK.x1 - 0.2 && Math.abs(p[2]) < 0.3
    if (onTop && ex > 220 && ex < 300 && r.contact > 360) return s
  }
  throw new Error('no single-step seed fits')
}

/** The chunked rollout the reel follows: visible kinks, still lands in the hole. */
export function pickChunked(): number {
  for (let s = 1; s < 4000; s++) {
    const r = chunked(s)
    if (r.contact !== null) continue
    const total = r.errors.reduce((a, e) => [a[0] + e[0], a[1] + e[1]], [0, 0])
    const kinks = r.errors.slice(0, 3).every((e) => Math.abs(e[0]) > 0.06)
    if (kinks && Math.hypot(total[0], total[1]) < 0.4 * CLEAR) return s
  }
  throw new Error('no chunked seed fits')
}
