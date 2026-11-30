/**
 * OpenVLA reel geometry: an exploded axonometric tower of weight planes over a robot's table.
 * World units; the whole world sits in one group rotated by ROT and drawn on the shared FlatStage
 * (orthographic, 120 px per unit), so `toScreen` gives exact pixel positions for HTML labels.
 *
 * A plane is a weight matrix. Its surface height w(u, v), u and v in [-1, 1], draws an update:
 *   frozen   w = 0
 *   full     every entry moves on its own (rough, full rank)
 *   lora     w = sum_r b_r(v) a_r(u): the product of two thin matrices (rank 2 drawn; OpenVLA used 32)
 */

export type V3 = [number, number, number]
export type Kind = 'vision' | 'projector' | 'language'
export type Plane = { k: number; kind: Kind; y: number; half: number }

export const N = 18 // grid cells per side of a plane
export const RANK = 2 // drawn rank
export const HALF = 1.42 // half side of a full-size plane
export const AMP = { full: 0.11, lora: 0.24 } // surface height, world units

/** Bottom to top: two vision planes, a small projector, four language-model planes. */
export const PLANES: Plane[] = [
  { k: 0, kind: 'vision', y: 0.0, half: HALF * 0.86 },
  { k: 1, kind: 'vision', y: 0.66, half: HALF * 0.86 },
  { k: 2, kind: 'projector', y: 1.38, half: HALF * 0.62 },
  { k: 3, kind: 'language', y: 2.08, half: HALF },
  { k: 4, kind: 'language', y: 2.78, half: HALF },
  { k: 5, kind: 'language', y: 3.48, half: HALF },
  { k: 6, kind: 'language', y: 4.18, half: HALF },
]
export const TABLE_Y = -1.05
export const TOKENS_Y = 4.86

export const ROT = { pitch: 0.36, yaw: Math.PI / 4 }
/** Group placement on the stage (screen units, y up, origin at the frame centre). */
export const HOME = { x: 0.1, y: -0.95, s: 1.12 }
/** Close on plane 4 (a language-model layer) for the mechanism. */
export const ZOOM = { x: 0, y: -3.09, s: 1.7 }

// ----- deterministic randomness -------------------------------------------------------------------
export function rng(seed: number) {
  let s = seed >>> 0 || 1
  const next = () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 1_000_000) / 1_000_000
  }
  return { next, range: (a: number, b: number) => a + (b - a) * next() }
}

// ----- the low-rank profiles ------------------------------------------------------------------------
type Profile = (x: number) => number

function profile(seed: number): Profile {
  const r = rng(seed)
  const terms = Array.from({ length: 3 }, (_, m) => ({ f: 0.6 + m * 0.7 + r.range(0, 0.4), p: r.range(0, Math.PI * 2), c: r.range(0.5, 1) / (m + 1) }))
  const norm = terms.reduce((a, t) => a + t.c, 0)
  return (x: number) => terms.reduce((a, t) => a + t.c * Math.sin(Math.PI * t.f * (x + 1) + t.p), 0) / norm
}

/** b_r(v) down the rows and a_r(u) across the columns of plane k: its two thin matrices. */
export const LORA = PLANES.map((p) => ({
  b: Array.from({ length: RANK }, (_, r) => profile(100 + p.k * 17 + r)),
  a: Array.from({ length: RANK }, (_, r) => profile(500 + p.k * 23 + r)),
}))

function rawLora(k: number, u: number, v: number): number {
  const { a, b } = LORA[k]
  let w = 0
  for (let r = 0; r < RANK; r++) w += b[r](v) * a[r](u)
  return w
}
/** Largest |B A| entry of each plane, so every plane's update spans the same height range. */
const LORA_MAX = PLANES.map((p) => {
  let m = 1e-6
  for (let i = 0; i <= 48; i++) for (let j = 0; j <= 48; j++) m = Math.max(m, Math.abs(rawLora(p.k, -1 + i / 24, -1 + j / 24)))
  return m
})
/** The low-rank update of plane k at (u, v), in [-1, 1]. */
export function loraHeight(k: number, u: number, v: number): number {
  return rawLora(k, u, v) / LORA_MAX[k]
}

/** Full-rank change: an independent value at every grid node, re-drawn ten times a second. */
const ROUGH = PLANES.map((p) => {
  const r = rng(900 + p.k * 31)
  return Array.from({ length: 64 }, () => Array.from({ length: (N + 1) * (N + 1) }, () => r.range(-1, 1)))
})
export function roughHeight(k: number, i: number, j: number, t: number): number {
  const f = t * 10
  const b = Math.floor(f)
  const w = f - b
  const A = ROUGH[k][((b % 64) + 64) % 64]
  const B = ROUGH[k][(((b + 1) % 64) + 64) % 64]
  const n = i * (N + 1) + j
  return A[n] * (1 - w) + B[n] * w
}

/** A point of plane k at grid coordinates (u, v) with height w, in world units. */
export function planePoint(p: Plane, u: number, v: number, w: number): V3 {
  return [u * p.half, p.y + w, v * p.half]
}

// ----- projection to the screen (for labels and layout checks) -------------------------------------
export type View = { x: number; y: number; s: number }

export function toScreen(q: V3, view: View = HOME): [number, number] {
  const { pitch, yaw } = ROT
  // Euler XYZ in three.js: R = Rx(pitch) * Ry(yaw); applied to the point, then the group's scale and offset.
  const x1 = q[0] * Math.cos(yaw) + q[2] * Math.sin(yaw)
  const z1 = -q[0] * Math.sin(yaw) + q[2] * Math.cos(yaw)
  const y2 = q[1] * Math.cos(pitch) - z1 * Math.sin(pitch)
  const X = x1 * view.s + view.x
  const Y = y2 * view.s + view.y
  return [540 + X * 120, 960 - Y * 120]
}

// ----- the robot's table (world units, on the plane y = TABLE_Y) ----------------------------------
export const TABLE_HALF = 1.3
// Posed in the table's front half so the vision planes above never hide the arm (screen-space check).
export const ARM: V3[] = [
  [-0.9, TABLE_Y, 1.0],
  [-0.9, TABLE_Y + 0.45, 1.0],
  [-0.55, TABLE_Y + 0.65, 0.75],
  [-0.1, TABLE_Y + 0.45, 0.55],
  [0.05, TABLE_Y + 0.17, 0.45],
]
export const CARROT: V3[] = [
  [0.0, TABLE_Y + 0.03, 0.22],
  [0.36, TABLE_Y + 0.03, 0.42],
]
export const BOWL = { c: [0.62, TABLE_Y, 0.8] as V3, r: 0.28 }
export const CAMERA: V3 = [0.98, TABLE_Y + 0.5, 1.08]

export function ring(c: V3, r: number, dy = 0, n = 48): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => [c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + dy, c[2] + r * Math.sin((2 * Math.PI * i) / n)])
}
