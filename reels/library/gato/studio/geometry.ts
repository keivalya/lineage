/**
 * Gato reel geometry, shared by the reel and its styleframes. World units of the FlatStage: 120 px
 * per unit, origin at the frame centre, y up. Every world element stays inside y in [-2.4, 4.2]
 * (px 456 to 1248): clear of the header labels above and the caption band (1346 px) below.
 *
 *   the ring    one set of weights, drawn as string art: chords of three fixed spans whose envelopes
 *               make a luminous annulus, with twenty ticks on a dial around it (one second at 20 Hz)
 *   the worlds  four original line drawings: a screen (games), a picture with a caption, a chat, an
 *               arm over three blocks
 *   the ruler   Gato's token ids to scale: 32,000 subword ids, then 1,024 bin ids for continuous values
 *   the context one task's token sequence, read by the ring from below (core beat)
 */

export type V2 = [number, number]
export type Rgb = [number, number, number]

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp2 = (a: V2, b: V2, u: number): V2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
export const smooth = (x: number) => {
  const u = clamp01(x)
  return u * u * (3 - 2 * u)
}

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

// ----- layouts ------------------------------------------------------------------------------------------
export const RING_HOME = { c: [0, 0.72] as V2, r: 1.22 }
export const RING_CORE = { c: [0, -0.85] as V2, r: 0.85 }
/** Order: 0 screen (games), 1 picture and caption, 2 chat, 3 arm and blocks. */
export const MANDALA: V2[] = [[-2.28, 3.02], [2.28, 3.02], [-2.28, -1.6], [2.28, -1.6]]
export const MANDALA_SCALE = 1
/** The core's row, by world: each keeps its side (screen and chat on the left, picture and arm on the
 * right), so no drawing crosses the ring on its way up; the arm sits over the bin band. */
export const ROW: V2[] = [[-2.64, 3.62], [0.88, 3.62], [-0.88, 3.62], [2.64, 3.62]]
/**
 * From the mandala to the row. The upper worlds step aside first; the lower ones rise outside the
 * ring (which has moved down by then) and curve in under the screen and the picture.
 */
const ROW_CTRL: V2[] = [[-2.5, 3.4], [1.6, 3.5], [-2.4, 1.2], [2.5, 1.2]]
export function toRow(w: number, u: number): V2 {
  const a = MANDALA[w]
  const b = ROW[w]
  const c = ROW_CTRL[w]
  const v = smooth(w < 2 ? clamp01(u / 0.6) : clamp01((u - 0.1) / 0.9))
  return [(1 - v) * (1 - v) * a[0] + 2 * (1 - v) * v * c[0] + v * v * b[0], (1 - v) * (1 - v) * a[1] + 2 * (1 - v) * v * c[1] + v * v * b[1]]
}
export const ROW_SCALE = 0.6
/** Local half-extent of a world drawing (before scale). */
export const BOX = { hw: 1.05, hh: 0.8 }
/** Small rings of the problem beat: one per world, on its thread. */
export const SPLIT: V2[] = [[-0.98, 1.7], [0.98, 1.7], [-0.98, -0.26], [0.98, -0.26]]
export const SPLIT_R = 0.42

// ----- the ruler: token ids to scale ---------------------------------------------------------------------
export const VOCAB = 33024
export const TEXT_IDS = 32000
export const BINS = 1024
export const RULER = { y: 2.3, x0: -3.4, x1: 3.4 }
export const MAG = { y: 1.42, x0: 0.62, x1: 3.4 } // the bin band, magnified
export const idX = (id: number) => RULER.x0 + ((RULER.x1 - RULER.x0) * id) / VOCAB
export const binX = (bin: number) => MAG.x0 + ((MAG.x1 - MAG.x0) * (bin + 0.5)) / BINS
/** A continuous value in [-1, 1] to its bin (1,024 uniform bins) and its token id. */
export const binOf = (v: number) => Math.min(BINS - 1, Math.max(0, Math.floor(((v + 1) / 2) * BINS)))
export const STREAM = { y: 0.42, x0: -3.4, x1: -0.12, slots: 18 }

// ----- the ring -----------------------------------------------------------------------------------------
export const RING_N = 120
export const RING_SPANS = [29, 37, 44]

/** Chords of the ring at rotation `rot` (radians): pairs of points on the unit circle. */
export function ringChords(rot: number): [V2, V2, number][] {
  const out: [V2, V2, number][] = []
  RING_SPANS.forEach((m, f) => {
    for (let i = 0; i < RING_N; i++) {
      const a = rot + (2 * Math.PI * i) / RING_N + f * 0.013
      const b = a + (2 * Math.PI * m) / RING_N
      out.push([[Math.cos(a), Math.sin(a)], [Math.cos(b), Math.sin(b)], f])
    }
  })
  return out
}

/** Twenty rim ticks; tick 0 at the top, clockwise, like a dial. */
export const TICKS = 20
export const tickAngle = (k: number) => Math.PI / 2 - (2 * Math.PI * k) / TICKS

// ----- threads between the worlds and the ring --------------------------------------------------------------
/** Quadratic Bezier from the world's inner corner to the ring rim; returns a point at s in 0..1. */
export function threadPoint(world: V2, scale: number, ring: { c: V2; r: number }, s: number, bend = 0.35): V2 {
  const sx = Math.sign(ring.c[0] - world[0]) || 1
  const sy = Math.sign(ring.c[1] - world[1]) || 1
  const a: V2 = [world[0] + sx * BOX.hw * 0.62 * scale, world[1] + sy * BOX.hh * 0.86 * scale]
  const dir: V2 = [a[0] - ring.c[0], a[1] - ring.c[1]]
  const d = Math.hypot(dir[0], dir[1]) || 1
  const b: V2 = [ring.c[0] + (dir[0] / d) * ring.r * 1.02, ring.c[1] + (dir[1] / d) * ring.r * 1.02]
  // control point pulled sideways for a gentle curve
  const mid = lerp2(a, b, 0.5)
  const nx = -(b[1] - a[1])
  const ny = b[0] - a[0]
  const nl = Math.hypot(nx, ny) || 1
  const k = bend * (world[0] < 0 ? 1 : -1) * (world[1] > ring.c[1] ? 1 : -1)
  const c: V2 = [mid[0] + (nx / nl) * k, mid[1] + (ny / nl) * k]
  const u = clamp01(s)
  return [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * c[1] + u * u * b[1]]
}

// ----- the four worlds (local coordinates, box 2.1 x 1.6) ---------------------------------------------------
export type Stroke = { pts: V2[]; role: 'line' | 'object' | 'dim' | 'text' | 'action'; closed?: boolean }

const circle = (c: V2, r: number, n = 28): V2[] => Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)] as V2)
export const rect = (x0: number, y0: number, x1: number, y1: number): V2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
function rounded(x0: number, y0: number, x1: number, y1: number, r: number, n = 5): V2[] {
  const pts: V2[] = []
  const corner = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (Math.PI / 2) * (i / n)
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
    }
  }
  corner(x1 - r, y0 + r, -Math.PI / 2)
  corner(x1 - r, y1 - r, 0)
  corner(x0 + r, y1 - r, Math.PI / 2)
  corner(x0 + r, y0 + r, Math.PI)
  return pts
}
/** A word token: a capsule of width w centred at (x, y). */
export const capsule = (x: number, y: number, w: number, h = 0.13): V2[] => rounded(x - w / 2, y - h / 2, x + w / 2, y + h / 2, h / 2 - 0.005, 4)

/** Screen: a bezel, a coarse dot grid (drawn by the caller), a bouncing dot, a button under it. */
export const SCREEN = { x0: -0.95, y0: -0.38, x1: 0.95, y1: 0.72 }
export const BUTTON: V2 = [0.62, -0.6]
export function screenStrokes(): Stroke[] {
  const s = SCREEN
  return [
    { pts: rounded(s.x0, s.y0, s.x1, s.y1, 0.08), role: 'line', closed: true },
    { pts: [[s.x0 + 0.25, s.y0 + 0.12], [s.x0 + 0.62, s.y0 + 0.12]], role: 'line' }, // a paddle-like bar, generic
    // a pad: cross and button
    { pts: [[-0.72, -0.6], [-0.48, -0.6]], role: 'dim' },
    { pts: [[-0.6, -0.72], [-0.6, -0.48]], role: 'dim' },
    { pts: circle(BUTTON, 0.08, 20), role: 'dim', closed: true },
  ]
}
/** The bouncing dot inside the screen, periodic in phase with period 1 (even bounce counts). */
export function ballAt(phase: number): V2 {
  const s = SCREEN
  const u = ((phase % 1) + 1) % 1
  const tri = (x: number) => 1 - Math.abs(((x % 2) + 2) % 2 - 1) // 0..1..0, period 2
  const x = lerp(s.x0 + 0.1, s.x1 - 0.1, tri(u * 4 + 0.15))
  const y = lerp(s.y0 + 0.2, s.y1 - 0.1, tri(u * 6 + 0.3))
  return [x, y]
}

/** Picture: a frame with an abstract landscape; the caption capsules sit under it. */
export const PICTURE = { x0: -0.95, y0: -0.2, x1: 0.95, y1: 0.72 }
export function pictureStrokes(): Stroke[] {
  const p = PICTURE
  const hills: V2[] = Array.from({ length: 40 }, (_, i) => {
    const x = lerp(p.x0, p.x1, i / 39)
    return [x, p.y0 + 0.22 + 0.09 * Math.sin(3.1 * x + 0.6) + 0.05 * Math.sin(7.3 * x)]
  })
  const peak: V2[] = [[p.x0 + 0.15, p.y0 + 0.28], [p.x0 + 0.62, p.y0 + 0.66], [p.x0 + 0.92, p.y0 + 0.4], [p.x0 + 1.18, p.y0 + 0.58], [p.x0 + 1.5, p.y0 + 0.3]]
  return [
    { pts: rect(p.x0, p.y0, p.x1, p.y1), role: 'line', closed: true },
    { pts: hills, role: 'dim' },
    { pts: peak, role: 'dim' },
    { pts: circle([p.x1 - 0.3, p.y1 - 0.22], 0.1, 24), role: 'line', closed: true },
  ]
}
export const CAPTION_WORDS = [0.32, 0.22, 0.4, 0.18, 0.3]
export const captionRow = (): V2[] => {
  let x = -0.95
  return CAPTION_WORDS.map((w) => {
    const c: V2 = [x + w / 2, -0.48]
    x += w + 0.07
    return c
  })
}

/** Chat: two bubbles, each a row of word capsules. */
export const BUBBLES = [
  { x0: -0.98, y0: 0.18, x1: 0.42, y1: 0.66, tail: [[-0.78, 0.18], [-0.86, 0.04], [-0.62, 0.18]] as V2[], words: [0.28, 0.4, 0.22, 0.3] },
  { x0: -0.34, y0: -0.6, x1: 0.98, y1: -0.12, tail: [[0.62, -0.6], [0.86, -0.74], [0.8, -0.6]] as V2[], words: [0.34, 0.2, 0.36] },
]
export function chatStrokes(): Stroke[] {
  return BUBBLES.flatMap((b) => [
    { pts: rounded(b.x0, b.y0, b.x1, b.y1, 0.14), role: 'line' as const, closed: true },
    { pts: b.tail, role: 'line' as const },
  ])
}
export function bubbleWords(k: number): { c: V2; w: number }[] {
  const b = BUBBLES[k]
  let x = b.x0 + 0.14
  const y = (b.y0 + b.y1) / 2
  return b.words.map((w) => {
    const c: V2 = [x + w / 2, y]
    x += w + 0.06
    return { c, w }
  })
}

/** Arm: a three-link planar arm over a table with three blocks (shapes vary, as in the benchmark). */
export const TABLE_Y = -0.62
export const ARM = { base: [-0.62, TABLE_Y + 0.12] as V2, l1: 0.64, l2: 0.6, grip: 0.14 }
export const BLOCKS = [
  { c: [-0.08, TABLE_Y + 0.1] as V2, w: 0.2, h: 0.2, shape: 'square' as const }, // to be lifted (red in the benchmark)
  { c: [0.6, TABLE_Y + 0.08] as V2, w: 0.34, h: 0.16, shape: 'slab' as const }, // the base (blue)
  { c: [0.98, TABLE_Y + 0.11] as V2, w: 0.2, h: 0.22, shape: 'tri' as const }, // ignored (green)
]
export function blockOutline(k: number, c: V2): V2[] {
  const b = BLOCKS[k]
  if (b.shape === 'tri') return [[c[0] - b.w / 2, c[1] - b.h / 2], [c[0] + b.w / 2, c[1] - b.h / 2], [c[0], c[1] + b.h / 2]]
  return rect(c[0] - b.w / 2, c[1] - b.h / 2, c[0] + b.w / 2, c[1] + b.h / 2)
}
/** Planar two-link inverse kinematics (elbow up) to put the wrist at `p`; returns joints. */
export function armPose(p: V2): { elbow: V2; wrist: V2; tip: V2 } {
  const [bx, by] = ARM.base
  const dx = p[0] - bx
  const dy = p[1] - by
  const d = Math.min(ARM.l1 + ARM.l2 - 1e-3, Math.max(0.05, Math.hypot(dx, dy)))
  const a = Math.atan2(dy, dx)
  const cosB = (ARM.l1 * ARM.l1 + d * d - ARM.l2 * ARM.l2) / (2 * ARM.l1 * d)
  const b = Math.acos(Math.min(1, Math.max(-1, cosB)))
  const t1 = a + b
  const elbow: V2 = [bx + ARM.l1 * Math.cos(t1), by + ARM.l1 * Math.sin(t1)]
  const wrist: V2 = [elbow[0] + (p[0] - elbow[0]) * (ARM.l2 / Math.hypot(p[0] - elbow[0], p[1] - elbow[1])), elbow[1] + (p[1] - elbow[1]) * (ARM.l2 / Math.hypot(p[0] - elbow[0], p[1] - elbow[1]))]
  return { elbow, wrist, tip: [wrist[0], wrist[1] - ARM.grip] }
}
export const ARM_REST: V2 = [0.2, 0.08]
/**
 * The arm's pick-and-place along u in 0..1: over the square, down, lift, over the slab, down,
 * release, back to rest. Returns the wrist target and where the lifted block is.
 */
export function armMotion(u: number): { wrist: V2; block: V2; open: number } {
  const sq = BLOCKS[0].c
  const slab = BLOCKS[1].c
  const above = (c: V2, h: number): V2 => [c[0], c[1] + h]
  const keys: [number, V2][] = [
    [0, ARM_REST],
    [0.18, above(sq, 0.42)],
    [0.3, above(sq, 0.25)],
    [0.45, above(sq, 0.5)],
    [0.62, above(slab, 0.6)],
    [0.74, above(slab, 0.43)],
    [0.86, above(slab, 0.62)],
    [1, ARM_REST],
  ]
  const x = clamp01(u)
  let i = 0
  while (i < keys.length - 2 && x > keys[i + 1][0]) i++
  const w = smooth((x - keys[i][0]) / (keys[i + 1][0] - keys[i][0]))
  const wrist = lerp2(keys[i][1], keys[i + 1][1], w)
  const held = x >= 0.3 && x < 0.74
  const placed = x >= 0.74
  const block: V2 = held ? [wrist[0], wrist[1] - ARM.grip - BLOCKS[0].h / 2] : placed ? [slab[0], slab[1] + BLOCKS[1].h / 2 + BLOCKS[0].h / 2] : sq
  const open = x < 0.26 || x > 0.76 ? 1 : 0
  return { wrist, block, open }
}

// ----- token data (illustrative ids in the right ranges) ---------------------------------------------------
export type Tok = { kind: 'patch' | 'word' | 'bin' | 'button' | 'sep'; id: number; from: number }
/** Tokens each world drops onto the ruler in the core, in falling order. */
export function worldTokens(): Tok[] {
  const r = rng(2205)
  const toks: Tok[] = []
  const word = (from: number) => toks.push({ kind: 'word', id: Math.floor(600 + r() * 30800), from })
  const patch = (from: number) => toks.push({ kind: 'patch', id: -1, from })
  const bin = (from: number, v: number) => toks.push({ kind: 'bin', id: TEXT_IDS + binOf(v), from })
  // interleave the four worlds so beads fall from all of them at once
  for (let k = 0; k < 6; k++) {
    patch(0)
    if (k === 2) toks.push({ kind: 'button', id: 3 + Math.floor(r() * 14), from: 0 })
    if (k < 3) patch(1)
    word(1)
    word(2)
    if (k < 3) patch(3)
    bin(3, -0.9 + 1.8 * r())
  }
  return toks
}

/**
 * The arm's context as it feeds the ring: a prompt (one demonstrated timestep: camera patches,
 * joint bins, separator, action bins), then the current timestep's observation and separator.
 * The action that follows is written by the model (ACTION_BINS).
 */
export const PROMPT_LEN = 9
export function armStream(): Tok[] {
  const r = rng(77)
  const out: Tok[] = []
  const obs = () => {
    for (let i = 0; i < 3; i++) out.push({ kind: 'patch', id: -1, from: 3 })
    for (let i = 0; i < 2; i++) out.push({ kind: 'bin', id: TEXT_IDS + binOf(-0.6 + 1.2 * r()), from: 3 })
    out.push({ kind: 'sep', id: -1, from: 3 })
  }
  obs()
  for (let i = 0; i < 3; i++) out.push({ kind: 'bin', id: TEXT_IDS + binOf(-0.8 + 1.6 * r()), from: 3 })
  obs()
  return out
}
/** The three action tokens the model writes (bins near the glow's peak). */
export const ACTION_BINS = [672, 701, 688]
/** A chat context: word tokens, ending where the next word is written. */
export function chatStream(): Tok[] {
  const r = rng(31)
  return Array.from({ length: 16 }, () => ({ kind: 'word' as const, id: Math.floor(500 + r() * 31000), from: 2 }))
}
export const NEXT_WORD = 19300

// ----- the composed reel: the context row and its two contexts ---------------------------------------------
/** One task's context, left to right in time, read by the ring from below. */
export const CONTEXT = { y: -2.1, x0: -3.3, slot: 0.245, slots: 27 }
export const ctxX = (i: number) => CONTEXT.x0 + i * CONTEXT.slot
/** The arm's prompt: one demonstrated timestep at the head of its context (camera patches, joint
 * readings, separator, action). */
export const ARM_PROMPT = 9
/**
 * The arm's context: the prompt, one earlier timestep, then the current observation and separator.
 * Kinds only; ids are illustrative points in the right ranges. The next tokens are the action's.
 */
export function armContext(): Tok[] {
  const r = rng(77)
  const out: Tok[] = []
  const obs = () => {
    for (let i = 0; i < 3; i++) out.push({ kind: 'patch', id: -1, from: 3 })
    for (let i = 0; i < 2; i++) out.push({ kind: 'bin', id: TEXT_IDS + binOf(-0.6 + 1.2 * r()), from: 3 })
    out.push({ kind: 'sep', id: -1, from: 3 })
  }
  const act = () => {
    for (let i = 0; i < 3; i++) out.push({ kind: 'bin', id: TEXT_IDS + binOf(-0.8 + 1.6 * r()), from: 3 })
  }
  obs()
  act()
  obs()
  act()
  obs()
  return out
}
/** A chat context: subword tokens, ending where the reply's next word is written. */
export function chatContext(): Tok[] {
  const r = rng(31)
  return Array.from({ length: 26 }, () => ({ kind: 'word' as const, id: Math.floor(500 + r() * 31000), from: 2 }))
}
/** The written tokens: two action bins in the core's second cue, a word, then the action's last bin. */
export const WRITTEN = { arm: [TEXT_IDS + 672, TEXT_IDS + 701, TEXT_IDS + 688], word: 19300 }

/** Chat and caption fill at rest (whole capsules), and the chat after the written word. */
export const CHAT_REST = 5 / 7
export const CHAT_MORE = 6 / 7
export const CAPTION_REST = 3 / 5
/** The arm's pick-and-place phase (armMotion u) on the first and last frame: reaching for the block.
 * The closing twenty actions carry it here from rest, one step per tick. */
export const ARM_LOOP = 0.15
/** Lifted in the hook, placed on the slab when the core's torque is written. */
export const ARM_LIFTED = 0.45
export const ARM_PLACED = 0.76

// ----- evidence: the values the charts must show (checked against the storyboard at render time) ------
/** Fig. 8 (v1 p. 11): last points of the three curves, read by pixel measurement (read_fig8.py). */
export const FIG8 = { m79: 0.454, m364: 0.594, b118: 0.647 }
/** §4.1 and §5.5: ALE Atari games at or above the average human score. */
export const ATARI = { games: 51, gato: 23, specialist: 44 }

/**
 * The core's rain: tokens each world drops onto the ruler, in falling order. Words from the caption
 * and the chat, joint readings and actions from the arm (bins), button presses from the screen (ids
 * 0 to 1,023, shared with the first subwords), and image patches from the screen, the picture and
 * the arm's camera, which have no id. Ids are illustrative points in the right ranges.
 */
export function rainTokens(): (Tok & { delay: number })[] {
  const r = rng(2205)
  const out: (Tok & { delay: number })[] = []
  const add = (kind: Tok['kind'], from: number, id: number) => out.push({ kind, from, id, delay: r() })
  for (let i = 0; i < 6; i++) add('patch', 0, -1)
  for (let i = 0; i < 3; i++) add('button', 0, Math.floor(r() * BINS))
  for (let i = 0; i < 6; i++) add('patch', 1, -1)
  for (let i = 0; i < 9; i++) add('word', 1, Math.floor(400 + r() * 31400))
  for (let i = 0; i < 14; i++) add('word', 2, Math.floor(400 + r() * 31400))
  for (let i = 0; i < 6; i++) add('patch', 3, -1)
  for (let i = 0; i < 14; i++) add('bin', 3, TEXT_IDS + binOf(-0.85 + 1.7 * r()))
  return out.sort((a, b) => a.delay - b.delay)
}
