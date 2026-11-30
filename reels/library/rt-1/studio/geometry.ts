/**
 * RT-1 reel geometry: the task lattice, its illustrative tower heights, the camera and the one
 * reported table the reel shows.
 *
 * The lattice and heights are drawn, not data. The paper publishes no per-task demonstration
 * counts; tower_heights.json fits 52 heights so the drawing reproduces the fractions §6.5 reports
 * (a 200-demo cap keeps 51% of the data; the quarter of tasks with the least data holds 3%). The
 * demos and tasks meters are measured from this drawing, so they show exactly those fractions.
 */
import * as THREE from 'three'

export type V3 = [number, number, number]

// ----- deterministic randomness --------------------------------------------------------------------
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  return { next }
}

// ----- the lattice (tower_heights.json) ------------------------------------------------------------
/** Rows are skills (back to front), columns are objects. T tall, m middle, s stub (rarest quarter), u unseen. */
export const CELL_MAP = ['TmTmsTmT', 'muTmsmuT', 'smsTmmTm', 'mTmsmuTs', 'TmmmTsmm', 'mmumsmms', 'ssmsmmsm']
/** Demos per task in units of the 200-demo cap, ascending (tower_heights.json, invented and fitted). */
export const HEIGHTS = [
  0.087, 0.092, 0.095, 0.099, 0.103, 0.106, 0.111, 0.112, 0.116, 0.121, 0.122, 0.127, 0.131, 0.136, 0.142, 0.149, 0.154, 0.181, 0.233, 0.295, 0.326, 0.349, 0.353, 0.364, 0.388, 0.413,
  0.424, 0.449, 0.45, 0.454, 0.456, 0.459, 0.471, 0.48, 0.493, 0.519, 0.551, 0.63, 0.665, 0.772, 2.437, 2.735, 2.773, 2.934, 2.953, 3.005, 3.048, 3.054, 3.069, 3.073, 3.077, 3.077,
]
export const COLS = 8
export const ROWS = 7
export const PITCH = 0.75
/** World height of one cap (200 demos). */
export const HS = 1.4
export const CAP_Y = HS

export type Cell = { id: number; col: number; row: number; kind: 'T' | 'm' | 's' | 'u'; x: number; z: number; h: number }

export const cellX = (col: number) => (col - (COLS - 1) / 2) * PITCH
export const cellZ = (row: number) => (row - (ROWS - 1) / 2) * PITCH

function buildCells(): Cell[] {
  const cells: Cell[] = []
  for (let col = 0; col < COLS; col++) for (let row = 0; row < ROWS; row++) cells.push({ id: cells.length, col, row, kind: CELL_MAP[row][col] as Cell['kind'], x: cellX(col), z: cellZ(row), h: 0 })
  const classes: Record<'s' | 'm' | 'T', number[]> = { s: HEIGHTS.slice(0, 13), m: HEIGHTS.slice(13, 40), T: HEIGHTS.slice(40) }
  const r = rng(5)
  for (const k of ['s', 'm', 'T'] as const) {
    const hs = [...classes[k]]
    for (let i = hs.length - 1; i > 0; i--) {
      const j = Math.floor(r.next() * (i + 1))
      ;[hs[i], hs[j]] = [hs[j], hs[i]]
    }
    const target = cells.filter((c) => c.kind === k)
    if (target.length !== hs.length) throw new Error(`cell map has ${target.length} '${k}' cells for ${hs.length} heights`)
    target.forEach((c, i) => (c.h = hs[i]))
  }
  return cells
}

export const CELLS = buildCells()
export const TASKS = CELLS.filter((c) => c.kind !== 'u')
export const UNSEEN = CELLS.filter((c) => c.kind === 'u')
export const TOTAL = TASKS.reduce((a, c) => a + c.h, 0)
/** Share of all demos a 200-demo cap keeps, measured from the drawing (the paper: 51%). */
export const CAP_KEEPS = TASKS.reduce((a, c) => a + Math.min(c.h, 1), 0) / TOTAL
/** Share of all demos held by the 13 rarest tasks (the paper: 3%, since the narrow set keeps 97%). */
export const STUB_SHARE = TASKS.filter((c) => c.kind === 's').reduce((a, c) => a + c.h, 0) / TOTAL
if (Math.round(CAP_KEEPS * 100) !== 51 || Math.round((1 - STUB_SHARE) * 100) !== 97 || TASKS.length !== 52) {
  throw new Error(`lattice no longer reproduces §6.5: cap keeps ${CAP_KEEPS}, stubs hold ${STUB_SHARE}`)
}

/** The featured held-out instruction, "place pepsi can upright" (Table 8): column 2, second row from the front. */
export const FEATURED = CELLS.find((c) => c.col === 2 && c.row === 5)!
/** Tasks that share a skill (row) or an object (column) with an unseen cell. */
export const rowMates = (u: Cell) => TASKS.filter((c) => c.row === u.row)
export const colMates = (u: Cell) => TASKS.filter((c) => c.col === u.col)

// ----- the reported result (Table 7, p. 14; claims c2, c3, c5, c8, c13) ---------------------------
/** The three rows the reel shows: generalization ('All' column), seen tasks and each generalization test. */
export const TABLE7 = [
  { demos: 1.0, tasks: 1.0, gen: 0.73, seen: 0.97, unseen: 0.76, distractors: 0.83, backgrounds: 0.59 },
  { demos: 0.51, tasks: 1.0, gen: 0.5, seen: 0.71, unseen: 0.52, distractors: 0.39, backgrounds: 0.59 },
  { demos: 0.97, tasks: 0.75, gen: 0.54, seen: 0.86, unseen: 0.67, distractors: 0.42, backgrounds: 0.53 },
] as const
/** Per-test rows under the chart, in the order shown. */
export const TESTS = [
  { key: 'seen', name: 'Trained tasks' },
  { key: 'unseen', name: 'Unseen tasks' },
  { key: 'distractors', name: 'Distractors' },
  { key: 'backgrounds', name: 'Backgrounds' },
] as const
/**
 * How much the gold light at the unseen cell dims when the rarest quarter goes: the narrow set's
 * unseen-task success relative to the full set's (67 / 76, Table 7). An illustration keyed to the
 * nearest reported number, not a per-instruction result.
 */
export const THIN = 1 - TABLE7[2].unseen / TABLE7[0].unseen

// ----- camera -----------------------------------------------------------------------------------------
export type Pose = { pos: V3; target: V3; fov: number }
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u) })

/** Orbit a pose about the vertical axis through its target (radians). */
export function orbit(p: Pose, angle: number, lift = 0): Pose {
  const dx = p.pos[0] - p.target[0]
  const dz = p.pos[2] - p.target[2]
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return { ...p, pos: [p.target[0] + dx * c + dz * s, p.pos[1] + lift, p.target[2] - dx * s + dz * c] }
}

const scratch = new THREE.PerspectiveCamera()
/** World point to frame pixels for a pose (1080 x 1920). */
export function projector(p: Pose, w = 1080, h = 1920) {
  scratch.fov = p.fov
  scratch.aspect = w / h
  scratch.near = 0.1
  scratch.far = 400
  scratch.position.set(...p.pos)
  scratch.lookAt(...p.target)
  scratch.updateMatrixWorld()
  scratch.updateProjectionMatrix()
  const m = scratch.projectionMatrix.clone().multiply(scratch.matrixWorldInverse)
  const v = new THREE.Vector3()
  return (q: V3): [number, number] => {
    v.set(...q).applyMatrix4(m)
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]
  }
}

/** Quadratic arc from a tower crown to an unseen cell, sampled at n points. */
export function arc(a: V3, b: V3, lift: number, n = 40, side = 0): V3[] {
  const mid: V3 = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + lift, (a[2] + b[2]) / 2]
  const dx = b[0] - a[0]
  const dz = b[2] - a[2]
  const len = Math.hypot(dx, dz) || 1
  const px = -dz / len
  const pz = dx / len
  const out: V3[] = []
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1)
    const w0 = (1 - u) * (1 - u)
    const w1 = 2 * u * (1 - u)
    const w2 = u * u
    const bulge = side * Math.sin(Math.PI * u)
    out.push([w0 * a[0] + w1 * mid[0] + w2 * b[0] + px * bulge, w0 * a[1] + w1 * mid[1] + w2 * b[1], w0 * a[2] + w1 * mid[2] + w2 * b[2] + pz * bulge])
  }
  return out
}
