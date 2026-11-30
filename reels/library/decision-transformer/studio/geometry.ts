/**
 * The Decision Transformer world: three rooms of a Key-to-Door grid (key room, empty room, door
 * room), a dataset of random lattice walks through them, the walks that succeeded, and one
 * generated path. Everything is deterministic (seeded) and dependency-free, so stats.ts can run it
 * under plain Node to report the drawn success share.
 *
 * World axes follow the Lineage convention: [x, height, z], floor at height 0, z down the column.
 * Seen from straight above, -z is up the screen, so the key room is at the top.
 * Height is the return-to-go: a successful run's steps sit at height 1 (times LIFT) until the door.
 */
export type V2 = [number, number]
export type V3 = [number, number, number]
export type Rgb = [number, number, number]
export type Cell = [number, number] // column i, row j inside a room

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]

/** mulberry32: a small seeded PRNG, so the dataset is the same on every frame and machine. */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ----- rooms -------------------------------------------------------------------------------------------
export const CELL = 0.5
export const COLS = 15
export const ROWS = 6
export const GAP = 0.7 // between rooms
export const ROOM_W = COLS * CELL
export const ROOM_D = ROWS * CELL
export const COLUMN = 3 * ROOM_D + 2 * GAP
/** Height of the return-to-go = 1 layer, in world units. */
export const LIFT = 1.45

export const roomTop = (k: number) => -COLUMN / 2 + k * (ROOM_D + GAP)
export const roomLeft = -ROOM_W / 2
/** Centre of cell (i, j) of room k on the floor. */
export const cellAt = (k: number, c: Cell, h = 0): V3 => [roomLeft + (c[0] + 0.5) * CELL, h, roomTop(k) + (c[1] + 0.5) * CELL]

export const ENTRY: Cell[] = [[3, 0], [7, 0], [3, 0]]
export const KEY: Cell = [10, 3] // in room 0
export const DOOR: Cell = [10, 5] // in room 2; the door is in the wall below this cell
export const STEPS = 46 // moves per room
export const MOVES: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]]

// ----- the dataset of random runs -------------------------------------------------------------------------
export type Run = {
  id: number // index in the dataset (-1 for the generated path: no jitter)
  rooms: Cell[][] // visited cells per room (consecutive duplicates removed)
  key: boolean
  door: boolean
  success: boolean
  off: V2 // a constant sub-cell offset, so overlapping walks weave instead of coinciding
}

function walk(r: () => number, k: number): { cells: Cell[]; hitKey: boolean; hitDoor: boolean } {
  let p: Cell = [...ENTRY[k]] as Cell
  const cells: Cell[] = [p]
  let hitKey = false
  let hitDoor = false
  for (let s = 0; s < STEPS; s++) {
    const m = MOVES[Math.floor(r() * 4)]
    const q: Cell = [p[0] + m[0], p[1] + m[1]]
    if (q[0] < 0 || q[0] >= COLS || q[1] < 0 || q[1] >= ROWS) continue // bumped a wall: stays
    p = q
    cells.push(p)
    if (k === 0 && p[0] === KEY[0] && p[1] === KEY[1]) hitKey = true
    if (k === 2 && p[0] === DOOR[0] && p[1] === DOOR[1]) {
      hitDoor = true
      break // the episode ends at the door
    }
  }
  return { cells, hitKey, hitDoor }
}

/**
 * N runs with exactly round(N * 0.031) successes: Table 6's random policy succeeds 3.1% of the time
 * (the dataset's own share is an inference from that column). Runs are drawn from one seeded stream;
 * successes and failures are kept in the order they occur until each quota is filled.
 */
export function makeRuns(N = 800, seed = 2106): Run[] {
  const want = Math.round(N * 0.031)
  const r = rng(seed)
  const wins: Run[] = []
  const losses: Run[] = []
  let guard = 0
  while ((wins.length < want || losses.length < N - want) && guard++ < 200000) {
    const a = walk(r, 0)
    const b = walk(r, 1)
    const c = walk(r, 2)
    const run: Run = { id: 0, rooms: [a.cells, b.cells, c.cells], key: a.hitKey, door: c.hitDoor, success: a.hitKey && c.hitDoor, off: [(r() - 0.5) * 0.9 * CELL, (r() - 0.5) * 0.9 * CELL] }
    if (run.success) {
      if (wins.length < want) wins.push(run)
    } else if (losses.length < N - want) losses.push(run)
  }
  // interleave so draw order carries no meaning
  const out: Run[] = []
  const stride = Math.floor(N / Math.max(1, want))
  let w = 0
  for (let i = 0; i < losses.length; i++) {
    if (i % stride === Math.floor(stride / 2) && w < wins.length) out.push(wins[w++])
    out.push(losses[i])
  }
  while (w < wins.length) out.push(wins[w++])
  out.forEach((r, i) => (r.id = i))
  return out
}

/** A small, fixed wobble per vertex, so lattice walks read as hand-drawn threads rather than a grid. */
export function jitter(id: number, k: number, i: number): V2 {
  if (id < 0) return [0, 0]
  const r = rng((id * 7919 + k * 104729 + i * 1299709) >>> 0)
  return [(r() - 0.5) * 0.3 * CELL, (r() - 0.5) * 0.3 * CELL]
}

/** Vertex i of a run in room k, at height h: cell centre + the run's offset + its wobble. */
export function runVertex(run: Run, k: number, i: number, h = 0): V3 {
  const q = cellAt(k, run.rooms[k][i], h)
  const j = jitter(run.id, k, i)
  return [q[0] + run.off[0] + j[0], h, q[2] + run.off[1] + j[1]]
}

/** Global step index where each room starts, for a run (connectors take TRANSIT steps). */
export const TRANSIT = 3
export function roomStarts(run: Run): number[] {
  const s0 = 0
  const s1 = s0 + run.rooms[0].length - 1 + TRANSIT
  const s2 = s1 + run.rooms[1].length - 1 + TRANSIT
  return [s0, s1, s2]
}
export const runLength = (run: Run) => roomStarts(run)[2] + run.rooms[2].length - 1

/** A point of a run at continuous step s (rooms, then a straight glide to the next entry). */
export function runPoint(run: Run, s: number, h = 0): { p: V3; room: number; done: boolean } {
  const starts = roomStarts(run)
  const len = runLength(run)
  const t = Math.min(Math.max(0, s), len)
  for (let k = 2; k >= 0; k--) {
    if (t >= starts[k]) {
      const cells = run.rooms[k]
      const local = t - starts[k]
      const n = cells.length - 1
      if (local <= n) {
        const i = Math.min(n - 1, Math.floor(local))
        if (n === 0) return { p: runVertex(run, k, 0, h), room: k, done: s >= len }
        return { p: lerp3(runVertex(run, k, i, h), runVertex(run, k, i + 1, h), local - i), room: k, done: s >= len }
      }
      // gliding to the next room's entry
      return { p: lerp3(runVertex(run, k, n, h), runVertex(run, k + 1, 0, h), (local - n) / TRANSIT), room: k, done: false }
    }
  }
  return { p: cellAt(0, run.rooms[0][0], h), room: 0, done: false }
}

// ----- the generated path ---------------------------------------------------------------------------------
/** Step string per room: r right, l left, d down, u up. Near-optimal in rooms 0 and 2 (as c15 says). */
const PLAN = ['drrrrdrrrd', 'dd', 'drrrdrrrddrd']
export const DRAWN_ACTIONS: string[][] = PLAN.map((p) => p.split(''))
const STEP: Record<string, Cell> = { r: [1, 0], l: [-1, 0], d: [0, 1], u: [0, -1] }
export const PATH_CELLS: Cell[][] = PLAN.map((p, k) => {
  const out: Cell[] = [[...ENTRY[k]] as Cell]
  for (const ch of p) {
    const last = out[out.length - 1]
    out.push([last[0] + STEP[ch][0], last[1] + STEP[ch][1]])
  }
  return out
})
export const PATH_RUN: Run = { id: -1, rooms: PATH_CELLS, key: true, door: true, success: true, off: [0, 0] }
/** Every action of the generated path in order, with the room it is taken in. */
export const PATH_ACTIONS: { a: string; room: number }[] = DRAWN_ACTIONS.flatMap((as, k) => as.map((a) => ({ a, room: k })))

// ----- camera -------------------------------------------------------------------------------------------
/** Orbit camera around a target: elevation 90 looks straight down. `shift` moves the target on screen (screen units, 120 px). */
export type Cam = { elev: number; az: number; dist: number; fov: number; target: V3; shift: V2 }
const HALF_H = 8
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]

export function lerpCam(a: Cam, b: Cam, u: number): Cam {
  return {
    elev: lerp(a.elev, b.elev, u),
    az: lerp(a.az, b.az, u),
    dist: lerp(a.dist, b.dist, u),
    fov: lerp(a.fov, b.fov, u),
    target: lerp3(a.target, b.target, u),
    shift: [lerp(a.shift[0], b.shift[0], u), lerp(a.shift[1], b.shift[1], u)],
  }
}

/** The camera basis, for the CPU projector and the line shader (which repeats the same maths). */
export function basis(c: Cam) {
  const e = (Math.min(89.95, c.elev) * Math.PI) / 180
  const a = (c.az * Math.PI) / 180
  const back: V3 = [Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)]
  const eye: V3 = [c.target[0] + c.dist * back[0], c.target[1] + c.dist * back[1], c.target[2] + c.dist * back[2]]
  const fwd: V3 = [-back[0], -back[1], -back[2]]
  const right: V3 = [Math.cos(a), 0, -Math.sin(a)]
  const up = cross(right, fwd)
  const f = HALF_H / Math.tan(((c.fov / 2) * Math.PI) / 180)
  return { eye, fwd, right, up, f, shift: c.shift }
}

/** World point to screen units (origin at the frame centre, y up, 120 px per unit), plus depth. */
export function projector(c: Cam) {
  const b = basis(c)
  return (p: V3): V3 => {
    const d = sub(p, b.eye)
    const z = Math.max(0.05, dot(d, b.fwd))
    return [(b.f * dot(d, b.right)) / z + b.shift[0], (b.f * dot(d, b.up)) / z + b.shift[1], z]
  }
}
export const toPx = (x: number, y: number): V2 => [540 + x * 120, 960 - y * 120]

/** Straight down: the column fills the stage between the header and the captions. */
export const CAM_TOP: Cam = { elev: 90, az: 0, dist: 64, fov: 20, target: [0, 0, 0], shift: [0, 0.85] }
/** Tilted: the floor recedes toward the key room, height reads as up the screen. */
export const CAM_TILT: Cam = { elev: 46, az: -14, dist: 36, fov: 38, target: [0, 0.6, 0.8], shift: [0, 0.25] }
