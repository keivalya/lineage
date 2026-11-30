/**
 * Code as Policies: the drawn world, the camera and the paper's code, shared by the reel and its
 * styleframes. Table coordinates follow the §III-B prompt: 2D positions, x to the right, y away
 * from the viewer, z up; the grid is drawn every 0.1 so the written offset reads as one cell.
 */

export type V2 = [number, number]
export type V3 = [number, number, number]
export type Rgb = [number, number, number]

// ----- the table and its objects (objs = ['blue bowl', 'red block', 'red bowl', 'blue block']) -----
export const TABLE = { x0: -0.5, x1: 0.5, y0: -0.27, y1: 0.31 }
export const GRID = 0.1
export const BLOCK = 0.052 // side of a block
export const BOWL_R = 0.064
export const BOWL_H = 0.028
export const START: V2 = [-0.1, 0.0] // the red block, on a grid point
export const OFFSET: V2 = [0.1, 0] // written by the model: get_pos('red block') + [0.1, 0]
export const EXAMPLE: V2 = [-0.3, 0] // the prompt's example: get_pos('purple bowl') + [-0.3, 0]
export const TARGET: V2 = [START[0] + OFFSET[0], START[1] + OFFSET[1]]
export type Obj = { name: string; kind: 'block' | 'bowl'; at: V2; hue: 'red' | 'blue' }
export const OBJECTS: Obj[] = [
  { name: 'red block', kind: 'block', at: START, hue: 'red' },
  { name: 'blue block', kind: 'block', at: [0.24, 0.17], hue: 'blue' },
  { name: 'red bowl', kind: 'bowl', at: [0.31, -0.15], hue: 'red' },
  { name: 'blue bowl', kind: 'bowl', at: [-0.32, 0.17], hue: 'blue' },
]
/** Distances 'a bit' could mean: the ghost destinations of the hook. */
export const FAN = [0.045, 0.085, 0.13, 0.18, 0.24, 0.31]

// ----- vectors -----
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const norm = (a: V3): V3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1
  return [a[0] / l, a[1] / l, a[2] / l]
}
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp2 = (a: V2, b: V2, u: number): V2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]

// ----- camera -----
export type Cam = { eye: V3; target: V3; f: number; centre: V2 }

/** A camera above the near edge of the table, looking down at `elev` degrees. */
export function orbit(elev: number, az: number, dist: number, target: V3, f: number, centre: V2): Cam {
  const e = (elev * Math.PI) / 180
  const a = (az * Math.PI) / 180
  return { eye: [target[0] + dist * Math.cos(e) * Math.sin(a), target[1] - dist * Math.cos(e) * Math.cos(a), target[2] + dist * Math.sin(e)], target, f, centre }
}
export const lerpCam = (a: Cam, b: Cam, u: number): Cam => ({ eye: lerp3(a.eye, b.eye, u), target: lerp3(a.target, b.target, u), f: lerp(a.f, b.f, u), centre: lerp2(a.centre, b.centre, u) })

/** World to frame pixels; the third value is depth (distance along the view axis). */
export function projector(cam: Cam) {
  const fwd = norm(sub(cam.target, cam.eye))
  const right = norm(cross(fwd, [0, 0, 1]))
  const up = cross(right, fwd)
  return (p: V3): V3 => {
    const d = sub(p, cam.eye)
    const z = Math.max(0.05, dot(d, fwd))
    return [cam.centre[0] + (cam.f * dot(d, right)) / z, cam.centre[1] - (cam.f * dot(d, up)) / z, z]
  }
}
/** Frame pixels to the orthographic stage's units (120 px per unit, origin at the centre, y up). */
export const toStage = (px: number, py: number, z = 0): V3 => [(px - 540) / 120, (960 - py) / 120, z]

// ----- shapes in world coordinates -----
export const circle = (c: V2, r: number, z = 0, n = 64): V3[] => Array.from({ length: n + 1 }, (_, i) => [c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n), z])
/** A block's twelve edges as polylines, centred on `c`, lifted by `lift`. */
export function cubeEdges(c: V2, side = BLOCK, lift = 0): V3[][] {
  const h = side / 2
  const P = (sx: number, sy: number, z: number): V3 => [c[0] + sx * h, c[1] + sy * h, lift + z]
  const ring = (z: number) => [P(-1, -1, z), P(1, -1, z), P(1, 1, z), P(-1, 1, z), P(-1, -1, z)]
  return [ring(0), ring(side), [P(-1, -1, 0), P(-1, -1, side)], [P(1, -1, 0), P(1, -1, side)], [P(1, 1, 0), P(1, 1, side)], [P(-1, 1, 0), P(-1, 1, side)]]
}
export const squareAt = (c: V2, side = BLOCK, z = 0): V3[] => {
  const h = side / 2
  return [[c[0] - h, c[1] - h, z], [c[0] + h, c[1] - h, z], [c[0] + h, c[1] + h, z], [c[0] - h, c[1] + h, z], [c[0] - h, c[1] - h, z]]
}
/** Subdivide a polyline so perspective and per-vertex fades stay smooth. */
export function dense(pts: V3[], step = 0.01): V3[] {
  const out: V3[] = [pts[0]]
  for (let i = 1; i < pts.length; i++) {
    const n = Math.max(1, Math.ceil(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]) / step))
    for (let k = 1; k <= n; k++) out.push(lerp3(pts[i - 1], pts[i], k / n))
  }
  return out
}
/** The pick-and-place path of put_first_on_second: down, lift, carry in an arc, set down. */
export function carryPath(from: V2, to: V2, height = 0.12, n = 60): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    return [lerp(from[0], to[0], u), lerp(from[1], to[1], u), BLOCK + height * Math.sin(Math.PI * u) ** 0.8]
  })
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

// ----- the paper's code (§III-B; prompt in App. B.2), as tokens with roles -------------------------
export type Role = 'comment' | 'id' | 'punct' | 'perception' | 'control' | 'str' | 'number' | 'plain'
export type Tok = { t: string; role: Role; key?: string }
export type Line = Tok[]

export const PROMPT: Line[] = [
  [{ t: '# move the purple bowl toward the left.', role: 'comment' }],
  [{ t: 'target_pos', role: 'id' }, { t: ' = ', role: 'punct' }, { t: 'get_pos', role: 'perception' }, { t: "('purple bowl')", role: 'str' }, { t: ' + ', role: 'punct' }, { t: '[', role: 'punct' }, { t: '-0.3', role: 'number', key: 'ex' }, { t: ', 0]', role: 'punct' }],
  [{ t: 'put_first_on_second', role: 'control' }, { t: "('purple bowl', target_pos)", role: 'str' }],
]
export const COMMENT: Line = [{ t: '# move the red block a bit to the right.', role: 'comment', key: 'comment' }]
export const ANSWER: Line[] = [
  [{ t: 'target_pos', role: 'id' }, { t: ' = ', role: 'punct' }, { t: 'get_pos', role: 'perception', key: 'getpos' }, { t: "('red block')", role: 'str', key: 'getarg' }, { t: ' + ', role: 'punct' }, { t: '[', role: 'punct' }, { t: '0.1', role: 'number', key: 'num' }, { t: ', 0]', role: 'punct' }],
  [{ t: 'put_first_on_second', role: 'control', key: 'put' }, { t: "('red block', target_pos)", role: 'str', key: 'putarg' }],
]
export const INSTRUCTION = 'Move the red block a bit to the right.'
export const PLAN = ['Pick up red block', 'Move a bit right', 'Place red block']
