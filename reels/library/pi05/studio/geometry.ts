/**
 * π0.5 reel geometry, shared by the reel and its styleframes.
 *
 * World: metres, X right, Y up, Z toward the camera at azimuth 0. A kitchen with a back counter,
 * wall cabinets and a window, and an island with a sink; a generic two-armed mobile manipulator
 * stands behind the island facing +Z (the paper's layout: two arms with parallel-jaw grippers, a
 * wheeled base, a torso lift, a forward camera; §IV-E). The kitchen is one room of the centre tile
 * of a lattice of homes on the floor plane (the problem beat).
 *
 * Screen: the FlatStage's units, 120 px per unit, origin at the frame centre, y up. The band of
 * training sources lives in screen units above the kitchen.
 *
 * Every drawn quantity is illustrative except the 2.4% share of mobile-manipulator threads (c7) and
 * the 104 lit homes (c5, Fig. 8). See the storyboard's simplifications.
 */

export type V2 = [number, number]
export type V3 = [number, number, number]
export type Rgb = [number, number, number]

// ----- helpers -------------------------------------------------------------------------------------
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp2 = (a: V2, b: V2, u: number): V2 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
export const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
export const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const scale3 = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
export const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const norm3 = (a: V3): V3 => scale3(a, 1 / Math.max(1e-9, Math.hypot(a[0], a[1], a[2])))
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const smoothstep = (a: number, b: number, x: number) => {
  const u = clamp01((x - a) / (b - a))
  return u * u * (3 - 2 * u)
}
export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const toPx = (x: number, y: number): V2 => [540 + x * 120, 960 - y * 120]
export const fromPx = (px: number, py: number): V2 => [(px - 540) / 120, (960 - py) / 120]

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

export function bezier(p0: V2, p1: V2, p2: V2, p3: V2, u: number): V2 {
  const v = 1 - u
  const a = v * v * v
  const b = 3 * v * v * u
  const c = 3 * v * u * u
  const d = u * u * u
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1]]
}
export function bezier3(p0: V3, p1: V3, p2: V3, p3: V3, u: number): V3 {
  const v = 1 - u
  const a = v * v * v
  const b = 3 * v * v * u
  const c = 3 * v * u * u
  const d = u * u * u
  return [a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0], a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1], a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2]]
}

// ----- camera ---------------------------------------------------------------------------------------
/** Orbit camera: elevation and azimuth in degrees around `target`; `shift` moves the image on screen (units). */
export type Cam = { elev: number; az: number; dist: number; fov: number; target: V3; shift: V2 }
const HALF_H = 8

/** Distances blend in log space so a pull-back from metres to a kilometre reads as one smooth zoom. */
export function lerpCam(a: Cam, b: Cam, u: number): Cam {
  return {
    elev: lerp(a.elev, b.elev, u),
    az: lerp(a.az, b.az, u),
    dist: Math.exp(lerp(Math.log(a.dist), Math.log(b.dist), u)),
    fov: lerp(a.fov, b.fov, u),
    target: lerp3(a.target, b.target, u),
    shift: lerp2(a.shift, b.shift, u),
  }
}

/** Perspective projection to screen units: [x, y, depth]. Depth <= 0 means behind the camera. */
export function projector(c: Cam) {
  const e = (c.elev * Math.PI) / 180
  const a = (c.az * Math.PI) / 180
  const back: V3 = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]
  const eye: V3 = add3(c.target, scale3(back, c.dist))
  const fwd: V3 = scale3(back, -1)
  const right: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const up = cross3(right, fwd)
  const f = HALF_H / Math.tan(((c.fov / 2) * Math.PI) / 180)
  return (p: V3): V3 => {
    const d = sub3(p, eye)
    const z = dot3(d, fwd)
    const zz = Math.max(0.05, z)
    return [(f * dot3(d, right)) / zz + c.shift[0], (f * dot3(d, up)) / zz + c.shift[1], z]
  }
}

/** The kitchen view: the opening and closing frame, and the core. */
export const CAM_KITCHEN: Cam = { elev: 22, az: 28, dist: 17.5, fov: 25, target: [0.15, 0.95, -0.15], shift: [0.05, -1.0] }
/** Straight down from far above: the kitchen is one room of the centre tile in a lattice of homes. */
export const CAM_ATLAS: Cam = { elev: 90, az: 27, dist: 2500, fov: 25, target: [0, 0, 0], shift: [0, 0.75] }

// ----- the kitchen ----------------------------------------------------------------------------------
export const ISLAND = { x0: -1.55, x1: 1.55, z0: 0.3, z1: 0.92, top: 0.9 }
export const SINK = { x0: 0.5, x1: 1.16, z0: 0.42, z1: 0.8, depth: 0.2 }
export const BACK = { x0: -2.3, x1: 2.3, z0: -1.45, z1: -0.85, top: 0.9 }
export const WALL_Z = -1.45
export const PLATE_HOME: V3 = [0.0, ISLAND.top + 0.012, 0.52]
export const PLATE_R = 0.13
export const CUP_AT: V3 = [-0.62, ISLAND.top, 0.5]
export const BOWL_AT: V3 = [-1.05, ISLAND.top, 0.66]

export type Poly3 = V3[]

function box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Poly3[] {
  const P = (x: number, y: number, z: number): V3 => [x, y, z]
  return [
    [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), P(x0, y0, z1)],
    [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0)],
    [P(x0, y1, z1), P(x0, y1, z0)],
    [P(x1, y1, z1), P(x1, y1, z0)],
    [P(x1, y0, z1), P(x1, y0, z0)],
    [P(x0, y0, z1), P(x0, y0, z0), P(x0, y1, z0)],
  ]
}
export function ellipse3(c: V3, rx: number, rz: number, n = 40, y = c[1]): Poly3 {
  return Array.from({ length: n + 1 }, (_, i) => [c[0] + rx * Math.cos((2 * Math.PI * i) / n), y, c[2] + rz * Math.sin((2 * Math.PI * i) / n)] as V3)
}

/** Background lines (behind the robot): wall, back counter, wall cabinets, window. */
export function backLines(): Poly3[] {
  const { x0, x1, z0, z1, top } = BACK
  const out: Poly3[] = []
  // back counter: top surface and front face with doors
  out.push([[x0, top, z1], [x1, top, z1], [x1, top, z0]], [[x0, top, z1], [x0, top, z0]], [[x0, top - 0.05, z1], [x1, top - 0.05, z1]])
  for (let i = 0; i <= 6; i++) {
    const x = lerp(x0, x1, i / 6)
    out.push([[x, 0.08, z1], [x, top - 0.05, z1]])
    if (i < 6) out.push([[x + 0.3, 0.62, z1 + 0.001], [x + 0.3, 0.74, z1 + 0.001]])
  }
  out.push([[x0, 0.08, z1], [x1, 0.08, z1]])
  return out
}

/** A faint floor grid around the kitchen (half-metre squares); the lattice of homes continues it. */
export function floorGrid(): Poly3[] {
  const out: Poly3[] = []
  for (let i = -6; i <= 6; i++) out.push([[i * 0.5, 0, -1.45], [i * 0.5, 0, 1.15]])
  for (let j = 0; j <= 5; j++) out.push([[-3, 0, -1.45 + j * 0.52], [3, 0, -1.45 + j * 0.52]])
  return out
}

/** The island: outline lines and the faces that occlude what stands behind it. */
export function islandLines(): Poly3[] {
  const { x0, x1, z0, z1, top } = ISLAND
  const out: Poly3[] = []
  out.push([[x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0], [x0, top, z1]])
  out.push([[x0, top - 0.05, z1], [x1, top - 0.05, z1]])
  out.push([[x0, 0.06, z1], [x1, 0.06, z1], [x1, 0.06, z0]], [[x0, 0.06, z1], [x0, top, z1]], [[x1, 0.06, z1], [x1, top, z1]], [[x1, 0.06, z0], [x1, top, z0]])
  for (let i = 1; i < 4; i++) out.push([[lerp(x0, x1, i / 4), 0.06, z1], [lerp(x0, x1, i / 4), top - 0.05, z1]])
  for (let i = 0; i < 4; i++) {
    const xm = lerp(x0, x1, (i + 0.5) / 4)
    out.push([[xm - 0.12, 0.7, z1 + 0.002], [xm + 0.12, 0.7, z1 + 0.002]])
  }
  // sink: rim, basin floor, corner drops
  const s = SINK
  out.push([[s.x0, top, s.z0], [s.x1, top, s.z0], [s.x1, top, s.z1], [s.x0, top, s.z1], [s.x0, top, s.z0]])
  const fy = top - s.depth
  out.push([[s.x0 + 0.03, fy, s.z0 + 0.03], [s.x1 - 0.03, fy, s.z0 + 0.03], [s.x1 - 0.03, fy, s.z1 - 0.03], [s.x0 + 0.03, fy, s.z1 - 0.03], [s.x0 + 0.03, fy, s.z0 + 0.03]])
  out.push([[s.x0, top, s.z0], [s.x0 + 0.03, fy, s.z0 + 0.03]], [[s.x1, top, s.z0], [s.x1 - 0.03, fy, s.z0 + 0.03]])
  // faucet: an arc from the back edge over the basin
  const fx = (s.x0 + s.x1) / 2
  const faucet: Poly3 = []
  for (let i = 0; i <= 16; i++) {
    const a = (Math.PI * i) / 16
    faucet.push([fx, top + 0.3 * Math.sin(a) * (i < 8 ? 1 : 1), s.z0 - 0.06 + 0.16 * (1 - Math.cos(a)) / 2 * (i <= 16 ? 1 : 0)])
  }
  out.push([[fx, top, s.z0 - 0.06], ...faucet])
  return out
}
/** Occluding faces of the island (front and top, minus nothing: the sink is drawn on top). */
export function islandFaces(): Poly3[] {
  const { x0, x1, z0, z1, top } = ISLAND
  return [
    [[x0, 0.0, z1], [x1, 0.0, z1], [x1, top, z1], [x0, top, z1]],
    [[x0, top, z1], [x1, top, z1], [x1, top, z0], [x0, top, z0]],
    [[x1, 0.0, z1], [x1, 0.0, z0], [x1, top, z0], [x1, top, z1]],
  ]
}

/** Dishes left on the island (coral): a cup and a bowl. The plate is drawn by the reel (it moves). */
export function dishLines(): Poly3[] {
  const out: Poly3[] = []
  const [cx, cy, cz] = CUP_AT
  out.push(ellipse3([cx, cy + 0.11, cz], 0.05, 0.05, 24), ellipse3([cx, cy, cz], 0.042, 0.042, 24))
  out.push([[cx - 0.05, cy + 0.11, cz], [cx - 0.042, cy, cz]], [[cx + 0.05, cy + 0.11, cz], [cx + 0.042, cy, cz]])
  const [bx, by, bz] = BOWL_AT
  out.push(ellipse3([bx, by + 0.07, bz], 0.1, 0.1, 32))
  const bowl: Poly3 = []
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * (i / 16)
    bowl.push([bx - 0.1 * Math.cos(a), by + 0.07 - 0.065 * Math.sin(a), bz + 0.1])
  }
  out.push(bowl)
  return out
}
export function plateLines(c: V3): Poly3[] {
  return [ellipse3(c, PLATE_R, PLATE_R, 40), ellipse3([c[0], c[1] + 0.004, c[2]], PLATE_R * 0.62, PLATE_R * 0.62, 32)]
}

// ----- the robot ------------------------------------------------------------------------------------
export const ROBOT = { x: 0.3, z: -0.12, baseH: 0.3, lift: 1.3, shoulderHalf: 0.27, L1: 0.5, L2: 0.47, grip: 0.12 }
export const SHOULDER_L: V3 = [ROBOT.x + ROBOT.shoulderHalf, ROBOT.lift + 0.05, ROBOT.z + 0.02] // world +X side
export const SHOULDER_R: V3 = [ROBOT.x - ROBOT.shoulderHalf, ROBOT.lift + 0.05, ROBOT.z + 0.02]
export const EYE: V3 = [ROBOT.x + 0.04, ROBOT.lift + 0.37, ROBOT.z + 0.125]

/** Wrist targets: where the gripper's palm sits. */
export const WRIST_REST: V3 = [ROBOT.x + 0.42, 1.06, 0.16]
export const WRIST_REST_R: V3 = [ROBOT.x - 0.3, 1.11, 0.13] // the idle arm, folded in front of the body, clear of the plate on screen
export const WRIST_PICK: V3 = [PLATE_HOME[0] + 0.02, PLATE_HOME[1] + 0.11, PLATE_HOME[2] - 0.03]
export const WRIST_SINK: V3 = [(SINK.x0 + SINK.x1) / 2, ISLAND.top + 0.26, (SINK.z0 + SINK.z1) / 2 - 0.02]

/** Two-link IK with a pole hint for the elbow. */
export function ik(s: V3, t: V3, L1: number, L2: number, pole: V3): V3 {
  const d = sub3(t, s)
  const dist = Math.min(L1 + L2 - 1e-4, Math.max(0.05, Math.hypot(d[0], d[1], d[2])))
  const dir = norm3(d)
  const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist)
  const h = Math.sqrt(Math.max(0, L1 * L1 - a * a))
  const pw = sub3(pole, scale3(dir, dot3(pole, dir)))
  const perp = norm3(Math.hypot(pw[0], pw[1], pw[2]) < 1e-6 ? [0, 1, 0] : pw)
  return add3(add3(s, scale3(dir, a)), scale3(perp, h))
}

/** Polylines of the robot body (behind the island) and its arms (drawn on top). */
export function robotLines(wristL: V3, gripL: number, wristR: V3 = WRIST_REST_R): { body: Poly3[]; faces: Poly3[]; arms: Poly3[]; fingers: Poly3[]; joints: V3[] } {
  const { x, z, baseH, lift } = ROBOT
  const body: Poly3[] = []
  const faces: Poly3[] = []
  // base and wheels
  body.push(...box(x - 0.34, x + 0.34, 0.07, baseH, z - 0.3, z + 0.3))
  for (const [wx, wz] of [[-0.25, 0.3], [0.25, 0.3]] as V2[]) {
    const c: V3 = [x + wx, 0.07, z + wz + 0.001]
    body.push(Array.from({ length: 21 }, (_, i) => [c[0] + 0.07 * Math.cos((2 * Math.PI * i) / 20), c[1] + 0.07 * Math.sin((2 * Math.PI * i) / 20), c[2]] as V3))
  }
  // torso lift column and shoulder bar
  body.push(...box(x - 0.07, x + 0.07, baseH, lift - 0.02, z - 0.06, z + 0.06))
  body.push(...box(x - 0.29, x + 0.29, lift - 0.02, lift + 0.1, z - 0.06, z + 0.08))
  // head with its forward camera
  body.push(...box(x - 0.15, x + 0.15, lift + 0.22, lift + 0.5, z - 0.1, z + 0.12))
  body.push([[x, lift + 0.1, z], [x, lift + 0.22, z]])
  faces.push(
    [[x - 0.34, 0.07, z + 0.3], [x + 0.34, 0.07, z + 0.3], [x + 0.34, baseH, z + 0.3], [x - 0.34, baseH, z + 0.3]],
    [[x - 0.07, baseH, z + 0.06], [x + 0.07, baseH, z + 0.06], [x + 0.07, lift, z + 0.06], [x - 0.07, lift, z + 0.06]],
    [[x - 0.29, lift - 0.02, z + 0.08], [x + 0.29, lift - 0.02, z + 0.08], [x + 0.29, lift + 0.1, z + 0.08], [x - 0.29, lift + 0.1, z + 0.08]],
    [[x - 0.15, lift + 0.22, z + 0.12], [x + 0.15, lift + 0.22, z + 0.12], [x + 0.15, lift + 0.5, z + 0.12], [x - 0.15, lift + 0.5, z + 0.12]],
    [[x + 0.15, lift + 0.22, z + 0.12], [x + 0.15, lift + 0.22, z - 0.1], [x + 0.15, lift + 0.5, z - 0.1], [x + 0.15, lift + 0.5, z + 0.12]],
    [[x - 0.15, lift + 0.5, z + 0.12], [x + 0.15, lift + 0.5, z + 0.12], [x + 0.15, lift + 0.5, z - 0.1], [x - 0.15, lift + 0.5, z - 0.1]],
  )
  // the forward camera's lens on the head's front face
  const lc: V3 = [EYE[0], EYE[1], z + 0.121]
  body.push(Array.from({ length: 25 }, (_, i) => [lc[0] + 0.05 * Math.cos((2 * Math.PI * i) / 24), lc[1] + 0.05 * Math.sin((2 * Math.PI * i) / 24), lc[2]] as V3))
  const arms: Poly3[] = []
  const fingers: Poly3[] = []
  for (const [s, w, g, side] of [[SHOULDER_L, wristL, gripL, 1], [SHOULDER_R, wristR, 1, -1]] as [V3, V3, number, number][]) {
    const e = ik(s, w, ROBOT.L1, ROBOT.L2, [0.75 * side, -0.35, -0.55])
    arms.push([s, e, w])
    // parallel-jaw gripper pointing down: two fingers along the reach direction, opened by g
    const gap = 0.025 + 0.045 * g
    const across: V3 = [1, 0, 0]
    const tipDown = 0.11
    for (const k of [-1, 1]) {
      const base = add3(w, scale3(across, k * gap))
      fingers.push([add3(w, scale3(across, k * 0.07)), base, add3(base, [0, -tipDown, 0])])
    }
  }
  return { body, faces, arms, fingers, joints: arms.flatMap((a) => a) }
}

// ----- action chunks: two drawn paths, each sampled as 50 actions -----------------------------------
export const CHUNK_N = 50
/** Reach from rest to the plate (chunk A) and carry it to the sink (chunk B), as smooth 3D curves. */
export const CHUNK_A: V3[] = Array.from({ length: CHUNK_N }, (_, i) => {
  const u = i / (CHUNK_N - 1)
  return bezier3(WRIST_REST, add3(WRIST_REST, [-0.1, 0.18, 0.12]), add3(WRIST_PICK, [0.12, 0.2, 0]), WRIST_PICK, u)
})
export const CHUNK_B: V3[] = Array.from({ length: CHUNK_N }, (_, i) => {
  const u = i / (CHUNK_N - 1)
  return bezier3(WRIST_PICK, add3(WRIST_PICK, [0.05, 0.34, 0]), add3(WRIST_SINK, [-0.25, 0.22, 0]), WRIST_SINK, u)
})
export function along3(pts: V3[], u: number): V3 {
  const f = clamp01(u) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  return lerp3(pts[i], pts[i + 1], f - i)
}
/** The plate hangs below the closed gripper. */
export const plateUnder = (w: V3): V3 => [w[0], w[1] - 0.115, w[2]]

// ----- the lattice of homes -------------------------------------------------------------------------
export const TILE = { pitch: 15, w: 12.4, d: 10.6 }
export const LATTICE = { ni: 30, nj: 30 } // i in [-ni, ni], j in [-nj, nj]
export type Tile = { i: number; j: number; walls: [V2, V2][]; lit: boolean }

/** A floor plan per tile: outer walls with a door gap and two or three interior walls (deterministic). */
export function lattice(): Tile[] {
  const r = rng(504)
  const tiles: Tile[] = []
  for (let i = -LATTICE.ni; i <= LATTICE.ni; i++) {
    for (let j = -LATTICE.nj; j <= LATTICE.nj; j++) {
      const cx = i * TILE.pitch
      const cz = j * TILE.pitch
      const w = TILE.w * (0.82 + 0.18 * r())
      const d = TILE.d * (0.8 + 0.2 * r())
      const x0 = cx - w / 2
      const x1 = cx + w / 2
      const z0 = cz - d / 2
      const z1 = cz + d / 2
      const walls: [V2, V2][] = []
      const door = x0 + (0.2 + 0.5 * r()) * w
      walls.push([[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x0, z1], [door, z1]], [[door + 1.1, z1], [x1, z1]], [[x0, z1], [x0, z0]])
      const sx = x0 + (0.35 + 0.3 * r()) * w
      walls.push([[sx, z0], [sx, z0 + (0.45 + 0.3 * r()) * d]])
      const sz = z0 + (0.4 + 0.25 * r()) * d
      if (r() < 0.5) walls.push([[sx, sz], [x1, sz]])
      else walls.push([[x0, sz], [sx - 1.0, sz]])
      if (r() < 0.6) {
        const tx = sx + (x1 - sx) * (0.4 + 0.3 * r())
        walls.push([[tx, z1], [tx, z1 - (0.3 + 0.3 * r()) * d]])
      }
      tiles.push({ i, j, walls, lit: false })
    }
  }
  // 104 training homes (Fig. 8's largest split), never the centre tile or its neighbours, and every
  // one of them inside the stage of the atlas view, so the count on screen is the count in the data
  // one of them inside a soft ellipse of the stage of the atlas view, so the count on screen is the
  // count in the data, scattered thinner toward the edge (no hard boundary)
  const P = projector(CAM_ATLAS)
  const ATLAS_C: V2 = [540, 835]
  const ATLAS_R: V2 = [450, 350]
  const pool = tiles
    .map((t) => {
      const [x, y] = P(tileCentre(t))
      const [px, py] = toPx(x, y)
      return { t, d: Math.hypot((px - ATLAS_C[0]) / ATLAS_R[0], (py - ATLAS_C[1]) / ATLAS_R[1]) }
    })
    .filter(({ t, d }) => Math.abs(t.i) + Math.abs(t.j) > 1 && d < 1)
  const r2 = rng(104)
  let lit = 0
  while (lit < 104) {
    const { t, d } = pool[Math.floor(r2() * pool.length)]
    if (!t.lit && r2() < 1 - 0.6 * d * d) {
      t.lit = true
      lit++
    }
  }
  return tiles
}
export const tileCentre = (t: Tile): V3 => [t.i * TILE.pitch, 0, t.j * TILE.pitch]

// ----- the band of training sources (screen units) --------------------------------------------------
export type SourceKind = 'homes' | 'robots' | 'web' | 'words'
export type Glyph = { kind: SourceKind; at: V2; size: number; seed: number; tilt: number }
export const BAND = { yTop: 4.25, yBot: 2.35 }
export const CLUSTERS: Record<SourceKind, { c: V2; rx: number; ry: number; n: number; threads: number }> = {
  homes: { c: [-3.05, 3.3], rx: 0.42, ry: 0.62, n: 104, threads: 26 },
  robots: { c: [-1.5, 3.32], rx: 0.95, ry: 0.72, n: 150, threads: 460 },
  web: { c: [0.95, 3.32], rx: 0.95, ry: 0.72, n: 96, threads: 330 },
  words: { c: [2.85, 3.3], rx: 0.6, ry: 0.72, n: 64, threads: 268 },
}
export const KINDS: SourceKind[] = ['homes', 'robots', 'web', 'words']

/** Glyph positions: a jittered sunflower spiral inside each cluster's ellipse (deterministic). */
export function glyphs(): Glyph[] {
  const out: Glyph[] = []
  const golden = Math.PI * (3 - Math.sqrt(5))
  KINDS.forEach((kind, ki) => {
    const cl = CLUSTERS[kind]
    const r = rng(900 + ki)
    for (let k = 0; k < cl.n; k++) {
      const rad = Math.sqrt((k + 0.5) / cl.n)
      const a = k * golden
      const at: V2 = [cl.c[0] + cl.rx * rad * Math.cos(a) + 0.02 * (r() - 0.5), cl.c[1] + cl.ry * rad * Math.sin(a) + 0.02 * (r() - 0.5)]
      out.push({ kind, at, size: kind === 'homes' ? 0.036 : kind === 'robots' ? 0.085 : kind === 'web' ? 0.1 : 0.12, seed: Math.floor(r() * 1e6), tilt: r() })
    }
  })
  return out
}

/** Small line drawings for each glyph kind (screen units, centred on `at`). */
export function glyphLines(g: Glyph): V2[][] {
  const [x, y] = g.at
  const s = g.size
  const r = rng(g.seed)
  if (g.kind === 'homes') {
    return [[[x - s, y - s * 0.8], [x - s, y + s * 0.3], [x, y + s], [x + s, y + s * 0.3], [x + s, y - s * 0.8], [x - s, y - s * 0.8]]]
  }
  if (g.kind === 'robots') {
    // a two-link arm on a small base, in a random pose
    const a1 = Math.PI * (0.25 + 0.5 * r())
    const a2 = a1 - Math.PI * (0.3 + 0.6 * r())
    const b: V2 = [x - s * 0.2, y - s]
    const e: V2 = [b[0] + s * 1.0 * Math.cos(a1), b[1] + s * 1.0 * Math.sin(a1)]
    const w: V2 = [e[0] + s * 0.9 * Math.cos(a2), e[1] + s * 0.9 * Math.sin(a2)]
    const n: V2 = [Math.cos(a2 - Math.PI / 2) * s * 0.28, Math.sin(a2 - Math.PI / 2) * s * 0.28]
    return [[[b[0] - s * 0.4, b[1]], [b[0] + s * 0.4, b[1]]], [b, e, w], [[w[0] - n[0], w[1] - n[1]], [w[0] + n[0], w[1] + n[1]]]]
  }
  if (g.kind === 'web') {
    // an image frame with an object box inside and a caption line under it
    const w = s * 1.2
    const h = s * 0.85
    const bx = x - w * 0.5 + w * (0.15 + 0.35 * r())
    const by = y - h * 0.5 + h * (0.15 + 0.3 * r())
    const bw = w * 0.35
    const bh = h * 0.4
    return [
      [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2], [x - w / 2, y - h / 2]],
      [[bx, by + bh * 0.3], [bx, by], [bx + bw * 0.3, by]],
      [[bx + bw * 0.7, by + bh], [bx + bw, by + bh], [bx + bw, by + bh * 0.7]],
      [[x - w / 2, y - h / 2 - s * 0.35], [x - w / 2 + w * (0.5 + 0.4 * r()), y - h / 2 - s * 0.35]],
    ]
  }
  // words: a short phrase as two or three dashes of different lengths
  const out: V2[][] = []
  let cx = x - s * 1.2
  const n = 2 + Math.floor(r() * 2)
  for (let k = 0; k < n; k++) {
    const len = s * (0.35 + 0.65 * r())
    out.push([[cx, y], [cx + len, y]])
    cx += len + s * 0.22
  }
  return out
}

/** Threads: from a glyph to a point on the model ring's upper arc, as a cubic curve (string art). */
export type Thread = { kind: SourceKind; glyph: number; enter: number; bend: number; phase: number }
export function threads(gs: Glyph[]): Thread[] {
  const out: Thread[] = []
  const r = rng(77)
  KINDS.forEach((kind) => {
    const idx = gs.map((g, i) => [g, i] as const).filter(([g]) => g.kind === kind).map(([, i]) => i)
    const n = CLUSTERS[kind].threads
    for (let k = 0; k < n; k++) {
      const gi = idx[Math.floor((k * idx.length) / n)]
      out.push({ kind, glyph: gi, enter: r(), bend: r(), phase: r() })
    }
  })
  return out
}

/** A thread's curve from glyph point g to the ring at R (radius rr), entering the upper arc. */
export function threadCurve(g: V2, R: V2, rr: number, th: Thread): (u: number) => V2 {
  const ang = Math.PI * (0.12 + 0.76 * th.enter) // upper arc, left to right
  const end: V2 = [R[0] - rr * Math.cos(ang), R[1] + rr * Math.sin(ang)]
  const drop = 0.55 + 0.5 * th.bend
  const p1: V2 = [g[0], g[1] - drop]
  const p2: V2 = [end[0] + (g[0] - end[0]) * 0.18, end[1] + 0.85 + 0.3 * th.bend]
  return (u: number) => bezier(g, p1, p2, end, u)
}

/** Out of the ring: a curve from the lower arc to a target point (the arm, the words, the plate). */
export function outCurve(R: V2, rr: number, target: V2, spread: number, k: number): (u: number) => V2 {
  const ang = -Math.PI * (0.3 + 0.4 * spread)
  const start: V2 = [R[0] + rr * Math.cos(ang), R[1] + rr * Math.sin(ang)]
  const p1: V2 = [start[0], start[1] - 0.35 - 0.2 * k]
  const p2: V2 = [target[0] + (start[0] - target[0]) * 0.25, target[1] + 0.3 + 0.2 * k]
  return (u: number) => bezier(start, p1, p2, target, u)
}

// ----- the evidence: Fig. 8, read from the embedded image (evidence notes) --------------------------
export const FIG8 = {
  other104: { v: 0.865, lo: 0.807, hi: 0.923 },
  testPre: { v: 0.83, lo: 0.792, hi: 0.867 },
  testNo: { v: 0.389, lo: 0.324, hi: 0.454 },
  other104No: { v: 0.05, lo: 0.016, hi: 0.083 },
}
