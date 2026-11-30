/**
 * SuSIE reel geometry. Two cameras:
 *   1. the robot's camera: a small drawn workspace (table grid, orange pot, ceramic bowl, bell
 *      pepper, a generic arm and parallel gripper) projected into a square picture, (u, v) in
 *      [-1, 1]². SuSIE's models work on square 256 x 256 images (c34);
 *   2. the cinematic camera: pictures stand in a corridor of time that rises away from the viewer,
 *      one slot per subgoal interval (the present at slot 0, the next imagined picture at slot 1).
 * Everything here is drawn to explain. None of it is the paper's data, photos or figures.
 */
import type { Rgb, V3 } from './gl'

export type V2 = [number, number]
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
const lerpV = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3): V3 => mul(a, 1 / Math.hypot(a[0], a[1], a[2]))

// ----- deterministic randomness ------------------------------------------------------------------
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
const frac = (x: number) => x - Math.floor(x)
export const hash = (a: number, b: number, c = 0) => frac(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453)

// ----- the robot's camera (over the shoulder, looking down at the table) --------------------------
const RCAM = { pos: [0, 0.58, 0.42] as V3, target: [0.0, 0.02, -0.1] as V3, fov: 50 }
const fwd = norm(sub(RCAM.target, RCAM.pos))
const right = norm(cross(fwd, [0, 1, 0]))
const up = cross(right, fwd)
const F = 1 / Math.tan((RCAM.fov * Math.PI) / 360)
/** Robot-scene point (metres) to picture coordinates (u right, v up), roughly [-1, 1]². */
export function shoot(p: V3): V2 {
  const d = sub(p, RCAM.pos)
  const z = dot(d, fwd)
  return [(F * dot(d, right)) / z, (F * dot(d, up)) / z]
}

// ----- the task state ----------------------------------------------------------------------------
/** g: the point between the fingertips; open: 0 closed .. 1 wide; pepper: base centre; tilt: radians about z. */
export type Scene = { g: V3; open: number; pepper: V3; tilt: number }
export const POT: V3 = [-0.19, 0, -0.17]
export const BOWL: V3 = [0.19, 0, -0.17]
export const PEPPER0: V3 = [0.0, 0, 0.02]
const IN_BOWL: V3 = [BOWL[0], 0.014, BOWL[2]]
/** Gripper opening that just closes on the pepper. */
export const HOLD = 0.72

export const START: Scene = { g: [0.155, 0.11, 0.1], open: 1, pepper: PEPPER0, tilt: 0 }
/** The three imagined subgoals the reel draws (the paper does not say how many a task takes). */
export const SUBGOALS: Scene[] = [
  { g: [0.0, 0.016, 0.02], open: 1, pepper: PEPPER0, tilt: 0 }, // down and open around the pepper
  { g: [0.1, 0.17, -0.07], open: HOLD, pepper: [0.1, 0.154, -0.07], tilt: 0 }, // gripped and lifted toward the bowl
  { g: [IN_BOWL[0], IN_BOWL[1] + 0.02, IN_BOWL[2]], open: 1, pepper: IN_BOWL, tilt: 0 }, // released in the bowl
]
/** The problem beat's 'real photo of the finished task': pepper in the bowl, arm raised. */
export const FINISHED: Scene = { g: [0.15, 0.13, 0.1], open: 1, pepper: IN_BOWL, tilt: 0 }

/** Held pepper follows the gripper; free pepper stays put. */
export function heldPepper(g: V3): V3 {
  return [g[0], g[1] - 0.016, g[2]]
}

export function lerpScene(a: Scene, b: Scene, u: number, held = false): Scene {
  const g = lerpV(a.g, b.g, u)
  return { g, open: lerp(a.open, b.open, u), pepper: held ? heldPepper(g) : lerpV(a.pepper, b.pepper, u), tilt: lerp(a.tilt, b.tilt, u) }
}

// ----- drawing the picture -------------------------------------------------------------------------
export type Kind = 'grid' | 'pot' | 'bowl' | 'pepper' | 'arm' | 'grip'
export type Stroke = { kind: Kind; pts: V2[] }

function ring(c: V3, r: (a: number) => number, y: number, a0 = 0, a1 = Math.PI * 2, n = 40, tilt = 0, pivot?: V3): V3[] {
  const out: V3[] = []
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n
    let p: V3 = [c[0] + r(a) * Math.cos(a), y, c[2] + r(a) * Math.sin(a)]
    if (tilt && pivot) p = rotZ(p, pivot, tilt)
    out.push(p)
  }
  return out
}
function rotZ(p: V3, o: V3, a: number): V3 {
  const x = p[0] - o[0]
  const y = p[1] - o[1]
  return [o[0] + x * Math.cos(a) - y * Math.sin(a), o[1] + x * Math.sin(a) + y * Math.cos(a), p[2]]
}
/** Front half of a ring (toward the robot camera, +z). */
const FRONT: [number, number] = [0, Math.PI]

/** 12 edges of an oriented box. */
function box(c: V3, ax: V3[], h: V3, out: V3[][]) {
  const P = (sx: number, sy: number, sz: number): V3 => add(add(add(c, mul(ax[0], sx * h[0])), mul(ax[1], sy * h[1])), mul(ax[2], sz * h[2]))
  for (const s of [-1, 1])
    for (const t of [-1, 1]) {
      out.push([P(-1, s, t), P(1, s, t)])
      out.push([P(s, -1, t), P(s, 1, t)])
      out.push([P(s, t, -1), P(s, t, 1)])
    }
}
const AXES: V3[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]

/** A link between two points as a thin box. */
export function link(a: V3, b: V3, w: number, out: V3[][]) {
  const d = sub(b, a)
  const L = Math.hypot(d[0], d[1], d[2])
  const x = norm(d)
  const helper: V3 = Math.abs(x[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  const y = norm(cross(helper, x))
  const z = cross(x, y)
  box(mul(add(a, b), 0.5), [x, y, z], [L / 2, w, w], out)
}

const SHOULDER: V3 = [0.5, 0.28, -0.16]
const L1 = 0.36
const L2 = 0.34

/** The arm and gripper as 3D segments (wireframe, as a precision drawing). */
export type Capsule = { a: V3; b: V3; w: number }
function armSegments(s: Scene): { arm: V3[][]; grip: V3[][]; caps: Capsule[]; joints: { c: V3; r: number }[] } {
  const arm: V3[][] = []
  const caps: Capsule[] = []
  const joints: { c: V3; r: number }[] = []
  const grip: V3[][] = []
  const g = s.g
  const gap = 0.014 + 0.074 * s.open
  for (const sx of [-1, 1]) box([g[0] + sx * (gap / 2 + 0.005), g[1] + 0.027, g[2]], AXES, [0.005, 0.027, 0.011], grip)
  box([g[0], g[1] + 0.062, g[2]], AXES, [gap / 2 + 0.011, 0.008, 0.016], grip)
  box([g[0], g[1] + 0.088, g[2]], AXES, [0.014, 0.018, 0.014], arm)
  const W: V3 = [g[0], g[1] + 0.106, g[2]]
  const d = sub(W, SHOULDER)
  const D = Math.hypot(d[0], d[1], d[2])
  const w = norm(d)
  const n = norm(sub([0, 1, 0], mul(w, w[1])))
  const reach = Math.min(D, L1 + L2 - 1e-3)
  const a = (L1 * L1 - L2 * L2 + reach * reach) / (2 * reach)
  const hgt = Math.sqrt(Math.max(0, L1 * L1 - a * a))
  const E = add(add(SHOULDER, mul(w, a)), mul(n, hgt))
  caps.push({ a: W, b: E, w: 0.017 }, { a: E, b: SHOULDER, w: 0.022 })
  joints.push({ c: E, r: 0.028 }, { c: W, r: 0.02 })
  return { arm, grip, caps, joints }
}

function pepperStrokes(s: Scene): V3[][] {
  const out: V3[][] = []
  const p = s.pepper
  const H = 0.07
  const R = (y: number) => 0.043 * Math.pow(Math.sin(Math.PI * (0.12 + 0.8 * (y / H))), 0.7)
  const lobe = (a: number) => 1 + 0.09 * Math.cos(3 * a + 0.5)
  for (const f of [0.08, 0.26, 0.46, 0.66, 0.84]) {
    const y = f * H
    const full = f > 0.8
    out.push(ring(p, (a) => R(y) * lobe(a), p[1] + y, full ? 0 : FRONT[0] - 0.25, full ? Math.PI * 2 : FRONT[1] + 0.25, 36, s.tilt, p))
  }
  // lobe creases on the visible side
  for (const a of [0.55, 1.6, 2.65]) {
    const line: V3[] = []
    for (let i = 0; i <= 10; i++) {
      const y = 0.06 * H + (0.86 * H * i) / 10
      const r = R(y) * lobe(a) * 0.98
      line.push(rotZ([p[0] + r * Math.cos(a), p[1] + y, p[2] + r * Math.sin(a)], p, s.tilt))
    }
    out.push(line)
  }
  // stem
  const top: V3 = rotZ([p[0], p[1] + H * 0.9, p[2]], p, s.tilt)
  const tip: V3 = rotZ([p[0] + 0.012, p[1] + H * 1.18, p[2] + 0.004], p, s.tilt)
  out.push([top, rotZ([p[0] + 0.003, p[1] + H * 1.06, p[2]], p, s.tilt), tip])
  out.push(ring(p, () => 0.008, p[1] + H * 0.92, 0, Math.PI * 2, 14, s.tilt, p))
  return out
}

function containerStrokes(c: V3, rim: number, base: number, h: number, bowl: boolean): V3[][] {
  const out: V3[][] = []
  const profile = (f: number) => (bowl ? base + (rim - base) * Math.sin((Math.PI / 2) * f) : base + (rim - base) * f)
  out.push(ring(c, () => rim, c[1] + h, 0, Math.PI * 2, 56))
  out.push(ring(c, () => rim * 0.9, c[1] + h, 0, Math.PI * 2, 56)) // lip thickness
  for (const f of bowl ? [0.0, 0.45, 0.78] : [0.0, 0.5]) out.push(ring(c, () => profile(f), c[1] + h * f, FRONT[0], FRONT[1], 30))
  // silhouette sides
  for (const sx of [-1, 1]) {
    const line: V3[] = []
    for (let i = 0; i <= 8; i++) {
      const f = i / 8
      line.push([c[0] + sx * profile(f), c[1] + h * f, c[2]])
    }
    out.push(line)
  }
  if (!bowl)
    for (const sx of [-1, 1]) {
      const hx = c[0] + sx * (rim + 0.004)
      out.push([[hx, c[1] + h * 0.82, c[2] - 0.012], [hx + sx * 0.022, c[1] + h * 0.84, c[2] - 0.012], [hx + sx * 0.022, c[1] + h * 0.84, c[2] + 0.012], [hx, c[1] + h * 0.82, c[2] + 0.012]])
    }
  return out
}

function gridStrokes(): V3[][] {
  const out: V3[][] = []
  for (let x = -0.5; x <= 0.5001; x += 0.05) out.push([[x, 0, -0.38], [x, 0, 0.36]])
  for (let z = -0.38; z <= 0.3601; z += 0.05) out.push([[-0.5, 0, z], [0.5, 0, z]])
  return out
}
const GRID = gridStrokes()
const POT_S = containerStrokes(POT, 0.072, 0.062, 0.074, false)
const BOWL_S = containerStrokes(BOWL, 0.082, 0.038, 0.046, true)

/** Liang-Barsky clip of a 2D segment to the picture square. */
function clip(a: V2, b: V2, lim = 1): [V2, V2] | null {
  let t0 = 0
  let t1 = 1
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const tests: [number, number][] = [[-dx, a[0] + lim], [dx, lim - a[0]], [-dy, a[1] + lim], [dy, lim - a[1]]]
  for (const [p, q] of tests) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return null
    } else {
      const r = q / p
      if (p < 0) t0 = Math.max(t0, r)
      else t1 = Math.min(t1, r)
      if (t0 > t1) return null
    }
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]]
}

/** Project 3D polylines into clipped picture strokes (split where they leave the square). */
function strokes(lines: V3[][], kind: Kind, out: Stroke[]) {
  for (const l of lines) {
    let cur: V2[] = []
    for (let i = 0; i < l.length - 1; i++) {
      const c = clip(shoot(l[i]), shoot(l[i + 1]))
      if (!c) {
        if (cur.length > 1) out.push({ kind, pts: cur })
        cur = []
        continue
      }
      if (cur.length === 0) cur.push(c[0])
      cur.push(c[1])
      const exits = Math.abs(c[1][0] - shoot(l[i + 1])[0]) > 1e-6 || Math.abs(c[1][1] - shoot(l[i + 1])[1]) > 1e-6
      if (exits) {
        out.push({ kind, pts: cur })
        cur = []
      }
    }
    if (cur.length > 1) out.push({ kind, pts: cur })
  }
}

const depth = (p: V3) => dot(sub(p, RCAM.pos), fwd)
/** Clip 2D polylines to the square and add them as strokes. */
function strokes2(lines: V2[][], kind: Kind, out: Stroke[]) {
  for (const l of lines) {
    let cur: V2[] = []
    for (let i = 0; i < l.length - 1; i++) {
      const c = clip(l[i], l[i + 1])
      if (!c) {
        if (cur.length > 1) out.push({ kind, pts: cur })
        cur = []
        continue
      }
      if (cur.length === 0) cur.push(c[0])
      cur.push(c[1])
      if (Math.abs(c[1][0] - l[i + 1][0]) > 1e-6 || Math.abs(c[1][1] - l[i + 1][1]) > 1e-6) {
        out.push({ kind, pts: cur })
        cur = []
      }
    }
    if (cur.length > 1) out.push({ kind, pts: cur })
  }
}
/** A link as a capsule outline in the picture: two edges whose width follows depth. */
function capsule2(c: Capsule): V2[][] {
  const a = shoot(c.a)
  const b = shoot(c.b)
  const wa = (c.w * F) / depth(c.a)
  const wb = (c.w * F) / depth(c.b)
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const L = Math.hypot(dx, dy) || 1
  const n: V2 = [-dy / L, dx / L]
  return [
    [[a[0] + n[0] * wa, a[1] + n[1] * wa], [b[0] + n[0] * wb, b[1] + n[1] * wb]],
    [[a[0] - n[0] * wa, a[1] - n[1] * wa], [b[0] - n[0] * wb, b[1] - n[1] * wb]],
    [[a[0] + n[0] * wa * 0.25, a[1] + n[1] * wa * 0.25], [b[0] + n[0] * wb * 0.25, b[1] + n[1] * wb * 0.25]],
  ]
}
function circle2(c: V3, r: number): V2[] {
  const p = shoot(c)
  const rr = (r * F) / depth(c)
  return Array.from({ length: 29 }, (_, i) => [p[0] + rr * Math.cos((i / 28) * Math.PI * 2), p[1] + rr * Math.sin((i / 28) * Math.PI * 2)] as V2)
}

/** The whole picture for a task state. */
export function picture(s: Scene): Stroke[] {
  const out: Stroke[] = []
  strokes(GRID, 'grid', out)
  strokes(POT_S, 'pot', out)
  strokes(BOWL_S, 'bowl', out)
  strokes(pepperStrokes(s), 'pepper', out)
  const { arm, grip, caps, joints } = armSegments(s)
  strokes2(caps.flatMap(capsule2), 'arm', out)
  strokes2(joints.map((j) => circle2(j.c, j.r)), 'arm', out)
  strokes(arm, 'arm', out)
  strokes(grip, 'grip', out)
  return out
}

/** The gripper's point in picture coordinates. */
export const gripUV = (s: Scene): V2 => shoot([s.g[0], s.g[1] + 0.03, s.g[2]])

/** Sample strokes as dots at a spacing in picture units (grid sparser). Deterministic. */
export function stipple(strokesIn: Stroke[], spacing = 0.016): { uv: V2; kind: Kind }[] {
  const out: { uv: V2; kind: Kind }[] = []
  for (const st of strokesIn) {
    const sp = st.kind === 'grid' ? spacing * 3.2 : st.kind === 'pepper' ? spacing * 0.75 : spacing
    let carry = 0
    for (let i = 0; i < st.pts.length - 1; i++) {
      const a = st.pts[i]
      const b = st.pts[i + 1]
      const L = Math.hypot(b[0] - a[0], b[1] - a[1])
      let s = carry
      while (s < L) {
        const u = s / L
        out.push({ uv: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], kind: st.kind })
        s += sp
      }
      carry = s - L
    }
  }
  return out
}

// ----- the corridor of time ----------------------------------------------------------------------------
/** A picture standing in the world: centre, right and up unit vectors, half size. */
export type Pane = { c: V3; r: V3; u: V3; hs: number }
const SLOT_STEP: V3 = [2.7, 3.95, -12]
const PANE_HS = 2.15
const YAW = -0.22 // radians: the far edge turns away a little, so each picture reads as a standing sheet
const PITCH = -0.06
const PR: V3 = [Math.cos(YAW), 0, Math.sin(YAW)]
const PU0: V3 = [0, Math.cos(PITCH), -Math.sin(PITCH)]
const PU = norm(sub(PU0, mul(PR, dot(PU0, PR))))
export const PRESENT_C: V3 = [-0.9, -0.3, 0]
/** The pane at a (fractional) slot of the corridor: 0 the present, 1 the next subgoal. */
export function paneAt(slot: number, scale = 1): Pane {
  return { c: add(PRESENT_C, mul(SLOT_STEP, slot)), r: PR, u: PU, hs: PANE_HS * scale }
}
export const onPane = (p: Pane, uv: V2, lift = 0): V3 => add(add(add(p.c, mul(p.r, uv[0] * p.hs)), mul(p.u, uv[1] * p.hs)), mul(cross(p.r, p.u), lift))
export const paneCorners = (p: Pane, k = 1): V3[] => [onPane(p, [-k, -k]), onPane(p, [k, -k]), onPane(p, [k, k]), onPane(p, [-k, k])]
export const lerpPane = (a: Pane, b: Pane, u: number): Pane => ({ c: lerpV(a.c, b.c, u), r: norm(lerpV(a.r, b.r, u)), u: norm(lerpV(a.u, b.u, u)), hs: lerp(a.hs, b.hs, u) })

// ----- colours by stroke kind ------------------------------------------------------------------------
export type KindStyle = Record<Kind, { c: Rgb; k: number }>

// ----- the reported result (Table 3, real robot; claims c25, c26, c27) ---------------------------------
export const TABLE3 = {
  B: { photo: 0.05, susie: 0.5, photoN: 1, susieN: 10, trials: 20 },
  A: { photo: 0.83, susie: 0.87 },
  C: { photo: 0.78, susie: 0.88 },
} as const
