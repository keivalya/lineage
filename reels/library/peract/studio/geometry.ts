/**
 * PerAct reel geometry: the voxel grid, a drawn three-drawer cabinet inside it, the score field,
 * the camera and the one reported result the reel shows.
 *
 * Grid (c2): 100 voxels per side over one cubic metre. The scene is modelled in voxel coordinates
 * (0..100, x right, y up, z toward the viewer) and drawn at half resolution (50 cells per side).
 * The patch lattice is the paper's real count: 5³-voxel patches, 20³ = 8000 of them (c4).
 * The cabinet, the gripper and the score field are drawn to explain; none of it is data.
 */
import * as THREE from 'three'

export type V3 = [number, number, number]

// ----- the grid ------------------------------------------------------------------------------------
export const N = 100 // voxels per side (the paper's 100³ grid)
export const SIDE = 5 // world units per side (one metre)
export const RES = 2 // voxels per drawn cell, so 50 drawn cells per side
export const CELL = (SIDE * RES) / N // world size of one drawn cell (0.1)
export const PATCH = 5 // voxels per patch side: (100/5)³ = 8000 patches
export const PATCHES = N / PATCH // 20 per side
export const vw = (i: number) => (i / N - 0.5) * SIDE
/** Voxel coordinates (0..100) to world. */
export const W = (x: number, y: number, z: number): V3 => [vw(x), vw(y), vw(z)]
/** A drawn cell's centre (cell indices 0..49) in voxel coordinates. */
export const cellVox = (c: number) => c * RES + RES / 2

// ----- deterministic randomness ------------------------------------------------------------------------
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
const frac = (x: number) => x - Math.floor(x)
export const hash3 = (a: number, b: number, c: number) => frac(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453)

// ----- the drawn scene: a table and a three-drawer cabinet --------------------------------------------
export const TABLE_CY = 5 // cell row of the tabletop (voxels 10..12)
/** Cabinet shell in cells: x 15..34, y 6..35, z 15..28 (voxels 30..70, 12..72, 30..58). */
export const CAB = { x0: 15, x1: 34, y0: 6, y1: 35, z0: 15, z1: 28 }
/** Seams between the drawer fronts (cell rows on the front face). */
export const SEAMS = [15, 25]
/** Drawer fronts (cell rows), bottom to top: index 0 bottom, 1 middle, 2 top. */
export const DRAWERS = [
  { y0: 7, y1: 14 },
  { y0: 16, y1: 24 },
  { y0: 26, y1: 34 },
]
/** Handles: cells x 21..28, one row, two cells proud of the front (z 29..30). */
export const HANDLE = { x0: 21, x1: 28, rows: [10, 20, 30], z0: 29, z1: 30 }
export const MIDDLE = 1
/** Handle centres in voxel coordinates. */
export const HANDLES: V3[] = HANDLE.rows.map((r) => [50, cellVox(r), (cellVox(HANDLE.z0) + cellVox(HANDLE.z1)) / 2])
/** How far the middle drawer opens, in voxels (22 cm). */
export const PULL = 22
/** The two detections the reel draws: at the middle handle, then in empty space in front of it (c21). */
export const DETECT1: V3 = [51, cellVox(HANDLE.rows[MIDDLE]), cellVox(HANDLE.z1)]
export const DETECT2: V3 = [DETECT1[0], DETECT1[1], DETECT1[2] + PULL]
/** The gripper's waiting pose (finger centre): front left, in free space beside the cabinet. */
export const GRIP_HOME: V3 = [12, 64, 78]

export type Kind = 'table' | 'shell' | 'seam' | 'front' | 'handle' | 'box'
export type Cell = { c: V3; kind: Kind; drawer: number; handle: number; table: number }

function buildCells(): Cell[] {
  const out: Cell[] = []
  // tabletop: a slab of cells, kept to the region the cameras would see well
  for (let x = 1; x < 49; x++)
    for (let z = 4; z < 49; z++) {
      const d = Math.hypot(x - 24.5, (z - 26) * 1.15)
      if (d > 27) continue
      out.push({ c: [x, TABLE_CY, z], kind: 'table', drawer: -1, handle: -1, table: Math.max(0, 1 - d / 27) })
    }
  // cabinet shell (surface cells only: an RGB-D reconstruction sees surfaces)
  for (let x = CAB.x0; x <= CAB.x1; x++)
    for (let y = CAB.y0; y <= CAB.y1; y++)
      for (let z = CAB.z0; z <= CAB.z1; z++) {
        const onX = x === CAB.x0 || x === CAB.x1
        const onY = y === CAB.y1 // no bottom face: it sits on the table
        const onZ = z === CAB.z0 || z === CAB.z1
        if (!(onX || onY || onZ)) continue
        const front = z === CAB.z1 && !onX && y < CAB.y1
        let kind: Kind = 'shell'
        let drawer = -1
        if (front) {
          if (SEAMS.includes(y) || y === CAB.y0) kind = 'seam'
          else {
            kind = 'front'
            drawer = DRAWERS.findIndex((d) => y >= d.y0 && y <= d.y1)
          }
        }
        out.push({ c: [x, y, z], kind, drawer, handle: -1, table: 0 })
      }
  // handles
  HANDLE.rows.forEach((row, h) => {
    for (let x = HANDLE.x0; x <= HANDLE.x1; x++) for (let z = HANDLE.z0; z <= HANDLE.z1; z++) out.push({ c: [x, row, z], kind: 'handle', drawer: h, handle: h, table: 0 })
  })
  // the middle drawer's box: hidden inside until it slides out
  const d = DRAWERS[MIDDLE]
  for (let z = CAB.z1 - 11; z < CAB.z1; z++) {
    for (let y = d.y0; y <= d.y1 - 2; y++) {
      out.push({ c: [CAB.x0 + 1, y, z], kind: 'box', drawer: MIDDLE, handle: -1, table: 0 })
      out.push({ c: [CAB.x1 - 1, y, z], kind: 'box', drawer: MIDDLE, handle: -1, table: 0 })
    }
    for (let x = CAB.x0 + 2; x <= CAB.x1 - 2; x++) out.push({ c: [x, d.y0, z], kind: 'box', drawer: MIDDLE, handle: -1, table: 0 })
  }
  return out
}
export const CELLS = buildCells()

/** The cells inside a local window around a handle (for the problem beat's crops). */
export const WINDOW_HALF = 6 // cells: a window 12 cells (24 voxels) across
export const inWindow = (cell: Cell, h: number) => {
  const [hx, hy] = HANDLES[h]
  const [x, y, z] = cell.c
  return Math.abs(cellVox(x) - hx) <= WINDOW_HALF * RES && Math.abs(cellVox(y) - hy) <= WINDOW_HALF * RES * 0.75 && z >= CAB.z1 - 1 && (cell.kind === 'front' || cell.kind === 'seam' || cell.kind === 'handle' || cell.kind === 'shell')
}

// ----- the score field (drawn, not a network output) ----------------------------------------------------
/** Candidate cells for the score cloud: in front of and around the cabinet's front face. */
export type ScoreCell = { c: V3; v: V3 }
function buildScoreCells(): ScoreCell[] {
  const out: ScoreCell[] = []
  for (let x = 12; x <= 37; x++) for (let y = 6; y <= 37; y++) for (let z = 26; z <= 46; z++) out.push({ c: [x, y, z], v: [cellVox(x), cellVox(y), cellVox(z)] })
  return out
}
export const SCORE_CELLS = buildScoreCells()
const gauss = (v: V3, m: V3, sx: number, sy: number, sz: number) => Math.exp(-(((v[0] - m[0]) / sx) ** 2 + ((v[1] - m[1]) / sy) ** 2 + ((v[2] - m[2]) / sz) ** 2) / 2)
/** Score shapes: 'local' gives the three handles equal weight; 'whole' prefers the middle; 'pull' peaks in empty space. */
export function scoreOf(v: V3, shape: 'local' | 'whole' | 'pull'): number {
  if (shape === 'pull') return gauss(v, DETECT2, 4.5, 3.6, 4.2) + 0.18 * gauss(v, [DETECT2[0], DETECT2[1], DETECT2[2] - 10], 6, 5, 9)
  const w = shape === 'local' ? [0.62, 0.62, 0.62] : [0.42, 1, 0.42]
  let s = 0
  HANDLES.forEach((h, i) => {
    s += w[i] * (gauss(v, [h[0], h[1], h[2] + 1.5], 6.5, 3.4, 4) + 0.25 * gauss(v, [h[0], h[1], h[2] + 6], 11, 6, 8))
  })
  return s
}
/** Precomputed score per candidate cell for each shape. */
export const SCORES = {
  local: SCORE_CELLS.map((s) => scoreOf(s.v, 'local')),
  whole: SCORE_CELLS.map((s) => scoreOf(s.v, 'whole')),
  pull: SCORE_CELLS.map((s) => scoreOf(s.v, 'pull')),
}
/** A faint score for every patch (the whole grid is scored, c12): falls off away from the cabinet front. */
export function patchScore(v: V3, shape: 'local' | 'whole' | 'pull'): number {
  const base = 0.2 * Math.exp(-(((v[0] - 50) / 38) ** 2 + ((v[1] - 40) / 40) ** 2 + ((v[2] - 66) / 34) ** 2) / 2)
  return base + 0.9 * scoreOf(v, shape)
}

// ----- the camera ------------------------------------------------------------------------------------------
export type Pose = { pos: V3; target: V3; fov: number }
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u) })

/** Orbit a pose about the vertical axis through its target (radians). */
export function orbit(p: Pose, angle: number): Pose {
  const dx = p.pos[0] - p.target[0]
  const dz = p.pos[2] - p.target[2]
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return { ...p, pos: [p.target[0] + dx * c + dz * s, p.pos[1], p.target[2] - dx * s + dz * c] }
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

// ----- latents and words (core) ----------------------------------------------------------------------------
/** 256 drawn latents standing in for 2048 (c5): a loose ring above the grid. */
export const LATENT_C: V3 = [0, 4.35, 0]
export const LATENTS: V3[] = (() => {
  const r = rng(2048)
  return Array.from({ length: 256 }, (_, i) => {
    const a = (i / 256) * Math.PI * 2 + 0.04 * (r.next() - 0.5)
    const rad = 2.15 + 0.32 * (r.next() - 0.5) + 0.1 * Math.sin(5 * a)
    return [LATENT_C[0] + rad * Math.cos(a), LATENT_C[1] + 0.22 * (r.next() - 0.5) + 0.08 * Math.sin(3 * a), LATENT_C[2] + rad * Math.sin(a)] as V3
  })
})()
export const WORDS = ['open', 'the', 'middle', 'drawer']

// ----- the reported result (§4.3, Fig. 4; claims c9, c10, c11) ----------------------------------------------
export const FIG4 = { perActAbove: 0.7, localAbout: 0.33, variants: 7, demos: 100 } as const
