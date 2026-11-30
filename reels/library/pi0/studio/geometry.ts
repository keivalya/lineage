/**
 * π0 reel geometry: two drawn arms and a shirt, the action chunk they follow, the flow that carries
 * noise to that chunk, the two transformer stacks, the camera, and the one reported result.
 *
 * Chunk (c10, c7): H = 50 actions of 14 dimensions, one second at 50 Hz on the two-arm robot. Each
 * arm is drawn with six joints and a gripper; its 7 lanes are the joint angles from inverse
 * kinematics of a hand-made reach toward the sleeve, so the curves really drive the drawn arms.
 * Flow (c10, c11): the exact flow-matching field of a toy distribution (the chunk with a small spread)
 * on the linear path A_τ = τA + (1 − τ)ε, integrated with forward Euler in 10 steps.
 * None of this is data from the paper.
 */
import * as THREE from 'three'

export type V3 = [number, number, number]

// ----- the chunk ---------------------------------------------------------------------------------------
export const H = 50 // actions per chunk (c10)
export const DIMS = 14 // two 6-DoF arms with grippers (c7)
export const HZ = 50 // control rate of the two-arm robot (c4, c14)
export const STEPS = 10 // flow integration steps (c11)
export const EXEC = 25 // actions run before the next chunk (c14)

// ----- deterministic randomness -----------------------------------------------------------------------------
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
const frac = (x: number) => x - Math.floor(x)
export const hash = (a: number, b: number, c = 0) => frac(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453)
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (x: number) => {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]

// ----- the table, the shirt and the arms (world units, y up, z toward the viewer) ----------------------------
export const TABLE = { x0: -2.5, x1: 2.5, z0: -1.25, z1: 1.35 }
/** A flat t-shirt outline on the table, collar at the back (small z), hem toward the viewer. */
export const SHIRT_C: V3 = [0, 0, 0.25]
export function shirtOutline(): V3[] {
  const s = 0.62
  // half outline, from the collar centre round the right side to the hem centre, in shirt coords (x right, z down the shirt)
  const half: [number, number][] = [
    [0, -0.98], [0.26, -1.0], [0.52, -0.92], [1.02, -0.62], [1.32, -0.18], [1.0, 0.06], [0.72, -0.2], [0.7, 1.2], [0, 1.22],
  ]
  const right = half.map(([x, z]) => [x * s, z * s] as [number, number])
  const left = [...right].reverse().map(([x, z]) => [-x, z] as [number, number])
  const pts = [...right, ...left.slice(1)]
  return pts.map(([x, z]) => [SHIRT_C[0] + x, 0.004, SHIRT_C[2] + z] as V3)
}
/** The collar curve and the two shoulder seams, drawn fainter. */
export function shirtSeams(): V3[][] {
  const s = 0.62
  const c = (x: number, z: number): V3 => [SHIRT_C[0] + x * s, 0.004, SHIRT_C[2] + z * s]
  const collar = Array.from({ length: 13 }, (_, i) => {
    const a = Math.PI * (i / 12)
    return c(-0.26 * Math.cos(a), -1.0 + 0.2 * Math.sin(a))
  })
  return [collar, [c(0.72, -0.2), c(0.95, -0.72)], [c(-0.72, -0.2), c(-0.95, -0.72)]]
}
/** Sleeve tips, where the grippers reach. */
export const SLEEVE: V3[] = [
  [SHIRT_C[0] - 1.12 * 0.62, 0, SHIRT_C[2] - 0.08 * 0.62],
  [SHIRT_C[0] + 1.12 * 0.62, 0, SHIRT_C[2] - 0.08 * 0.62],
]

export const ARM = { L0: 0.3, L1: 0.6, L2: 0.56, L3: 0.1, F: 0.13 }
export const BASES: V3[] = [
  [-1.55, 0, -0.1],
  [1.55, 0, -0.1],
]
/** Joint angles of one arm: yaw, shoulder, elbow, wrist pitch, wrist roll, wrist rotate, gripper (0 closed .. 1 open). */
export type Joints = [number, number, number, number, number, number, number]

/** Inverse kinematics for a gripper tip at p pointing straight down (elbow up). */
export function ik(arm: number, p: V3, roll: number, rot: number, grip: number): Joints {
  const b = BASES[arm]
  const S: V3 = [b[0], b[1] + ARM.L0, b[2]]
  const Wp: V3 = [p[0], p[1] + ARM.L3 + ARM.F, p[2]]
  const yaw = Math.atan2(Wp[0] - S[0], Wp[2] - S[2])
  const r = Math.hypot(Wp[0] - S[0], Wp[2] - S[2])
  const h = Wp[1] - S[1]
  const d = Math.min(ARM.L1 + ARM.L2 - 1e-4, Math.hypot(r, h))
  const c3 = clamp((d * d - ARM.L1 ** 2 - ARM.L2 ** 2) / (2 * ARM.L1 * ARM.L2), -1, 1)
  const t3 = -Math.acos(c3)
  const t2 = Math.atan2(h, r) - Math.atan2(ARM.L2 * Math.sin(t3), ARM.L1 + ARM.L2 * Math.cos(t3))
  const t4 = -Math.PI / 2 - (t2 + t3)
  return [yaw, t2, t3, t4, roll, rot, grip]
}

/** Forward kinematics: the drawn points of one arm (base, shoulder, elbow, wrist, gripper base, two finger tips). */
export function fk(arm: number, q: Joints) {
  const b = BASES[arm]
  const [yaw, t2, t3, t4, roll, rot, grip] = q
  const u: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
  const dir = (a: number): V3 => [u[0] * Math.cos(a), Math.sin(a), u[2] * Math.cos(a)]
  const add = (p: V3, d: V3, s: number): V3 => [p[0] + d[0] * s, p[1] + d[1] * s, p[2] + d[2] * s]
  const S: V3 = [b[0], b[1] + ARM.L0, b[2]]
  const E = add(S, dir(t2), ARM.L1)
  const Wr = add(E, dir(t2 + t3), ARM.L2)
  const g = dir(t2 + t3 + t4)
  const G = add(Wr, g, ARM.L3)
  // finger spread axis: horizontal, perpendicular to the arm's plane, turned by the wrist rotation
  const side: V3 = [Math.cos(yaw + rot + 0.2 * roll), 0, -Math.sin(yaw + rot + 0.2 * roll)]
  const gap = 0.025 + 0.065 * grip
  const f0 = add(G, side, gap)
  const f1 = add(G, side, -gap)
  return { base: b, S, E, W: Wr, G, f: [f0, add(f0, g, ARM.F), f1, add(f1, g, ARM.F)] as V3[], side, g, u }
}

/** The tip path of one arm over one second (s in 0..1): hover, descend to the sleeve, close, start to lift inward. */
function tipAt(arm: number, s: number): { p: V3; grip: number; roll: number; rot: number } {
  const sl = SLEEVE[arm]
  const sx = arm === 0 ? 1 : -1 // inward
  const lag = arm === 0 ? 0 : 0.05
  const t = clamp(s - lag, 0, 1)
  const down = smooth(t / 0.46)
  const lift = smooth((t - 0.6) / 0.4)
  const hover: V3 = [sl[0] + 0.1 * sx, 0.46, sl[2] - 0.12]
  const at: V3 = [sl[0], 0.035, sl[2]]
  const p = lerp3(hover, at, down)
  p[1] += 0.16 * lift
  p[0] += 0.12 * sx * lift
  const grip = 1 - smooth((t - 0.44) / 0.14)
  return { p, grip, roll: 0.35 * Math.sin(2.2 * t + arm), rot: (arm === 0 ? 0.25 : -0.3) + 0.5 * (down - 0.5) * (arm === 0 ? 1 : -1) }
}

/** The 14-dimensional chunk: CHUNK[i][d] for action i (0..49) and dimension d (0..13). */
export const CHUNK: number[][] = Array.from({ length: H }, (_, i) => {
  const s = i / (H - 1)
  const out: number[] = []
  for (const arm of [0, 1]) {
    const { p, grip, roll, rot } = tipAt(arm, s)
    out.push(...ik(arm, p, roll, rot, grip))
  }
  return out
})
/** The arms' waiting pose: the chunk's first action. */
export const HOME: Joints[] = [CHUNK[0].slice(0, 7) as Joints, CHUNK[0].slice(7) as Joints]
export const jointsAt = (u: number): Joints[] => {
  const f = clamp(u) * (H - 1)
  const i = Math.min(H - 2, Math.floor(f))
  const w = f - i
  const q = CHUNK[i].map((v, d) => v + (CHUNK[i + 1][d] - v) * w)
  return [q.slice(0, 7) as Joints, q.slice(7) as Joints]
}
/** Per-lane normalisation: each lane shows its own range, centred. */
export const LANE_RANGE = Array.from({ length: DIMS }, (_, d) => {
  const vs = CHUNK.map((r) => r[d])
  const lo = Math.min(...vs)
  const hi = Math.max(...vs)
  return { mid: (lo + hi) / 2, half: Math.max(1e-3, (hi - lo) / 2) }
})
/** Target values in lane units (-1..1). */
export const TARGET: number[][] = CHUNK.map((r) => r.map((v, d) => (v - LANE_RANGE[d].mid) / LANE_RANGE[d].half))

// ----- the flow ----------------------------------------------------------------------------------------------
/**
 * Exact flow matching for a Gaussian target N(μ, s²) on the linear path x_τ = τA + (1 − τ)ε:
 * v(x, τ) = E[A | x_τ = x] − E[ε | x_τ = x]. Forward Euler from τ = 0 in STEPS steps.
 * Returns FLOW[k][i][d], k = 0..STEPS, in lane units. Noise scale 1 lane-half per unit.
 */
export const NOISE_SCALE = 1.25
export function flowStates(seed: number, spread = 0.035): number[][][] {
  const r = rng(seed)
  const eps = Array.from({ length: H }, () => Array.from({ length: DIMS }, () => r.gauss()))
  const states: number[][][] = []
  const mu = TARGET.map((row) => row.map((v) => v / NOISE_SCALE))
  let x = eps.map((row) => [...row])
  states.push(x.map((row) => row.map((v) => v * NOISE_SCALE)))
  const s2 = spread * spread
  for (let k = 0; k < STEPS; k++) {
    const tau = k / STEPS
    const dt = 1 / STEPS
    const varx = tau * tau * s2 + (1 - tau) ** 2
    x = x.map((row, i) =>
      row.map((xv, d) => {
        const m = mu[i][d]
        const eA = m + ((tau * s2) / varx) * (xv - tau * m)
        const eE = (xv - tau * eA) / (1 - tau)
        return xv + dt * (eA - eE)
      }),
    )
    states.push(x.map((row) => row.map((v) => v * NOISE_SCALE)))
  }
  return states
}

// ----- the band (the chunk drawn in space) -------------------------------------------------------------------
export const BAND = { x0: -2.3, x1: 2.3, y0: 1.0, y1: 2.5, z: -1.15 }
export const LANE_H = (BAND.y1 - BAND.y0) / DIMS
/** Lane 0 at the top: the left arm's yaw. */
export const laneY = (d: number) => BAND.y1 - (d + 0.5) * LANE_H
export const slotX = (i: number) => lerp(BAND.x0, BAND.x1, i / (H - 1))
export const AMP = 1.7 // a lane's curve swings over more than its own height: ridgelines that overlap
export const bandPoint = (i: number, d: number, v: number, z = BAND.z): V3 => [slotX(i), laneY(d) + v * LANE_H * AMP * 0.5, z]

// ----- the two stacks (c8, c9) ------------------------------------------------------------------------------
export const LAYERS = 18
export const STACK = { y0: 2.85, dy: 0.055, z: -1.7, depth: 0.62 }
export const VLM = { x0: -2.45, x1: -0.13 } // width 2048 drawn as 2.32
export const EXPERT = { x0: 0.77, x1: 0.77 + 1.16 } // width 1024: half
export const plateY = (l: number) => STACK.y0 + l * STACK.dy
/** Token columns on each plate: the language model's image and word tokens, the expert's state and 50 action tokens. */
export const VLM_TOKENS: { x: number; kind: 'image' | 'word' }[] = (() => {
  const out: { x: number; kind: 'image' | 'word' }[] = []
  const w = VLM.x1 - VLM.x0
  for (let c = 0; c < 3; c++) for (let k = 0; k < 9; k++) out.push({ x: VLM.x0 + w * (0.04 + c * 0.24 + k * 0.024), kind: 'image' })
  for (let k = 0; k < 4; k++) out.push({ x: VLM.x0 + w * (0.77 + k * 0.06), kind: 'word' })
  return out
})()
export const EXPERT_TOKENS: { x: number; kind: 'state' | 'action'; i: number }[] = [
  { x: EXPERT.x0 + 0.03, kind: 'state', i: -1 },
  ...Array.from({ length: H }, (_, i) => ({ x: lerp(EXPERT.x0 + 0.09, EXPERT.x1 - 0.02, i / (H - 1)), kind: 'action' as const, i })),
]

// ----- the camera ------------------------------------------------------------------------------------------
export type Pose = { pos: V3; target: V3; fov: number }
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u) })
export function orbit(p: Pose, angle: number): Pose {
  const dx = p.pos[0] - p.target[0]
  const dz = p.pos[2] - p.target[2]
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return { ...p, pos: [p.target[0] + dx * c + dz * s, p.pos[1], p.target[2] - dx * s + dz * c] }
}
const scratch = new THREE.PerspectiveCamera()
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

// ----- the reported result (Fig. 7; blog chart; claims c20, c22) ------------------------------------------------
export const FIG7_SHIRT = { pi0: 1.0, pi0Small: 0.5, openvla: 0, octo: 0, trials: 10 } as const
