/**
 * OpenVLA-OFT reel geometry: the action chunk as a grid of slots, the corridor of sequential passes
 * that token-by-token decoding needs, a drawn gripper with its eight-step path, the cameras, and the
 * reported numbers the evidence chart shows.
 *
 * World units, y up, z toward the viewer. The grid lies in the plane z = 0: eight columns, one per
 * step of the chunk (K = 8, c4), and seven rows, one per action number (x, y, z, roll, pitch, yaw,
 * gripper; c1). Token by token, slot k (step-major) is written by pass k, drawn at depth -k * DZ: a
 * corridor 56 passes deep (c3). Parallel decoding fills every slot in one pass, all at z = 0 (c6).
 * The plan's values are illustrative, not model outputs.
 */

export type V3 = [number, number, number]

// ----- the chunk ------------------------------------------------------------------------------------
export const COLS = 8 // steps per chunk (LIBERO setup, K = 8)
export const ROWS = 7 // numbers per action (3 position, 3 orientation, 1 gripper)
export const SLOTS = COLS * ROWS // 56
export const CELL = 0.56
export const GW = COLS * CELL
export const GH = ROWS * CELL
export const colX = (j: number) => (j - (COLS - 1) / 2) * CELL
export const rowY = (i: number) => ((ROWS - 1) / 2 - i) * CELL // row 0 on top
export const AMPV = 0.42 * CELL // a value of +-1 moves the dot this far from the row's centre line
/** Token order of autoregressive decoding: step by step, the seven numbers of each step in turn. */
export const order = (k: number) => ({ j: Math.floor(k / ROWS), i: k % ROWS })
export const DZ = 0.2 // depth of one sequential pass
export const depthOf = (k: number) => -k * DZ

// ----- deterministic randomness -----------------------------------------------------------------------
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ----- the plan (illustrative values in [-1, 1]) ------------------------------------------------------
const clampV = (v: number) => Math.max(-0.92, Math.min(0.92, v))
/** Row profiles over the eight steps: an approach, a descent and a grasp. */
const ROW_FN: ((j: number) => number)[] = [
  (j) => 0.7 - 0.16 * j + 0.05 * Math.sin(j * 1.3), // x: forward, easing off
  (j) => 0.42 * Math.sin(0.62 * j + 0.4), // y: a gentle lateral swing
  (j) => 0.78 * Math.cos(0.5 * j + 0.1) - 0.08, // z: rise, then descend
  (j) => 0.22 * Math.sin(0.9 * j + 1.6), // roll
  (j) => -0.35 + 0.28 * Math.sin(0.55 * j + 2.2), // pitch
  (j) => 0.3 * Math.sin(0.75 * j - 0.6), // yaw
  (j) => (j < 6 ? 0.82 : j === 6 ? 0.05 : -0.82), // gripper: open, then closing on the object
]
export const PLAN: number[][] = ROW_FN.map((f) => Array.from({ length: COLS }, (_, j) => clampV(f(j))))
/** The single pass's first answer before grading: the plan plus an error, drawn to show L1 at work. */
export const FIRST: number[][] = (() => {
  const r = rng(2502)
  return PLAN.map((row) => row.map((v) => clampV(v + (r() < 0.5 ? -1 : 1) * (0.34 + 0.22 * r()))))
})()

export const slotPos = (j: number, i: number, v: number, z = 0): V3 => [colX(j), rowY(i) + v * AMPV, z]

// ----- the physical world above the grid ---------------------------------------------------------------
export const TABLE_Y = rowY(0) + CELL * 0.5 + 0.42 // the line between computation (below) and world (above)
/** Gripper finger-centre path: P0 now, P1..P8 after each step; x follows the step (time) columns. */
export const PATH: V3[] = (() => {
  const out: V3[] = []
  let y = TABLE_Y + 0.95
  out.push([colX(0) - CELL * 1.05, y, 0])
  for (let j = 0; j < COLS; j++) {
    y += 0.2 * PLAN[2][j] // height follows the z row, integrated
    out.push([colX(j) + 0.06 * Math.sin(j), y, 0.18 * Math.sin(0.7 * j)])
  }
  return out
})()
/** The coral object waits under the last waypoint. */
export const OBJECT = { c: [PATH[COLS][0], TABLE_Y + 0.15, PATH[COLS][2]] as V3, h: [0.17, 0.15, 0.17] as V3 }
/** Gripper opening (0 closed .. 1 open) from the gripper row of the step being executed. */
export const openAt = (j: number) => 0.5 + 0.5 * PLAN[6][Math.max(0, Math.min(COLS - 1, j))]

// ----- cameras: orthographic, a turn (yaw) and a tilt (pitch), scale in px per unit ------------------
export type Pose = { yaw: number; pitch: number; s: number; cx: number; cy: number }
const D = Math.PI / 180
export const POSE = {
  face: { yaw: 0, pitch: 0, s: 132, cx: 540, cy: 1024 } as Pose,
  corridor: { yaw: -34 * D, pitch: 22 * D, s: 78, cx: 300, cy: 1050 } as Pose,
  corridorFar: { yaw: -39 * D, pitch: 25 * D, s: 74, cx: 290, cy: 1060 } as Pose,
  work: { yaw: -33 * D, pitch: 14 * D, s: 118, cx: 590, cy: 1036 } as Pose,
}
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({
  yaw: a.yaw + (b.yaw - a.yaw) * u,
  pitch: a.pitch + (b.pitch - a.pitch) * u,
  s: a.s + (b.s - a.s) * u,
  cx: a.cx + (b.cx - a.cx) * u,
  cy: a.cy + (b.cy - a.cy) * u,
})
export type Proj = (p: V3) => [number, number]
export function projector(pose: Pose): Proj {
  const cy = Math.cos(pose.yaw)
  const sy = Math.sin(pose.yaw)
  const cp = Math.cos(pose.pitch)
  const sp = Math.sin(pose.pitch)
  return ([x, y, z]) => {
    const x1 = x * cy + z * sy
    const z1 = -x * sy + z * cy
    const y2 = y * cp - z1 * sp
    return [pose.cx + pose.s * x1, pose.cy - pose.s * y2]
  }
}

export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
/** Catmull-Rom through points, n samples per span. */
export function spline(pts: V3[], n = 10): V3[] {
  const out: V3[] = []
  for (let s = 0; s < pts.length - 1; s++) {
    const p0 = pts[Math.max(0, s - 1)]
    const p1 = pts[s]
    const p2 = pts[s + 1]
    const p3 = pts[Math.min(pts.length - 1, s + 2)]
    for (let k = 0; k < n; k++) {
      const t = k / n
      const t2 = t * t
      const t3 = t2 * t
      out.push([0, 1, 2].map((m) => 0.5 * (2 * p1[m] + (-p0[m] + p2[m]) * t + (2 * p0[m] - 5 * p1[m] + 4 * p2[m] - p3[m]) * t2 + (-p0[m] + 3 * p1[m] - 3 * p2[m] + p3[m]) * t3)) as V3)
    }
  }
  out.push(pts[pts.length - 1])
  return out
}

// ----- the reported numbers (Tables I and II, arXiv v1, p. 6) ---------------------------------------
/** Average LIBERO success (four suites) and throughput on one A100, same inputs for every row. */
export const RESULTS = [
  { success: 0.765, hz: 4.2, latency: 0.24 }, // OpenVLA, original recipe (row reported by the OpenVLA paper)
  { success: 0.902, hz: 108.8, latency: 0.074 }, // + parallel decoding and 8-step chunks
  { success: 0.953, hz: 109.7, latency: 0.073 }, // + continuous actions with L1 (the OFT recipe)
]
