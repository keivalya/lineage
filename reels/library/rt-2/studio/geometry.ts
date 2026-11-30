/**
 * RT-2 geometry, shared by every scene of this reel. Ported from rt2_tokens.py and rt2_world.py:
 * the same table (cards X, 3, Y; a can; a generic arm), the same pick-and-place plan, and the
 * same uniform 256-bin discretization that turns each step into eight integers (§3.2 of the paper).
 *
 * World units, y up, z toward the viewer; the table is the plane y = 0. Every primitive is
 * projected by `projector` into the stage's screen units (120 px per unit, origin at the frame
 * centre, y up), so HTML overlays and Three.js geometry share one coordinate system.
 */

export type V2 = [number, number]
export type V3 = [number, number, number]
export type Rgb = [number, number, number]

// ----- small vector helpers ---------------------------------------------------------------------
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const norm = (a: V3): V3 => mul(a, 1 / Math.max(1e-9, Math.hypot(a[0], a[1], a[2])))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]

/** Centripetal Catmull-Rom between p1 and p2 (no overshoot on uneven spacing), u in 0..1. */
export function catmull(p0: V3, p1: V3, p2: V3, p3: V3, u: number): V3 {
  const d = (a: V3, b: V3) => Math.max(1e-4, Math.sqrt(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])))
  if (d(p1, p2) <= 1.001e-4) return p1
  const t0 = 0
  const t1 = t0 + d(p0, p1)
  const t2 = t1 + d(p1, p2)
  const t3 = t2 + d(p2, p3)
  const t = t1 + (t2 - t1) * u
  const L = (a: V3, b: V3, ta: number, tb: number): V3 => lerp3(a, b, (t - ta) / (tb - ta))
  const A1 = L(p0, p1, t0, t1)
  const A2 = L(p1, p2, t1, t2)
  const A3 = L(p2, p3, t2, t3)
  const B1 = L(A1, A2, t0, t2)
  const B2 = L(A2, A3, t1, t3)
  return L(B1, B2, t1, t2)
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

// ----- the table ----------------------------------------------------------------------------------
export const CARD_Z = 0.85
export const CARD_SIDE = 0.92
export const CARDS: { glyph: string; x: number }[] = [
  { glyph: 'X', x: -1.3 },
  { glyph: '3', x: 0 },
  { glyph: 'Y', x: 1.3 },
]
export const CAN_R = 0.13
export const CAN_H = 0.44
export const ARM_BASE: V3 = [2.35, 0, -0.55] // mounted at the right, so the camera sees the arm in profile
export const SHOULDER_H = 0.5
export const L1 = 1.45
export const L2 = 1.4
export const WRIST = 0.42 // fingertip to wrist joint
export const PALM = 0.22 // fingertip to palm
export const GRIP_Y = 0.2 // fingertips at the can's middle when grasping
export const OPEN = 1.55
export const CLOSED = 0.72
/** Finger separation for a gripper extension value (0..2, the arm's own units). */
export const fingerGap = (g: number) => 0.06 + 0.29 * g

// ----- uniform 256-bin discretization (rt2_tokens.py) ---------------------------------------------
export const N_BINS = 256
/**
 * Tokens use the robot's frame: x to the right, y away from the viewer, z up (the drawing's world
 * is y up, z toward the viewer). Per-step range of each position axis, each way, in world units:
 * assumed for the drawing, the paper does not give them.
 */
export const POS_RANGE: V3 = [1.6, 1.6, 1.0]
/** World direction of each robot axis (x right, y away, z up). */
export const ROBOT_AXES: V3[] = [
  [1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
]
export const toRobot = (d: V3): V3 => [d[0], -d[2], d[1]]
export const fromRobot = (d: V3): V3 => [d[0], d[2], -d[1]]
export const GRIP_RANGE: V2 = [0, 2]

export function toBin(v: number, lo: number, hi: number): number {
  const f = (v - lo) / (hi - lo)
  return Math.min(N_BINS - 1, Math.max(0, Math.floor(f * N_BINS)))
}
export const binCenter = (b: number, lo: number, hi: number) => lo + ((b + 0.5) * (hi - lo)) / N_BINS
/** Fraction 0..1 along an axis of a continuous value. */
export const frac = (v: number, lo: number, hi: number) => (v - lo) / (hi - lo)

/**
 * The task as fingertip waypoints and gripper openings, one per query to the policy (closed loop).
 * rt2_world.py WAYPOINTS, converted to y-up: (x, y_far, z_up) -> (x, z_up, -y_far).
 */
const S1_DX = -POS_RANGE[0] + (2 * POS_RANGE[0] * (178 + 0.3)) / N_BINS // step 1's x move sits a little off a bin centre, so the snap shows
const HOME: V3 = [0.1, 0.85, -0.25]
const WAYPOINTS: [V3, number][] = [
  [HOME, OPEN],
  [[HOME[0] + S1_DX, 0.83, -0.45], OPEN], // 1 approach
  [[0.95, 0.8, -0.62], OPEN], // 2
  [[1.3, 0.78, -0.75], OPEN], // 3 above the can
  [[1.3, GRIP_Y, -0.75], CLOSED], // 4 down and grip
  [[1.22, 0.85, -0.62], CLOSED], // 5 lift
  [[0.72, 0.9, -0.25], CLOSED], // 6 carry
  [[0.18, 0.85, 0.08], CLOSED], // 7
  [[0.0, GRIP_Y, 0.18], CLOSED], // 8 set down beside the 3
  [[0.0, GRIP_Y, 0.18], OPEN], // 9 release
]

export type Step = {
  from: V3
  to: V3
  gripFrom: number
  gripTo: number
  raw: V3 // the intended move before discretization (world frame)
  tokens: number[] // terminate, dx, dy, dz, drx, dry, drz, gripper
  holding: boolean // the can moves with the fingertips during this step
}

/**
 * Walk the waypoints with discretized steps: each move is binned, and the fingertips then move by
 * the bin centre (what de-tokenizing the action gives back), so the drawing obeys its own tokens.
 * The drawn gripper never rotates, so the three rotation tokens are the zero bin.
 */
export function buildPlan(): { states: { tip: V3; grip: number }[]; steps: Step[] } {
  const states = [{ tip: WAYPOINTS[0][0], grip: WAYPOINTS[0][1] }]
  const steps: Step[] = []
  for (let k = 1; k < WAYPOINTS.length; k++) {
    const cur = states[k - 1]
    const [target, g] = WAYPOINTS[k]
    const holdStill = target === WAYPOINTS[k - 1][0] || target.every((v, i) => v === WAYPOINTS[k - 1][0][i])
    const raw: V3 = holdStill ? [0, 0, 0] : sub(target, cur.tip) // a pure gripper step moves nothing
    const rr = toRobot(raw)
    const bins = rr.map((d, i) => toBin(d, -POS_RANGE[i], POS_RANGE[i]))
    // A zero move lands in bin 128, whose centre is half a bin above zero; keep the drawing exactly still there.
    const moved = bins.map((b, i) => (Math.abs(rr[i]) < 1e-9 ? 0 : binCenter(b, -POS_RANGE[i], POS_RANGE[i]))) as V3
    const delta = fromRobot(moved)
    const gb = toBin(g, GRIP_RANGE[0], GRIP_RANGE[1])
    const tip = add(cur.tip, delta)
    steps.push({ from: cur.tip, to: tip, gripFrom: cur.grip, gripTo: g, raw, tokens: [1, ...bins, 128, 128, 128, gb], holding: cur.grip === CLOSED })
    states.push({ tip, grip: g })
  }
  return { states, steps }
}

export const FIELDS = ['terminate', 'Δx', 'Δy', 'Δz', 'Δrotx', 'Δroty', 'Δrotz', 'gripper']

// ----- the arm (two-link IK in the vertical plane through the base) -------------------------------
export function armJoints(tip: V3): { base: V3; shoulder: V3; elbow: V3; wrist: V3; palm: V3 } {
  const base = ARM_BASE
  const shoulder: V3 = [base[0], base[1] + SHOULDER_H, base[2]]
  const wrist: V3 = [tip[0], tip[1] + WRIST, tip[2]]
  const palm: V3 = [tip[0], tip[1] + PALM, tip[2]]
  const hx = wrist[0] - shoulder[0]
  const hz = wrist[2] - shoulder[2]
  const r = Math.hypot(hx, hz)
  const dy = wrist[1] - shoulder[1]
  const d = Math.min(L1 + L2 - 1e-4, Math.hypot(r, dy))
  const a = Math.acos(Math.min(1, Math.max(-1, (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d))))
  const phi = Math.atan2(dy, r)
  const th = phi + a // elbow up
  const ux = hx / Math.max(1e-9, r)
  const uz = hz / Math.max(1e-9, r)
  const elbow: V3 = [shoulder[0] + ux * L1 * Math.cos(th), shoulder[1] + L1 * Math.sin(th), shoulder[2] + uz * L1 * Math.cos(th)]
  return { base, shoulder, elbow, wrist, palm }
}

// ----- camera -------------------------------------------------------------------------------------
export type Cam = { eye: V3; target: V3; fov: number; shift: V2 }
/** Half the frame height in screen units (1920 px / 2 / 120). */
const HALF_H = 8

export function lerpCam(a: Cam, b: Cam, u: number): Cam {
  return { eye: lerp3(a.eye, b.eye, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u), shift: [lerp(a.shift[0], b.shift[0], u), lerp(a.shift[1], b.shift[1], u)] }
}

/** Perspective projection to screen units: returns [x, y, depth]. */
export function projector(cam: Cam) {
  const fwd = norm(sub(cam.target, cam.eye))
  const right = norm(cross(fwd, [0, 1, 0]))
  const up = cross(right, fwd)
  const f = HALF_H / Math.tan(((cam.fov / 2) * Math.PI) / 180)
  const project = (p: V3): V3 => {
    const d = sub(p, cam.eye)
    const z = Math.max(0.05, dot(d, fwd))
    return [(f * dot(d, right)) / z + cam.shift[0], (f * dot(d, up)) / z + cam.shift[1], z]
  }
  return { project, f }
}

/** Screen units to frame pixels, and back. */
export const toPx = (x: number, y: number): V2 => [540 + x * 120, 960 - y * 120]
export const fromPx = (px: number, py: number): V2 => [(px - 540) / 120, (960 - py) / 120]

// ----- the web's concept cloud --------------------------------------------------------------------
export const CLOUD_C: V3 = [0, 2.3, -7.5]
/** The 256 integer tokens (0..255) lie along one filament inside the cloud. */
export function integerFilament(): V3[] {
  return Array.from({ length: N_BINS }, (_, i) => {
    const u = i / (N_BINS - 1)
    return [CLOUD_C[0] - 2.7 + 5.4 * u, CLOUD_C[1] + 0.35 + 0.12 * Math.sin(Math.PI * u) + 0.06 * Math.sin(5 * Math.PI * u), CLOUD_C[2] + 2.2 - 1.6 * Math.sin(Math.PI * u)] as V3
  })
}

export type Cloud = { pos: V3[]; col: Rgb[]; size: number[]; bright: number[]; glow: { p: V3; c: Rgb; s: number; b: number }[] }

/** Clusters with their own pale hue, filaments between them, a faint halo. Deterministic. */
export function buildCloud(): Cloud {
  const r = rng(29)
  const hues: Rgb[] = [
    [0.93, 0.95, 1.0],
    [0.7, 0.82, 1.0],
    [0.8, 0.74, 1.0],
    [0.72, 0.93, 1.0],
    [1.0, 0.9, 0.82],
  ]
  const pos: V3[] = []
  const col: Rgb[] = []
  const size: number[] = []
  const bright: number[] = []
  const E: V3 = [5.2, 1.9, 3.2] // ellipsoid half-axes
  const centres: V3[] = []
  const glow: Cloud['glow'] = []
  for (let k = 0; k < 16; k++) {
    let p: V3
    do p = [r.next() * 2 - 1, r.next() * 2 - 1, r.next() * 2 - 1]
    while (dot(p, p) > 1)
    centres.push([CLOUD_C[0] + p[0] * E[0] * 0.85, CLOUD_C[1] + p[1] * E[1] * 0.8, CLOUD_C[2] + p[2] * E[2] * 0.85])
  }
  centres.forEach((c, k) => {
    const n = 140 + Math.floor(r.next() * 300)
    const s = 0.22 + r.next() * 0.5
    const hue = hues[k % hues.length]
    const b = 0.35 + r.next() * 0.45
    for (let i = 0; i < 5; i++) glow.push({ p: [c[0] + r.gauss() * s * 1.1, c[1] + r.gauss() * s * 0.6, c[2] + r.gauss() * s], c: hue, s: 40 + 24 * r.next(), b: 0.022 + 0.03 * b })
    for (let i = 0; i < n; i++) {
      pos.push([c[0] + r.gauss() * s * 1.3, c[1] + r.gauss() * s * 0.7, c[2] + r.gauss() * s])
      col.push(hue)
      size.push(1.6 + r.next() * 2.6)
      bright.push(b * (0.4 + 0.6 * r.next()))
    }
  })
  // filaments between nearby clusters
  for (let k = 0; k < 14; k++) {
    const a = centres[Math.floor(r.next() * centres.length)]
    const b = centres[Math.floor(r.next() * centres.length)]
    if (a === b) continue
    const mid: V3 = add(lerp3(a, b, 0.5), [r.gauss() * 0.8, r.gauss() * 0.5, r.gauss() * 0.6])
    for (let i = 0; i < 110; i++) {
      const u = r.next()
      const p = lerp3(lerp3(a, mid, u), lerp3(mid, b, u), u)
      pos.push([p[0] + r.gauss() * 0.05, p[1] + r.gauss() * 0.05, p[2] + r.gauss() * 0.05])
      col.push(hues[0])
      size.push(1.3 + r.next() * 1.4)
      bright.push(0.25 + r.next() * 0.3)
    }
  }
  // halo
  for (let i = 0; i < 1800; i++) {
    let p: V3
    do p = [r.next() * 2 - 1, r.next() * 2 - 1, r.next() * 2 - 1]
    while (dot(p, p) > 1)
    pos.push([CLOUD_C[0] + p[0] * E[0] * 1.25, CLOUD_C[1] + p[1] * E[1] * 1.3, CLOUD_C[2] + p[2] * E[2] * 1.2])
    col.push(hues[Math.floor(r.next() * 3)])
    size.push(1.1 + r.next() * 1.6)
    bright.push(0.08 + r.next() * 0.22)
  }
  return { pos, col, size, bright, glow }
}

/** Rotate a point about the cloud's vertical axis. */
export function spin(p: V3, a: number): V3 {
  const x = p[0] - CLOUD_C[0]
  const z = p[2] - CLOUD_C[2]
  return [CLOUD_C[0] + x * Math.cos(a) - z * Math.sin(a), p[1], CLOUD_C[2] + x * Math.sin(a) + z * Math.cos(a)]
}

// ----- robot data: demonstrated pick-and-place arcs ------------------------------------------------
/** Arcs between spots on the table (none to the cards), the kind of motion its robot data holds. */
export function demoArcs(n = 30): V3[][] {
  const r = rng(41)
  const out: V3[][] = []
  for (let k = 0; k < n; k++) {
    const a: V3 = [-2.2 + r.next() * 4.0, 0.2, -1.6 + r.next() * 1.3]
    const b: V3 = [-2.2 + r.next() * 4.0, 0.2, -1.4 + r.next() * 1.6]
    const h = 0.75 + r.next() * 0.3
    const lift = (p: V3, q: V3, y: number): V3 => [p[0] + (q[0] - p[0]) * 0.08, y, p[2] + (q[2] - p[2]) * 0.1]
    const way: V3[] = [a, lift(a, b, h - 0.05), [(a[0] + b[0]) / 2, h + 0.03, (a[2] + b[2]) / 2], lift(b, a, h - 0.05), b]
    const pts: V3[] = []
    for (let i = 0; i < way.length - 1; i++) {
      const p0 = way[Math.max(0, i - 1)]
      const p3 = way[Math.min(way.length - 1, i + 2)]
      for (let j = 0; j < 12; j++) pts.push(catmull(p0, way[i], way[i + 1], p3, j / 12))
    }
    pts.push(b)
    out.push(pts)
  }
  return out
}

// ----- glyphs, sampled from Roboto Flex itself ----------------------------------------------------
/**
 * Points inside a glyph rendered in Roboto Flex, normalised so the glyph is 1 unit tall and
 * centred. Must run after the font has loaded (see useGlyphs in Reel.tsx).
 */
export function sampleGlyph(ch: string, n: number, seed: number): V2[] {
  const S = 320
  const c = document.createElement('canvas')
  c.width = S
  c.height = S
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  g.font = `600 ${Math.round(S * 0.8)}px 'Roboto Flex'`
  const m = g.measureText(ch)
  const asc = m.actualBoundingBoxAscent
  const desc = m.actualBoundingBoxDescent
  const h = asc + desc
  g.fillText(ch, S / 2, S / 2 + (asc - desc) / 2)
  const data = g.getImageData(0, 0, S, S).data
  const inside: V2[] = []
  const edge: V2[] = []
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= S || j >= S ? 0 : data[(j * S + i) * 4 + 3])
  for (let j = 0; j < S; j++) {
    for (let i = 0; i < S; i++) {
      if (at(i, j) < 128) continue
      const p: V2 = [(i - S / 2) / h, (S / 2 - j) / h]
      inside.push(p)
      if (at(i - 2, j) < 128 || at(i + 2, j) < 128 || at(i, j - 2) < 128 || at(i, j + 2) < 128) edge.push(p)
    }
  }
  const r = rng(seed)
  const out: V2[] = []
  const px = 1 / h
  for (let k = 0; k < n; k++) {
    const src = r.next() < 0.45 && edge.length ? edge : inside // a little extra density on the outline keeps it crisp
    const p = src[Math.floor(r.next() * src.length)] ?? [0, 0]
    out.push([p[0] + (r.next() - 0.5) * px, p[1] + (r.next() - 0.5) * px])
  }
  return out
}
