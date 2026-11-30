/**
 * DreamZero reel geometry. Two spaces:
 *   1. the robot's picture: a top view of the table, (u, v) in [-1, 1]^2 with u to the right and v
 *      away from the robot. A shoe with a lace bow, two parallel grippers whose forearms come in
 *      from the robot's side. The task (untie the shoelace, c28) is one parameter, tau in [0, 1].
 *   2. the tower of time: each picture lies flat at its moment, height = time, so a stack of frames
 *      is a block of space and time and a gripper's path through it is a worldline.
 * Everything here is drawn to explain. None of it is the paper's data, footage or figures.
 */

export type V2 = [number, number]
export type V3 = [number, number, number]
export type P2 = [number, number]

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp2 = (a: V2, b: V2, u: number): V2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
export const smooth = (x: number) => {
  const k = clamp01(x)
  return k * k * (3 - 2 * k)
}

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

// ----- clocks (c7, c8, c9) --------------------------------------------------------------------------
/** One chunk: 1.6 s of video at 5 frames per second and 48 actions per arm at 30 Hz (AgiBot G1). */
export const CHUNK_S = 1.6
export const FRAMES = 8
export const ACTIONS = 48
/** Task progress over predicted time: the drawn untying takes two chunks from the opening state
 * (grippers just short of the loops): the first chunk grasps and starts pulling, the second pulls through. */
export const TAU0 = 0.25
export const tauAt = (sec: number) => clamp01(TAU0 + (sec * (1 - TAU0)) / (2 * CHUNK_S))

// ----- the scene in the picture -------------------------------------------------------------------
export type Kind = 'shoe' | 'lace' | 'bow' | 'grip' | 'arm'
/** `side` marks a gripper's strokes (L or R), so a lifted gripper can be drawn above the table. */
export type Stroke = { kind: Kind; pts: V2[]; closed?: boolean; side?: 'L' | 'R' }

function smoothClosed(pts: V2[], n = 10): V2[] {
  const out: V2[] = []
  const N = pts.length
  for (let i = 0; i < N; i++) {
    const p0 = pts[(i - 1 + N) % N]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % N]
    const p3 = pts[(i + 2) % N]
    for (let s = 0; s < n; s++) {
      const t = s / n
      const t2 = t * t
      const t3 = t2 * t
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3)
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])])
    }
  }
  return out
}
const ellipse = (c: V2, rx: number, ry: number, n = 28, rot = 0): V2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n
    const x = rx * Math.cos(a)
    const y = ry * Math.sin(a)
    return [c[0] + x * Math.cos(rot) - y * Math.sin(rot), c[1] + x * Math.sin(rot) + y * Math.cos(rot)] as V2
  })

/** A sneaker seen from above, toe away from the robot (v up), heel toward it. */
const SOLE: V2[] = smoothClosed([
  [0.0, 0.74], [0.17, 0.68], [0.25, 0.48], [0.27, 0.22], [0.24, -0.02], [0.22, -0.26], [0.24, -0.46], [0.18, -0.62],
  [0.0, -0.68], [-0.18, -0.62], [-0.24, -0.46], [-0.22, -0.26], [-0.22, -0.02], [-0.25, 0.22], [-0.24, 0.48], [-0.15, 0.68],
])
const UPPER: V2[] = smoothClosed([
  [0.0, 0.62], [0.13, 0.56], [0.19, 0.38], [0.2, 0.16], [0.18, -0.06], [0.17, -0.3], [0.15, -0.5], [0.0, -0.57],
  [-0.15, -0.5], [-0.17, -0.3], [-0.17, -0.06], [-0.18, 0.16], [-0.18, 0.38], [-0.12, 0.56],
])
const COLLAR: V2[] = ellipse([0, -0.4], 0.11, 0.12, 30)
const TONGUE: V2[] = [[-0.07, -0.29], [-0.08, 0.02], [-0.06, 0.32], [0.0, 0.36], [0.06, 0.32], [0.08, 0.02], [0.07, -0.29]]
/** Eyelets, from the top pair (by the collar) toward the toe. */
export const EYELETS: V2[][] = [0, 1, 2, 3, 4].map((i) => {
  const v = -0.2 + i * 0.12
  return [[-0.115, v], [0.115, v]] as V2[]
})
export const KNOT: V2 = [0, -0.235]
const LOOP_W = 0.085

// ----- the task: untie the shoelace (c28): grasp the two loops, pull outward ----------------------
export type Task = {
  gL: V2 // point between the left gripper's fingertips
  gR: V2
  openL: number // 0 closed .. 1 wide
  openR: number
  s: number // untie progress: 0 bow tied .. 1 loops pulled through
  shoe: { dx: number; dy: number; k: number } // the baseline's grasp moves the shoe (problem beat)
  lift: number // height above the table of the shoe and the right gripper (world units; problem beat)
}
const START_L: V2 = [-0.86, 0.12]
const START_R: V2 = [0.86, 0.12]
const LOOP_L: V2 = [-0.37, -0.21]
const LOOP_R: V2 = [0.37, -0.21]
const PULL_L: V2 = [-0.72, -0.14]
const PULL_R: V2 = [0.72, -0.14]

export function taskAt(tau: number): Task {
  const a = smooth(tau / 0.3)
  const close = smooth((tau - 0.3) / 0.1)
  const s = smooth((tau - 0.4) / 0.45)
  const gL = tau < 0.4 ? lerp2(START_L, LOOP_L, a) : lerp2(LOOP_L, PULL_L, s)
  const gR = tau < 0.4 ? lerp2(START_R, LOOP_R, a) : lerp2(LOOP_R, PULL_R, s)
  return { gL, gR, openL: 1 - 0.8 * close, openR: 1 - 0.8 * close, s, shoe: { dx: 0, dy: 0, k: 1 }, lift: 0 }
}

/** The baseline's habit (c14): the right gripper reaches the shoe's side, closes on it and lifts it. */
export const GRASP_AT: V2 = [0.3, 0.14]
export function habitAt(base: Task, u: number): Task {
  const reach = smooth(u / 0.62)
  const close = smooth((u - 0.6) / 0.14)
  const lift = smooth((u - 0.74) / 0.26)
  const gR = lerp2(base.gR, GRASP_AT, reach)
  return {
    ...base,
    gR: [gR[0] + 0.05 * lift, gR[1] + 0.03 * lift],
    openR: base.openR - (base.openR - 0.42) * close,
    shoe: { dx: 0.05 * lift, dy: 0.03 * lift, k: 1 },
    lift: 0.42 * lift,
  }
}

// gripper from above: its axis points from the robot's shoulder (off the picture) to the fingertips
const SHOULDER_L: V2 = [-1.25, -1.15]
const SHOULDER_R: V2 = [1.25, -1.15]
function gripper(g: V2, shoulder: V2, open: number, out: Stroke[], side: 'L' | 'R') {
  const ax = norm2([g[0] - shoulder[0], g[1] - shoulder[1]])
  const nx: V2 = [-ax[1], ax[0]]
  const S = 1.25 // drawn a little larger than life so the grasp reads on a phone
  const P = (along: number, across: number): V2 => [g[0] + ax[0] * along * S + nx[0] * across * S, g[1] + ax[1] * along * S + nx[1] * across * S]
  const rect = (a0: number, a1: number, c0: number, c1: number): V2[] => [P(a0, c0), P(a1, c0), P(a1, c1), P(a0, c1)]
  const gap = 0.016 + 0.05 * open
  const push = (st: Stroke) => out.push({ ...st, side })
  // fingers
  push({ kind: 'grip', pts: rect(-0.07, 0.035, gap, gap + 0.02), closed: true })
  push({ kind: 'grip', pts: rect(-0.07, 0.035, -gap - 0.02, -gap), closed: true })
  // palm
  push({ kind: 'grip', pts: rect(-0.11, -0.07, -0.088, 0.088), closed: true })
  // wrist and forearm to the shoulder
  push({ kind: 'arm', pts: rect(-0.2, -0.11, -0.045, 0.045), closed: true })
  const back = Math.hypot(g[0] - shoulder[0], g[1] - shoulder[1]) / S
  push({ kind: 'arm', pts: [P(-0.2, 0.05), P(-back, 0.075)] })
  push({ kind: 'arm', pts: [P(-0.2, -0.05), P(-back, -0.075)] })
  push({ kind: 'arm', pts: [P(-0.2, 0), P(-back, 0)] })
}
function norm2(a: V2): V2 {
  const d = Math.hypot(a[0], a[1]) || 1
  return [a[0] / d, a[1] / d]
}

/** A bow loop from the knot to its tip, half-width w. As the loop is pulled through (w -> 0) its two
 * sides close into one lace that sags a little toward the robot, held at the tip by the gripper. */
function loop(k: V2, tip: V2, w: number): V2[] {
  const d: V2 = [tip[0] - k[0], tip[1] - k[1]]
  const L = Math.hypot(d[0], d[1]) || 1
  let n: V2 = [-d[1] / L, d[0] / L]
  if (n[1] > 0) n = [-n[0], -n[1]]
  const bend = 0.07 * Math.pow(clamp01(1 - w / LOOP_W), 1.5)
  const up: V2[] = []
  const dn: V2[] = []
  const N = 18
  for (let i = 0; i <= N; i++) {
    const a = i / N
    const h = w * Math.pow(Math.sin(Math.PI * Math.min(a, 0.999)), 0.55) * (1 + 0.25 * a)
    const sag = bend * Math.sin(Math.PI * a)
    const c: V2 = [k[0] + d[0] * a + n[0] * sag, k[1] + d[1] * a + n[1] * sag]
    up.push([c[0] + n[0] * h, c[1] + n[1] * h])
    dn.push([c[0] - n[0] * h, c[1] - n[1] * h])
  }
  return w < 0.004 ? up : [...up, ...dn.reverse()]
}

/** Moving parts only: the bow and the grippers (what changes from frame to frame). */
export function movingStrokes(t: Task): Stroke[] {
  const out: Stroke[] = []
  const tr = shoeXform(t)
  const K = tr(KNOT)
  const w = LOOP_W * Math.pow(1 - t.s, 0.9)
  // loop tips: free before the grasp, then held by the grippers
  const held = t.openL < 0.5
  const tipL = held || t.s > 0 ? t.gL : tr(LOOP_L)
  const tipR = held || t.s > 0 ? t.gR : tr(LOOP_R)
  out.push({ kind: 'bow', pts: loop(K, tipL, w), closed: w >= 0.004 })
  out.push({ kind: 'bow', pts: loop(K, tipR, w), closed: w >= 0.004 })
  // knot and tails (the tails draw into the knot as the loops pull through)
  const r = 0.03 * (1 - 0.85 * t.s)
  if (r > 0.006) out.push({ kind: 'bow', pts: ellipse(K, r * 1.25, r, 16), closed: true })
  const tail = 1 - t.s
  if (tail > 0.02) {
    out.push({ kind: 'bow', pts: [K, tr([-0.07, -0.33]), tr([-0.1 - 0.05 * tail, -0.33 - 0.12 * tail])].map((p, i) => (i === 0 ? p : lerp2(K, p, tail))) })
    out.push({ kind: 'bow', pts: [K, tr([0.07, -0.34]), tr([0.12 + 0.04 * tail, -0.34 - 0.1 * tail])].map((p, i) => (i === 0 ? p : lerp2(K, p, tail))) })
  }
  gripper(t.gL, SHOULDER_L, t.openL, out, 'L')
  gripper(t.gR, SHOULDER_R, t.openR, out, 'R')
  return clipAll(out)
}

const shoeXform = (t: Task) => (p: V2): V2 => [p[0] * t.shoe.k + t.shoe.dx, (p[1] - 0.05) * t.shoe.k + 0.05 + t.shoe.dy]

/** The still parts: the shoe, its lacing and the lace from the top eyelets to the knot. */
export function stillStrokes(t: Task): Stroke[] {
  const tr = shoeXform(t)
  const out: Stroke[] = [
    { kind: 'shoe', pts: SOLE.map(tr), closed: true },
    { kind: 'shoe', pts: UPPER.map(tr), closed: true },
    { kind: 'shoe', pts: COLLAR.map(tr), closed: true },
    { kind: 'shoe', pts: TONGUE.map(tr) },
  ]
  for (const pair of EYELETS) for (const e of pair) out.push({ kind: 'shoe', pts: ellipse(e, 0.018, 0.018, 10).map(tr), closed: true })
  // crisscross lacing
  for (let i = 0; i < EYELETS.length - 1; i++) {
    out.push({ kind: 'lace', pts: [tr(EYELETS[i][0]), tr(EYELETS[i + 1][1])] })
    out.push({ kind: 'lace', pts: [tr(EYELETS[i][1]), tr(EYELETS[i + 1][0])] })
  }
  out.push({ kind: 'lace', pts: [tr(EYELETS[4][0]), tr(EYELETS[4][1])] })
  out.push({ kind: 'lace', pts: [tr(EYELETS[0][0]), tr(KNOT)] })
  out.push({ kind: 'lace', pts: [tr(EYELETS[0][1]), tr(KNOT)] })
  return clipAll(out)
}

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
function clipAll(strokes: Stroke[]): Stroke[] {
  const out: Stroke[] = []
  for (const st of strokes) {
    const pts = st.closed ? [...st.pts, st.pts[0]] : st.pts
    const inside = pts.every((p) => Math.abs(p[0]) <= 1 && Math.abs(p[1]) <= 1)
    if (inside) {
      out.push(st)
      continue
    }
    let cur: V2[] = []
    for (let i = 0; i < pts.length - 1; i++) {
      const c = clip(pts[i], pts[i + 1])
      if (!c) {
        if (cur.length > 1) out.push({ kind: st.kind, side: st.side, pts: cur })
        cur = []
        continue
      }
      if (cur.length === 0) cur.push(c[0])
      cur.push(c[1])
      if (Math.abs(c[1][0] - pts[i + 1][0]) > 1e-6 || Math.abs(c[1][1] - pts[i + 1][1]) > 1e-6) {
        out.push({ kind: st.kind, side: st.side, pts: cur })
        cur = []
      }
    }
    if (cur.length > 1) out.push({ kind: st.kind, side: st.side, pts: cur })
  }
  return out
}

/** Resample a polyline at a spacing (picture units); used to give noise something to move. */
export function resample(pts: V2[], spacing: number, closed = false): V2[] {
  const src = closed ? [...pts, pts[0]] : pts
  const out: V2[] = [src[0]]
  let carry = 0
  for (let i = 0; i < src.length - 1; i++) {
    const a = src[i]
    const b = src[i + 1]
    const L = Math.hypot(b[0] - a[0], b[1] - a[1])
    let s = spacing - carry
    while (s < L) {
      out.push([a[0] + ((b[0] - a[0]) * s) / L, a[1] + ((b[1] - a[1]) * s) / L])
      s += spacing
    }
    carry = L - (s - spacing)
  }
  out.push(src[src.length - 1])
  return out
}

// ----- the tower of time ------------------------------------------------------------------------------
/** World units per second of time (height), and the half-size of a picture lying flat. */
export const RISE = 2.6
export const HALF = 1.6
/** A picture point at height y: u to +x, v away from the viewer (-z). */
export const onSheet = (uv: V2, y: number): V3 => [uv[0] * HALF, y, -uv[1] * HALF]
export const sheetCorners = (y: number, k = 1): V3[] => [onSheet([-k, -k], y), onSheet([k, -k], y), onSheet([k, k], y), onSheet([-k, k], y)]

// ----- camera ---------------------------------------------------------------------------------------------
export type Pose = { pos: V3; target: V3; fov: number }
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u) })
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3): V3 => {
  const d = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / d, a[1] / d, a[2] / d]
}
export type Proj = { px: (p: V3) => P2; depth: (p: V3) => number }
/** Perspective projection of world points to frame pixels (1080 x 1920). */
export function projector(p: Pose, w = 1080, h = 1920): Proj {
  const f = norm(sub(p.target, p.pos))
  const r = norm(cross(f, [0, 1, 0]))
  const u = cross(r, f)
  const F = h / 2 / Math.tan((p.fov * Math.PI) / 360)
  return {
    px: (q: V3): P2 => {
      const d = sub(q, p.pos)
      const z = Math.max(0.05, dot(d, f))
      return [w / 2 + (F * dot(d, r)) / z, h / 2 - (F * dot(d, u)) / z]
    },
    depth: (q: V3) => dot(sub(q, p.pos), f),
  }
}

// ----- the reported result (Fig. 9, AgiBot G1 unseen tasks; claims c20, c21, c27) ------------------------
export const FIG9 = {
  dreamzero: 0.395,
  pi05Pretrained: 0.163,
  scratch: { groot: 0.007, pi05: 0 },
  untie: { dreamzero: 0.281, pi05: 0.094 },
} as const
