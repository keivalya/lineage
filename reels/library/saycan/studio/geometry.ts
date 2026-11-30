/**
 * SayCan geometry, shared by the reel and its styleframes.
 *
 * The say-can square: say (the language model's score, does this skill help?) runs along world +X,
 * can (the value function's chance of success from here) runs along world -Z, and the surface
 * height is say times can. The surface z = xy is doubly ruled, so it is drawn with straight
 * threads only: lines of equal say (warm) and lines of equal can (cool).
 *
 * Every score here is illustrative (storyboard simplifications). The decisive pattern follows the
 * paper's Figure 3 schematic and Figure 2(c): the language model prefers picking up the apple, the
 * out-of-reach pick has a low value, finding the apple wins.
 *
 * Screen units: 120 px per unit, origin at the frame centre, y up (the FlatStage's own units).
 */

export type V2 = [number, number]
export type V3 = [number, number, number]
export type Rgb = [number, number, number]

// ----- small helpers ------------------------------------------------------------------------------
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp2 = (a: V2, b: V2, u: number): V2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const toPx = (x: number, y: number): V2 => [540 + x * 120, 960 - y * 120]

/** Deterministic RNG (mulberry32). */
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

// ----- the say-can square -------------------------------------------------------------------------
export const SIDE = 4.2
export const HEIGHT = 2.0
/** A point of the square at (say, can), lifted to `lift` of its product height. */
export const onSurface = (say: number, can: number, lift = 1): V3 => [(say - 0.5) * SIDE, HEIGHT * say * can * lift, -(can - 0.5) * SIDE]
export const onFloor = (say: number, can: number): V3 => [(say - 0.5) * SIDE, 0, -(can - 0.5) * SIDE]

// ----- camera ----------------------------------------------------------------------------------------
/** Orbit camera: elevation and azimuth in degrees around `target`; `shift` moves the image on screen. */
export type Cam = { elev: number; az: number; dist: number; fov: number; target: V3; shift: V2 }
const HALF_H = 8 // half the frame height in screen units

export function lerpCam(a: Cam, b: Cam, u: number): Cam {
  return { elev: lerp(a.elev, b.elev, u), az: lerp(a.az, b.az, u), dist: lerp(a.dist, b.dist, u), fov: lerp(a.fov, b.fov, u), target: lerp3(a.target, b.target, u), shift: lerp2(a.shift, b.shift, u) }
}

/** Perspective projection to screen units: [x, y, depth]. The right vector comes from the azimuth, so straight down is not degenerate. */
export function projector(c: Cam) {
  const e = (c.elev * Math.PI) / 180
  const a = (c.az * Math.PI) / 180
  const back: V3 = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]
  const eye: V3 = [c.target[0] + c.dist * back[0], c.target[1] + c.dist * back[1], c.target[2] + c.dist * back[2]]
  const fwd: V3 = [-back[0], -back[1], -back[2]]
  const right: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const up = cross(right, fwd)
  const f = HALF_H / Math.tan(((c.fov / 2) * Math.PI) / 180)
  return (p: V3): V3 => {
    const d = sub(p, eye)
    const z = Math.max(0.05, dot(d, fwd))
    return [(f * dot(d, right)) / z + c.shift[0], (f * dot(d, up)) / z + c.shift[1], z]
  }
}

/** Straight down: say to the right, can up the screen. The square's centre sits at px y 815. */
export const CAM_TOP: Cam = { elev: 90, az: 0, dist: 40, fov: 23.5, target: [0, 0, 0], shift: [0, 1.2] }
/** Straight down and closer, with the square folded into its top edge: the language model's line, centred on the stage. */
export const CAM_LINE: Cam = { elev: 90, az: 0, dist: 40, fov: 15.5, target: [0, 0, 0], shift: [0, -1.75] }
/** The opening and closing view: from beyond the (0, 0) corner, so can climbs to the left, say to the right, and height straight up. */
export const CAM_TILT: Cam = { elev: 29, az: -45, dist: 40, fov: 22.5, target: [0, 0.75, 0], shift: [0, 1.2] }

// ----- skills and their scores -------------------------------------------------------------------------
export type Skill = { name: string; kind: 'find' | 'pick' | 'bring' | 'done' }
export const NAMED: Skill[] = [
  { name: 'find an apple', kind: 'find' },
  { name: 'pick up the apple', kind: 'pick' },
  { name: 'bring it to you', kind: 'bring' },
  { name: 'done', kind: 'done' },
]
export const F = 0
export const P = 1
export const B = 2
export const D = 3

/**
 * Decision states: [say, can] per named skill. S0 is the language model alone (every skill as if
 * certain to succeed, can = 1). S1-S4 are the four decisions of the drawn plan. `spent` marks skills
 * already done, whose capped affordance sends them to the floor (App. D.2).
 */
export type State = { sc: V2[]; spent: boolean[]; winner: number }
export const STATES: State[] = [
  { sc: [[0.62, 1], [0.86, 1], [0.3, 1], [0.12, 1]], spent: [false, false, false, false], winner: P },
  { sc: [[0.62, 0.92], [0.86, 0.07], [0.3, 0.84], [0.12, 0.1]], spent: [false, false, false, false], winner: F },
  { sc: [[0.16, 0.12], [0.92, 0.8], [0.36, 0.88], [0.06, 0.1]], spent: [true, false, false, false], winner: P },
  { sc: [[0.12, 0.12], [0.2, 0.17], [0.78, 0.95], [0.26, 0.1]], spent: [true, true, false, false], winner: B },
  { sc: [[0.1, 0.12], [0.07, 0.16], [0.16, 0.11], [0.64, 0.1]], spent: [true, true, true, false], winner: D },
]
/** The four chosen skills, where each stood when it won: the plan's trace. */
export const TRACE: V2[] = [STATES[1].sc[F], STATES[2].sc[P], STATES[3].sc[B], STATES[4].sc[D]]
export const PLAN = ['find an apple', 'pick up the apple', 'bring it to you', 'done']

/** The rest of the skill set as dim beads: navigation skills stay possible, picks depend on what is in reach. */
export type Dim = { say: number[]; can: number[] }
export function dimSkills(): Dim[] {
  const r = rng(17)
  const out: Dim[] = []
  for (let i = 0; i < 18; i++) {
    const nav = i < 8
    const atCounter = !nav && i < 12 // objects on the counter: in reach once the robot is there
    const say = Array.from({ length: 5 }, () => 0.025 + 0.13 * r() * r())
    const can = [
      1,
      nav ? 0.8 + 0.17 * r() : 0.03 + 0.17 * r(),
      nav ? 0.8 + 0.17 * r() : atCounter ? 0.5 + 0.3 * r() : 0.03 + 0.15 * r(),
      nav ? 0.8 + 0.17 * r() : atCounter ? 0.08 + 0.12 * r() : 0.03 + 0.15 * r(), // gripper full: nothing else can be picked
      nav ? 0.8 + 0.17 * r() : 0.03 + 0.12 * r(),
    ]
    out.push({ say, can })
  }
  return out
}

/** Contour of equal product (say x can = c) inside the unit square. */
export function contour(c: number, n = 48): V2[] {
  const pts: V2[] = []
  for (let i = 0; i <= n; i++) {
    const x = c + ((1 - c) * i) / n
    pts.push([x, c / x])
  }
  return pts
}

// ----- the kitchen (screen units) --------------------------------------------------------------------
export const FLOOR = -2.8
export const COUNTER = { x0: 1.78, x1: 3.95, top: FLOOR + 0.8 }
export const APPLE_R = 0.11
export const APPLE_HOME: V2 = [2.28, COUNTER.top + APPLE_R]
export const SPONGE: V2 = [2.88, COUNTER.top]
export const CAN_AT: V2 = [3.45, COUNTER.top]
export const YOU_X = -3.55

export const ROBOT = {
  start: -1.45, // facing the counter
  counter: 1.25,
  you: -2.35, // facing you
  baseH: 0.32,
  mast: 1.02,
  shoulder: 0.86,
  L1: 0.5,
  L2: 0.45,
}

export type Pose = { x: number; dir: number; target: V2; grip: number; holding: boolean; apple: V2 }

/** Two-link arm in the plane, elbow up. Returns shoulder, elbow, wrist. */
export function arm(x: number, dir: number, target: V2): { s: V2; e: V2; w: V2 } {
  const s: V2 = [x + 0.1 * dir, FLOOR + ROBOT.shoulder]
  const dx = target[0] - s[0]
  const dy = target[1] - s[1]
  const d = Math.min(ROBOT.L1 + ROBOT.L2 - 1e-3, Math.max(0.15, Math.hypot(dx, dy)))
  const a = Math.acos(clamp01Signed((ROBOT.L1 * ROBOT.L1 + d * d - ROBOT.L2 * ROBOT.L2) / (2 * ROBOT.L1 * d)))
  const base = Math.atan2(dy, dx)
  const th = base + a * dir // elbow above the line to the target
  const e: V2 = [s[0] + ROBOT.L1 * Math.cos(th), s[1] + ROBOT.L1 * Math.sin(th)]
  const k = Math.min(1, (ROBOT.L1 + ROBOT.L2 - 1e-3) / Math.max(1e-6, Math.hypot(dx, dy)))
  const w: V2 = Math.hypot(dx, dy) > ROBOT.L1 + ROBOT.L2 ? [s[0] + dx * k, s[1] + dy * k] : target
  return { s, e, w }
}
const clamp01Signed = (x: number) => Math.min(1, Math.max(-1, x))

const REST = (x: number, dir: number): V2 => [x + 0.64 * dir, FLOOR + 0.6]
const CARRY = (x: number, dir: number): V2 => [x + 0.62 * dir, FLOOR + 0.98]
const OFFER = (x: number, dir: number): V2 => [x + 1.02 * dir, FLOOR + 0.92]
/** Gripper centre to wrist: the fingers reach this far ahead. */
export const GRIP_REACH = 0.13

/**
 * The drawn task as a continuous plan position: 0 at the start, 1 after finding the apple (at the
 * counter), 2 after picking it up, 3 after bringing it to you, 4 after done (holding it out).
 */
export function poseAt(s: number): Pose {
  const R = ROBOT
  const appleGrip = (x: number, dir: number, w: V2): V2 => [w[0] + GRIP_REACH * dir, w[1]]
  if (s <= 0) return { x: R.start, dir: 1, target: REST(R.start, 1), grip: 1, holding: false, apple: APPLE_HOME }
  if (s < 1) {
    const u = easeInOut(s)
    const x = lerp(R.start, R.counter, u)
    return { x, dir: 1, target: REST(x, 1), grip: 1, holding: false, apple: APPLE_HOME }
  }
  if (s < 2) {
    const u = s - 1
    const reachTo: V2 = [APPLE_HOME[0] - GRIP_REACH, APPLE_HOME[1]]
    if (u < 0.5) {
      const v = easeInOut(u / 0.5)
      return { x: R.counter, dir: 1, target: lerp2(REST(R.counter, 1), reachTo, v), grip: 1, holding: false, apple: APPLE_HOME }
    }
    if (u < 0.7) {
      const v = (u - 0.5) / 0.2
      return { x: R.counter, dir: 1, target: reachTo, grip: 1 - v, holding: false, apple: APPLE_HOME }
    }
    const v = easeInOut((u - 0.7) / 0.3)
    const tg = lerp2(reachTo, CARRY(R.counter, 1), v)
    return { x: R.counter, dir: 1, target: tg, grip: 0, holding: true, apple: appleGrip(R.counter, 1, tg) }
  }
  if (s < 3) {
    const u = s - 2
    if (u < 0.25) {
      // turn on the spot: the side view mirrors through zero
      const v = easeInOut(u / 0.25)
      const dir = Math.cos(Math.PI * v) // 1 -> -1
      const tg = CARRY(R.counter, dir)
      return { x: R.counter, dir, target: tg, grip: 0, holding: true, apple: [tg[0] + GRIP_REACH * dir, tg[1]] }
    }
    const v = easeInOut((u - 0.25) / 0.75)
    const x = lerp(R.counter, R.you, v)
    const tg = CARRY(x, -1)
    return { x, dir: -1, target: tg, grip: 0, holding: true, apple: [tg[0] - GRIP_REACH, tg[1]] }
  }
  const v = easeInOut(clamp01(s - 3))
  const tg = lerp2(CARRY(R.you, -1), OFFER(R.you, -1), v)
  return { x: R.you, dir: -1, target: tg, grip: 0, holding: true, apple: [tg[0] - GRIP_REACH, tg[1]] }
}

/** Polylines of the robot body (screen units) for a pose; `dir` may pass through 0 while turning. */
export function robotLines(p: Pose): { body: V2[][]; arm: V2[][]; eye: V2 } {
  const { x, dir } = p
  const sx = (dx: number) => x + dx * dir
  const rect = (x0: number, x1: number, y0: number, y1: number, r = 0.05): V2[] => {
    const pts: V2[] = []
    const corner = (cx: number, cy: number, a0: number) => {
      for (let i = 0; i <= 4; i++) {
        const a = a0 + (Math.PI / 2) * (i / 4)
        pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
      }
    }
    corner(x1 - r, y0 + r, -Math.PI / 2)
    corner(x1 - r, y1 - r, 0)
    corner(x0 + r, y1 - r, Math.PI / 2)
    corner(x0 + r, y0 + r, Math.PI)
    pts.push(pts[0])
    return pts.map(([px, py]) => [sx(px - x), py] as V2)
  }
  const circle = (cx: number, cy: number, r: number, n = 20): V2[] => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos((2 * Math.PI * i) / n), cy + r * Math.sin((2 * Math.PI * i) / n)] as V2)
  const yb = FLOOR + 0.08
  const body: V2[][] = [
    rect(x - 0.42, x + 0.42, yb, FLOOR + ROBOT.baseH),
    circle(sx(-0.27), FLOOR + 0.09, 0.085),
    circle(sx(0.27), FLOOR + 0.09, 0.085),
    rect(x - 0.06, x + 0.06, FLOOR + ROBOT.baseH, FLOOR + ROBOT.mast),
    rect(x - 0.13, x + 0.2, FLOOR + ROBOT.mast, FLOOR + ROBOT.mast + 0.22, 0.06),
  ]
  const eye: V2 = [sx(0.12), FLOOR + ROBOT.mast + 0.11]
  const a = arm(x, dir === 0 ? 1e-3 : dir, p.target)
  const g = 0.035 + 0.075 * p.grip // finger half-gap
  const fwd = dir >= 0 ? 1 : -1
  const fingers: V2[][] = [
    [a.w, [a.w[0], a.w[1] + g], [a.w[0] + 0.2 * dir, a.w[1] + g]],
    [a.w, [a.w[0], a.w[1] - g], [a.w[0] + 0.2 * dir, a.w[1] - g]],
  ]
  void fwd
  return { body, arm: [[a.s, a.e, a.w], ...fingers], eye }
}

export function circlePts(c: V2, r: number, n = 40): V2[] {
  return Array.from({ length: n + 1 }, (_, i) => [c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)] as V2)
}

/** The counter, its objects, the floor and 'you' (screen units). */
export function kitchenLines(): { counter: V2[][]; floor: V2[]; sponge: V2[]; can: V2[]; you: V2[][] } {
  const { x0, x1, top } = COUNTER
  const counter: V2[][] = [
    [[x0 - 0.08, top], [x1, top]],
    [[x0 - 0.08, top - 0.07], [x1, top - 0.07]],
    [[x0 - 0.08, top], [x0 - 0.08, top - 0.07]],
    [[x0, top - 0.07], [x0, FLOOR]],
    [[x0 + 0.12, top - 0.26], [x1, top - 0.26]],
  ]
  const sponge: V2[] = [[SPONGE[0] - 0.16, SPONGE[1]], [SPONGE[0] - 0.16, SPONGE[1] + 0.1], [SPONGE[0] + 0.16, SPONGE[1] + 0.1], [SPONGE[0] + 0.16, SPONGE[1]]]
  const can: V2[] = [[CAN_AT[0] - 0.07, CAN_AT[1]], [CAN_AT[0] - 0.07, CAN_AT[1] + 0.27], [CAN_AT[0] + 0.07, CAN_AT[1] + 0.27], [CAN_AT[0] + 0.07, CAN_AT[1]]]
  const you: V2[][] = [circlePts([YOU_X, FLOOR + 0.02], 0.2, 36).map(([px, py]) => [px, FLOOR + (py - FLOOR) * 0.28] as V2)]
  return { counter, floor: [[-4.1, FLOOR], [4.1, FLOOR]], sponge, can, you }
}
