/**
 * GR00T N1 reel geometry. The world is a floor of film: strips of video lying in parallel lanes and
 * running away from the camera, each frame a small line drawing of a hand or a robot at work, and in
 * every gap between two frames a slot for the action that joins them (empty, recorded, inferred).
 * Beyond the far edge of the archive lie the humanoid's own short strip of demonstrations, one ring
 * per body (the per-embodiment encoders) and the humanoid. Everything is deterministic; Reel.tsx
 * animates it, world.tsx draws it, styleframes.tsx poses it.
 *
 * Axes: the floor is y = 0, lanes run along z (far is -z), x is across. Inside a frame, (u, v) are
 * picture coordinates: u across 0..ASPECT, v up 0..1, where 'up' in the picture is far on the floor.
 */
import * as THREE from 'three'

export type V2 = [number, number]
export type V3 = [number, number, number]
export type Rgb = [number, number, number]

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp2 = (a: V2, b: V2, u: number): V2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
export const smooth = (x: number) => {
  const u = clamp01(x)
  return u * u * (3 - 2 * u)
}

/** Deterministic hash in [0, 1). */
export function hash(a: number, b = 0, c = 0): number {
  let h = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1) ^ Math.imul(c | 0, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// ----- film ----------------------------------------------------------------------------------------------
export const FW = 1.0 // frame width (x)
export const FD = 0.75 // frame depth (z): 4:3 pictures
export const GAP = 0.34 // the gap between frames, where the action slot sits
export const PITCH = FD + GAP
export const MARGIN = 0.12 // film margin with sprocket holes on each side
export const LANE = 1.5 // lane spacing
export const ASPECT = FW / FD
export const LANES = 10 // lanes -LANES..LANES
export const Z_FAR = -11.6 // the far edge of the archive
export const J_NEAR = 7 // nearest frame index
/** Frame j's centre along z; frames j = -1 and j = 0 of lane 0 are the hero pair, their gap at z = 0. */
export const zOf = (j: number) => (j + 0.5) * PITCH
export const J_FAR = Math.ceil(Z_FAR / PITCH - 0.5) + 1

export type Source = 'human' | 'arm' | 'humanoid'
export type Subject = 'hand' | 'gripper' | 'robothand'
export type Obj = 'apple' | 'cup' | 'block' | 'bottle'
/** A clip's motion: the object's picture position at the clip's first frame and per frame step. */
export type Motion = { kind: number; from: V2; step: V2; lift: number; turn: number }

export type Frame = { lane: number; j: number; clip: number; k: number; n: number; c: V3; source: Source; subject: Subject; obj: Obj; motion: Motion; slotAfter: boolean }
export type Clip = { id: number; lane: number; j0: number; n: number; source: Source; motion: Motion; obj: Obj }

const SUBJECT: Record<Source, Subject> = { human: 'hand', arm: 'gripper', humanoid: 'robothand' }
const OBJS: Obj[] = ['apple', 'cup', 'block', 'bottle']

/**
 * Motion kinds (the drawn latent action follows the kind, so the same move gives the same code in
 * any body, as Fig. 4 retrieves): 0 carry left, 1 carry right, 2 lift, 3 set down, 4 pour.
 */
export const KINDS = 5
function motionFor(seed: number): Motion {
  const r = (i: number) => hash(seed, i, 77)
  const kind = Math.floor(r(1) * KINDS)
  const y = 0.42 + 0.1 * r(2)
  switch (kind) {
    case 0:
      return { kind, from: [1.02 + 0.1 * r(3), y], step: [-0.2 - 0.06 * r(4), 0.015], lift: 0.05, turn: 0 }
    case 1:
      return { kind, from: [0.32 + 0.08 * r(3), y], step: [0.2 + 0.05 * r(4), -0.01], lift: 0.05, turn: 0 }
    case 2:
      return { kind, from: [0.64 + 0.12 * r(3), 0.34], step: [-0.02, 0.09], lift: 0, turn: 0 }
    case 3:
      return { kind, from: [0.6 + 0.12 * r(3), 0.66], step: [0.02, -0.09], lift: 0, turn: 0 }
    default:
      return { kind, from: [0.7 + 0.08 * r(3), y + 0.05], step: [-0.03, 0.02], lift: 0, turn: 0.32 }
  }
}

/** The hero move: carry an apple to the left (Fig. 4's first latent action is a right arm moving left). */
export const HERO_MOTION: Motion = { kind: 0, from: [1.34, 0.4], step: [-0.42, 0.035], lift: 0, turn: 0 }
export const HERO_LANE = 0
export const GRIP_LANE = 1 // the robot arm strip slides in over this lane in the core
/** The hero clip: four frames j = -2..1; the pair is j = -1 (k = 1, frame t) and j = 0 (k = 2, t + H). */
export const HERO_J0 = -2
export const PAIR_K = 1

function buildArchive() {
  const frames: Frame[] = []
  const clips: Clip[] = []
  for (let lane = -LANES; lane <= LANES; lane++) {
    const x = lane * LANE
    let j = J_FAR
    let first = true
    while (j <= J_NEAR) {
      let n = first ? 1 + Math.floor(hash(lane, 5, 1) * 4) : 3 + Math.floor(hash(lane, j, 2) * 4)
      first = false
      const hero = lane === HERO_LANE
      if (hero && j < HERO_J0 && j + n > HERO_J0) n = HERO_J0 - j
      if (hero && j === HERO_J0) n = 4
      n = Math.min(n, J_NEAR - j + 1)
      const seed = 1000 * (lane + 20) + j
      const motion = hero && j === HERO_J0 ? HERO_MOTION : motionFor(seed)
      const obj: Obj = hero && j === HERO_J0 ? 'apple' : OBJS[Math.floor(hash(seed, 9) * OBJS.length)]
      const clip: Clip = { id: clips.length, lane, j0: j, n, source: 'human', motion, obj }
      clips.push(clip)
      for (let k = 0; k < n; k++) frames.push({ lane, j: j + k, clip: clip.id, k, n, c: [x, 0, zOf(j + k)], source: 'human', subject: 'hand', obj, motion, slotAfter: k < n - 1 })
      j += n
    }
  }
  return { frames, clips }
}
export const ARCHIVE = buildArchive()
export const HERO_CLIP = ARCHIVE.clips.find((c) => c.lane === HERO_LANE && c.j0 === HERO_J0)!
export const frameAt = (lane: number, j: number) => ARCHIVE.frames.find((f) => f.lane === lane && f.j === j)!

/** The robot arm strip (another robot's demonstrations, recorded actions): the same move as the hand. */
export const GRIP_FRAMES: Frame[] = (() => {
  const out: Frame[] = []
  const x = GRIP_LANE * LANE
  // the pair sits level with the hero pair; the rest of the strip is a run of other clips
  let j = J_FAR
  let id = 900
  while (j <= J_NEAR) {
    const hero = j === HERO_J0
    let n = hero ? 4 : 3 + Math.floor(hash(77, j, 3) * 3)
    if (!hero && j < HERO_J0 && j + n > HERO_J0) n = HERO_J0 - j
    n = Math.min(n, J_NEAR - j + 1)
    const motion = hero ? HERO_MOTION : motionFor(5000 + j)
    const obj: Obj = hero ? 'apple' : OBJS[Math.floor(hash(5000 + j, 9) * OBJS.length)]
    for (let k = 0; k < n; k++) out.push({ lane: GRIP_LANE, j: j + k, clip: id, k, n, c: [x, 0, zOf(j + k)], source: 'arm', subject: 'gripper', obj, motion, slotAfter: k < n - 1 })
    id++
    j += n
  }
  return out
})()

/**
 * The humanoid's own demonstrations: one short strip lying across the far edge of the archive, at the
 * humanoid's feet (three frames, two recorded actions). Its film runs along x.
 */
export const HUMANOID_Z = -11.85
/** Its gaps are wider than the archive's, so the recorded actions lie the same way as everywhere else. */
export const HGAP = 0.74
export const HUMANOID_FRAMES: Frame[] = [0, 1, 2].map((k) => {
  const motion: Motion = { kind: 2, from: [0.66, 0.34], step: [-0.04, 0.11], lift: 0, turn: 0 }
  return { lane: 0, j: 100 + k, clip: 990, k, n: 3, c: [(k - 1) * (FW + HGAP), 0, HUMANOID_Z] as V3, source: 'humanoid', subject: 'robothand', obj: 'cup', motion, slotAfter: k < 2 }
})
/** The gap after a crosswise humanoid frame (between k and k + 1). */
export const humanoidGap = (k: number): V3 => [(k + 0.5) * (FW + HGAP) - (FW + HGAP), 0, HUMANOID_Z]

/** Frame-local (u, v) to world on the floor, for a frame centred at c, scaled about its centre. */
export function frameToWorld(c: V3, scale = 1, dz = 0): (p: V2) => V3 {
  return ([u, v]) => [c[0] + (u / ASPECT - 0.5) * FW * scale, c[1], c[2] + dz - (v - 0.5) * FD * scale]
}
/** The z of the gap after frame j (between j and j + 1). */
export const gapZ = (j: number) => zOf(j) + PITCH / 2

// ----- drawn subjects (picture-local polylines, object centre at the origin, units of picture height) ------
export type Poly = { pts: V2[]; part: 'subject' | 'object' | 'detail' | 'table' }

const bez = (a: V2, b: V2, c: V2, n = 8): V2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    return [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1]] as V2
  })
const cub = (a: V2, b: V2, c: V2, d: V2, n = 10): V2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const s = 1 - t
    return [s * s * s * a[0] + 3 * s * s * t * b[0] + 3 * s * t * t * c[0] + t * t * t * d[0], s * s * s * a[1] + 3 * s * s * t * b[1] + 3 * s * t * t * c[1] + t * t * t * d[1]] as V2
  })
const arc = (c: V2, rx: number, ry: number, a0: number, a1: number, n = 18): V2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [c[0] + rx * Math.cos(a), c[1] + ry * Math.sin(a)] as V2
  })
const join = (...parts: V2[][]): V2[] => parts.reduce<V2[]>((acc, p, i) => acc.concat(i === 0 ? p : p.slice(1)), [])
const R = 0.085 // object scale

/** The object, centred at the origin. */
function objectPolys(obj: Obj): Poly[] {
  switch (obj) {
    case 'apple':
      return [
        { pts: join(arc([0, 0], R, R * 0.95, Math.PI * 0.56, Math.PI * 2.44, 30)), part: 'object' },
        { pts: bez([-0.022, R * 0.86], [0, R * 0.7], [0.022, R * 0.86], 5), part: 'object' },
        { pts: bez([0.0, R * 0.78], [0.004, R * 1.15], [0.022, R * 1.38], 5), part: 'detail' },
        { pts: join(bez([0.012, R * 1.12], [0.05, R * 1.42], [0.08, R * 1.2], 5), bez([0.08, R * 1.2], [0.045, R * 1.02], [0.012, R * 1.12], 5)), part: 'detail' },
      ]
    case 'cup':
      return [
        { pts: [[-R, R * 1.15], [-R * 0.8, -R * 1.1], [R * 0.8, -R * 1.1], [R, R * 1.15]], part: 'object' },
        { pts: arc([0, R * 1.15], R, R * 0.22, 0, Math.PI * 2, 24), part: 'object' },
      ]
    case 'block':
      return [
        { pts: [[-R, -R], [R, -R], [R, R * 0.8], [-R, R * 0.8], [-R, -R]], part: 'object' },
        { pts: [[-R, R * 0.8], [-R * 0.55, R * 1.2], [R * 1.45, R * 1.2], [R, R * 0.8]], part: 'object' },
        { pts: [[R * 1.45, R * 1.2], [R * 1.45, -R * 0.6], [R, -R]], part: 'object' },
      ]
    case 'bottle':
      return [
        { pts: [[-R * 0.38, R * 2.1], [-R * 0.38, R * 1.7], [-R * 0.7, R * 1.25], [-R * 0.7, -R * 1.3], [R * 0.7, -R * 1.3], [R * 0.7, R * 1.25], [R * 0.38, R * 1.7], [R * 0.38, R * 2.1], [-R * 0.38, R * 2.1]], part: 'object' },
        { pts: [[-R * 0.7, R * 0.2], [R * 0.7, R * 0.2]], part: 'detail' },
      ]
  }
}

/** A human hand pinching the object from the right, seen from the side; the forearm leaves to the right. */
function handPolys(): Poly[] {
  const ox = R * 0.92 // contact on the object's right side
  return [
    // index finger: tip on the object's upper right, back to the knuckle
    { pts: join(cub([ox, 0.034], [0.11, 0.07], [0.17, 0.092], [0.25, 0.1], 10)), part: 'subject' },
    { pts: join(cub([ox + 0.004, 0.012], [0.12, 0.032], [0.17, 0.05], [0.235, 0.058], 10)), part: 'subject' },
    { pts: arc([ox + 0.002, 0.023], 0.011, 0.012, Math.PI * 0.5, Math.PI * 1.5, 6), part: 'subject' },
    // thumb: tip on the object's lower right, back to its base
    { pts: join(cub([ox - 0.004, -0.032], [0.11, -0.03], [0.16, -0.02], [0.23, 0.002], 10)), part: 'subject' },
    { pts: join(cub([ox, -0.056], [0.12, -0.064], [0.18, -0.062], [0.255, -0.04], 10)), part: 'subject' },
    { pts: arc([ox - 0.002, -0.044], 0.011, 0.012, Math.PI * 0.5, Math.PI * 1.5, 6), part: 'subject' },
    // curled middle, ring and little fingers, folded into the palm between index and thumb
    { pts: join(cub([0.235, 0.058], [0.17, 0.05], [0.165, 0.018], [0.215, 0.012], 10)), part: 'detail' },
    { pts: join(cub([0.24, 0.036], [0.19, 0.03], [0.188, 0.0], [0.232, -0.004], 8)), part: 'detail' },
    // back of the hand to the wrist; palm heel to the wrist
    { pts: join(cub([0.25, 0.1], [0.31, 0.112], [0.37, 0.098], [0.42, 0.07], 10)), part: 'subject' },
    { pts: join(cub([0.255, -0.04], [0.3, -0.05], [0.36, -0.05], [0.41, -0.038], 10)), part: 'subject' },
    // knuckle line
    { pts: bez([0.25, 0.1], [0.262, 0.08], [0.255, 0.056], 4), part: 'detail' },
    // forearm, out of the picture
    { pts: [[0.42, 0.07], [0.62, 0.03], [0.9, -0.04]], part: 'subject' },
    { pts: [[0.41, -0.038], [0.6, -0.085], [0.86, -0.16]], part: 'subject' },
  ]
}

/** A parallel-jaw gripper closed on the object from above; its arm leaves to the upper right. */
function gripperPolys(): Poly[] {
  const w = R + 0.018
  const box = (x0: number, y0: number, x1: number, y1: number): V2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]
  return [
    { pts: box(-w - 0.026, -0.05, -w, 0.1), part: 'subject' },
    { pts: box(w, -0.05, w + 0.026, 0.1), part: 'subject' },
    { pts: [[-w, 0.02], [-w + 0.008, 0.02]], part: 'detail' },
    { pts: [[w - 0.008, 0.02], [w, 0.02]], part: 'detail' },
    { pts: box(-w - 0.04, 0.1, w + 0.04, 0.142), part: 'subject' },
    { pts: box(-0.036, 0.142, 0.036, 0.19), part: 'subject' },
    { pts: arc([0, 0.215], 0.03, 0.03, 0, Math.PI * 2, 16), part: 'subject' },
    { pts: [[0.022, 0.236], [0.2, 0.39], [0.5, 0.62]], part: 'subject' },
    { pts: [[-0.012, 0.24], [0.16, 0.42], [0.44, 0.68]], part: 'subject' },
    { pts: arc([0.2, 0.405], 0.024, 0.024, 0, Math.PI * 2, 12), part: 'detail' },
  ]
}

/** A dexterous robot hand (a humanoid's), pinching from the right: straight links, round joints. */
function robotHandPolys(): Poly[] {
  const ox = R * 0.95
  const P: Poly[] = []
  // index: two links
  P.push({ pts: [[ox, 0.03], [0.14, 0.064], [0.215, 0.084]], part: 'subject' })
  P.push({ pts: [[ox + 0.004, 0.006], [0.14, 0.036], [0.215, 0.054]], part: 'subject' })
  P.push({ pts: arc([0.14, 0.05], 0.012, 0.012, 0, Math.PI * 2, 10), part: 'detail' })
  // thumb
  P.push({ pts: [[ox - 0.004, -0.03], [0.14, -0.04], [0.2, -0.016]], part: 'subject' })
  P.push({ pts: [[ox, -0.056], [0.14, -0.068], [0.215, -0.046]], part: 'subject' })
  P.push({ pts: arc([0.14, -0.054], 0.012, 0.012, 0, Math.PI * 2, 10), part: 'detail' })
  // palm block
  P.push({ pts: [[0.215, 0.1], [0.33, 0.1], [0.33, -0.07], [0.215, -0.07], [0.215, 0.1]], part: 'subject' })
  P.push({ pts: [[0.215, 0.02], [0.17, 0.02], [0.17, 0.0], [0.215, 0.0]], part: 'detail' })
  // wrist flange and forearm link
  P.push({ pts: [[0.33, 0.07], [0.36, 0.07], [0.36, -0.045], [0.33, -0.045]], part: 'subject' })
  P.push({ pts: [[0.36, 0.055], [0.62, -0.02], [0.92, -0.1]], part: 'subject' })
  P.push({ pts: [[0.36, -0.032], [0.6, -0.1], [0.88, -0.19]], part: 'subject' })
  P.push({ pts: arc([0.275, 0.015], 0.02, 0.02, 0, Math.PI * 2, 12), part: 'detail' })
  return P
}

/** The object's picture position and tilt at frame k of a clip. */
export function poseAt(m: Motion, k: number): { at: V2; turn: number } {
  const at: V2 = [m.from[0] + m.step[0] * k, m.from[1] + m.step[1] * k + m.lift * Math.sin(Math.PI * Math.min(1, k / 3))]
  return { at, turn: m.turn * k }
}
const TABLE_V = 0.2
/** The drawn subjects' size inside a frame. */
export const SUBJECT_SCALE = 1.42

/** Everything drawn inside one frame: the table edge, the object, the holder, posed for frame k. */
export function subjectPolys(subject: Subject, obj: Obj, m: Motion, k: number): Poly[] {
  const { at, turn } = poseAt(m, k)
  const holder = subject === 'hand' ? handPolys() : subject === 'gripper' ? gripperPolys() : robotHandPolys()
  const c = Math.cos(turn)
  const s = Math.sin(turn)
  const T = ([x0, y0]: V2): V2 => {
    const x = x0 * SUBJECT_SCALE
    const y = y0 * SUBJECT_SCALE
    return [at[0] + x * c - y * s, at[1] + x * s + y * c]
  }
  const out: Poly[] = [{ pts: [[0.06, TABLE_V], [ASPECT - 0.06, TABLE_V]], part: 'table' }]
  for (const p of objectPolys(obj)) out.push({ ...p, pts: p.pts.map(T) })
  for (const p of holder) out.push({ ...p, pts: p.pts.map(T) })
  return out
}

/** Points that correspond between two frames of a clip (the same samples of the same polylines). */
export function keyPoints(subject: Subject, obj: Obj, m: Motion, k: number): V2[] {
  const out: V2[] = []
  subjectPolys(subject, obj, m, k).forEach((p, i) => {
    if (p.part === 'table' || p.part === 'detail') return
    const step = Math.max(2, Math.floor(p.pts.length / 3))
    for (let j = 0; j < p.pts.length; j += step) if (inside(p.pts[j])) out.push(p.pts[j])
    void i
  })
  return out
}
const inside = ([u, v]: V2) => u > 0.03 && u < ASPECT - 0.03 && v > 0.03 && v < 0.97

/** Liang-Barsky clip of segment ab to the picture (0..ASPECT, 0..1) with a margin. */
export function clipSeg(a: V2, b: V2, m = 0.025): [V2, V2] | null {
  let t0 = 0
  let t1 = 1
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const edges: [number, number][] = [[-dx, a[0] - m], [dx, ASPECT - m - a[0]], [-dy, a[1] - m], [dy, 1 - m - a[1]]]
  for (const [p, q] of edges) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return null
      continue
    }
    const r = q / p
    if (p < 0) {
      if (r > t1) return null
      if (r > t0) t0 = r
    } else {
      if (r < t0) return null
      if (r < t1) t1 = r
    }
  }
  return [[a[0] + t0 * dx, a[1] + t0 * dy], [a[0] + t1 * dx, a[1] + t1 * dy]]
}

// ----- the action slot glyphs ---------------------------------------------------------------------------
export const BARS = 9
/**
 * A latent action, drawn as a signed vector of BARS values. It depends on the motion kind plus some
 * per-clip variation, so a hand and a gripper making the same move get similar codes (Fig. 4 retrieves
 * similar latent actions across embodiments, not identical ones).
 * The count and values are drawn, not the paper's latent dimension.
 */
export function latentCode(kind: number, clip = -1, spread = 0.12): number[] {
  return Array.from({ length: BARS }, (_, i) => {
    const base = Math.sin(1.7 * i + 2.3 * kind) * 0.65 + Math.cos(0.9 * i * (kind + 1)) * 0.35
    const wob = clip >= 0 ? spread * (hash(clip, i, 4) - 0.5) : 0
    return Math.max(-1, Math.min(1, base + wob))
  })
}
/** A recorded motor command: unsigned values (joint targets), one set per robot step. */
export function recordedCode(seed: number): number[] {
  return Array.from({ length: BARS }, (_, i) => 0.25 + 0.75 * hash(seed, i, 8))
}

// ----- the far end: the humanoid and one ring per body (the per-embodiment encoders) -----------------------
export const HUMANOID_AT: V3 = [0, 0, -13.45]
export const HUMANOID_SCALE = 1.15
export const CHEST_Y = 1.42 * HUMANOID_SCALE
/** The point every ring feeds: the humanoid's chest (one model, one set of weights). */
export const CORE_PT: V3 = [0, CHEST_Y, HUMANOID_AT[2] + 0.06]
export const RING_R = 0.27
/** Video (the latent-action body), the humanoid, another robot arm: rings at chest height. */
export const RINGS: Record<'video' | 'humanoid' | 'arm', V3> = {
  video: [-1.12, CHEST_Y, HUMANOID_AT[2] + 0.35],
  humanoid: [0, CHEST_Y, HUMANOID_AT[2] + 0.45],
  arm: [1.12, CHEST_Y, HUMANOID_AT[2] + 0.35],
}

/** A cubic Bezier in 3D, sampled. */
export function cubic3(a: V3, b: V3, c: V3, d: V3, n = 24): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const s = 1 - t
    const w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]
    return [0, 1, 2].map((k) => w[0] * a[k] + w[1] * b[k] + w[2] * c[k] + w[3] * d[k]) as V3
  })
}

/** An action rising out of its gap, through its body's ring, into the humanoid's chest. */
export function risePath(g: V3, ring: V3): V3[] {
  const lift = 1.2 + 0.08 * Math.abs(g[2] - ring[2])
  const a = cubic3(g, [g[0], lift, g[2] - 0.4], [ring[0], ring[1] + 0.9, ring[2] + 1.6], ring, 22)
  const b = cubic3(ring, [ring[0], ring[1], ring[2] - 0.2], [lerp(ring[0], CORE_PT[0], 0.7), CORE_PT[1] + 0.1, CORE_PT[2] + 0.2], CORE_PT, 6)
  return a.concat(b.slice(1))
}

/** The humanoid, front view, in fine line (an original, generic figure): polylines in its own units. */
export function humanoidPolys(): V2[][] {
  const P: V2[][] = []
  const e = (c: V2, rx: number, ry: number, n = 24) => arc(c, rx, ry, 0, Math.PI * 2, n)
  // head and visor
  P.push(e([0, 1.83], 0.12, 0.145, 30))
  P.push(join(bez([-0.1, 1.84], [0, 1.88], [0.1, 1.84], 6), bez([0.1, 1.84], [0, 1.78], [-0.1, 1.84], 6)))
  P.push([[-0.045, 1.69], [-0.05, 1.62]])
  P.push([[0.045, 1.69], [0.05, 1.62]])
  // torso: shoulders, chest plate, waist
  P.push(join(cub([-0.3, 1.58], [-0.34, 1.4], [-0.25, 1.16], [-0.16, 1.02], 10), [[-0.16, 1.02], [0.16, 1.02]], cub([0.16, 1.02], [0.25, 1.16], [0.34, 1.4], [0.3, 1.58], 10), [[0.3, 1.58], [-0.3, 1.58]]))
  P.push(bez([-0.2, 1.36], [0, 1.3], [0.2, 1.36], 8))
  P.push([[-0.13, 1.02], [-0.15, 0.9], [0.15, 0.9], [0.13, 1.02]])
  // arms: shoulder joints, upper arms, elbows, forearms, hands
  for (const s of [-1, 1]) {
    P.push(e([s * 0.36, 1.52], 0.06, 0.06, 14))
    P.push([[s * 0.4, 1.47], [s * 0.45, 1.2], [s * 0.44, 1.12]])
    P.push([[s * 0.33, 1.47], [s * 0.38, 1.2], [s * 0.37, 1.12]])
    P.push(e([s * 0.405, 1.1], 0.042, 0.042, 12))
    P.push([[s * 0.44, 1.07], [s * 0.45, 0.82]])
    P.push([[s * 0.37, 1.07], [s * 0.39, 0.82]])
    P.push(join(bez([s * 0.39, 0.82], [s * 0.42, 0.7], [s * 0.45, 0.82], 6)))
    for (let f = 0; f < 3; f++) P.push([[s * (0.395 + 0.022 * f), 0.76], [s * (0.395 + 0.024 * f), 0.7]])
  }
  // pelvis and legs
  P.push([[-0.15, 0.9], [-0.17, 0.82], [0.17, 0.82], [0.15, 0.9]])
  for (const s of [-1, 1]) {
    P.push([[s * 0.17, 0.82], [s * 0.18, 0.47], [s * 0.17, 0.08]])
    P.push([[s * 0.05, 0.82], [s * 0.07, 0.47], [s * 0.07, 0.08]])
    P.push(e([s * 0.125, 0.47], 0.035, 0.035, 10))
    P.push([[s * 0.04, 0.08], [s * 0.04, 0.0], [s * 0.22, 0.0], [s * 0.2, 0.08], [s * 0.04, 0.08]])
  }
  return P
}

// ----- camera ---------------------------------------------------------------------------------------------
export type Pose = { pos: V3; target: V3; fov: number }
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u) })
/** A small periodic sway about the target (the loop is seamless in motion too). */
export function sway(p: Pose, a: number): Pose {
  const dx = p.pos[0] - p.target[0]
  const dz = p.pos[2] - p.target[2]
  const c = Math.cos(a)
  const s = Math.sin(a)
  return { ...p, pos: [p.target[0] + dx * c - dz * s, p.pos[1], p.target[2] + dx * s + dz * c] }
}

const scratch = new THREE.PerspectiveCamera()
const v = new THREE.Vector3()
/** World point to frame pixels (1080 x 1920) and view depth. */
export function projector(p: Pose, w = 1080, h = 1920) {
  scratch.fov = p.fov
  scratch.aspect = w / h
  scratch.near = 0.05
  scratch.far = 400
  scratch.position.set(...p.pos)
  scratch.up.set(0, 1, 0)
  scratch.lookAt(...p.target)
  scratch.updateMatrixWorld()
  scratch.updateProjectionMatrix()
  const m = scratch.projectionMatrix.clone().multiply(scratch.matrixWorldInverse)
  const view = scratch.matrixWorldInverse.clone()
  const px = (q: V3): [number, number] => {
    v.set(q[0], q[1], q[2]).applyMatrix4(m)
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]
  }
  const depth = (q: V3): number => {
    v.set(q[0], q[1], q[2]).applyMatrix4(view)
    return -v.z
  }
  /** Pixels per world unit at a point (for stroke widths). */
  const scale = (q: V3): number => h / (2 * Math.tan((p.fov * Math.PI) / 360) * Math.max(0.1, depth(q)))
  return { px, depth, scale }
}

// ----- the evidence (Table 3), checked against the storyboard's chart rows ---------------------------------
export const TABLE3 = { gr00t10: 0.426, dp10: 0.102, gr00tFull: 0.768, dpFull: 0.464 }
