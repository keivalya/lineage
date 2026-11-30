/**
 * The Gato world for one frame. The caller (reel or styleframe) resolves every quantity into a
 * WorldFrame; this file only draws: the ring of weights with its dial, the four worlds, the threads
 * and their beads, the token-id ruler, the next-token glow and rays, and the context row the ring
 * reads. Two buffers, two draw calls (additive, so light adds where lines cross), plus HTML labels.
 */
import { FONT } from '@lineage/fonts'
import { hex, palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import {
  ARM, armMotion, armPose, BINS, binX, blockOutline, BLOCKS, BOX, BUTTON, ballAt, bubbleWords, capsule, captionRow, CAPTION_WORDS, chatStrokes, clamp01,
  CONTEXT, ctxX, idX, lerp, lerp2, MAG, pictureStrokes, PROMPT_LEN, rect, ringChords, RULER, screenStrokes, SCREEN, smooth, STREAM, type Stroke, TABLE_Y, TEXT_IDS, threadPoint,
  tickAngle, TICKS, type Tok, type V2, VOCAB,
} from './geometry'
import { Lines, PtBuf, type Rgb, SegBuf, Sprites } from './gl'

const mixc = (a: Rgb, b: Rgb, u: number): Rgb => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
export const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
export const C = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  cream: mixc(hex(palette.ink), hex(palette.diffusion), 0.28),
  blue: hex(palette.tokens),
  gold: hex(palette.diffusion),
  coral: hex(palette.object),
  hair: hex('#2A3550'),
}
export const SHADOW = `0 0 14px ${palette.ground}, 0 0 5px ${palette.ground}, 0 0 2px ${palette.ground}`
export const toPx = (x: number, y: number): [number, number] => [540 + x * 120, 960 - y * 120]

export type Ring = { c: V2; r: number; rot: number; amount: number; pulse: number }
export type WorldFrame = {
  alpha: number
  /** split 0: one ring; 1: four small rings, one per world, at `splitAt`. `dial` is the tick
   * radius (defaults to 1.12 r); `sweep` in 0..1 lights the twenty ticks in turn. */
  ring: Ring & { split: number; splitAt: V2[]; splitR: number; ticks: number; sweep: number; dial?: number }
  /** focus 0..1 per world (1 = full light), glow a brief extra brightness per world. */
  worlds: { pos: V2[]; scale: number; amount: number; focus: number[]; glow?: number[] }
  pose: { ball: number; caption: number; chat: number; arm: number; button: number; sway: V2 }
  threads: { amount: number; phase: number }
  ruler: { draw: number; mag: number; lit: number }
  falls: { u: number; amount: number } | null
  stream: { amount: number; fill: number; mode: number; prompt: number; armWritten: number; chatWritten: number; pulse: number }
  /** bins: where the next-token mass is, 0 spread over the subwords, 1 in the bin band. */
  rays: { amount: number; bins: number; spread: number; write: number; writeKind: 'word' | 'bin' }
  /** The context row of the composed reel (absent in the styleframes). */
  context?: ContextFrame
}
export type ContextFrame = {
  /** visibility of the arm's and the chat's context (crossfaded) */
  arm: number
  chat: number
  /** 0..1 of the arm's tokens shown, left to right */
  fill: number
  armWritten: number
  chatWritten: number
  prompt: number
  /** brightness of the lines from the context into the ring */
  read: number
  /** a horizontal slide of the row (units), used when the contexts swap */
  slide: number
}

// ----- small drawing helpers ---------------------------------------------------------------------------------
type Xf = (p: V2) => V2
const square = (s: SegBuf, c: V2, h: number, col: Rgb) => {
  s.seg(c[0] - h, c[1] - h, c[0] + h, c[1] - h, col)
  s.seg(c[0] + h, c[1] - h, c[0] + h, c[1] + h, col)
  s.seg(c[0] + h, c[1] + h, c[0] - h, c[1] + h, col)
  s.seg(c[0] - h, c[1] + h, c[0] - h, c[1] - h, col)
}
/** A token bead by kind: patch square (dim, no id), word capsule, bin tick, button dot, separator. */
export function bead(s: SegBuf, p: PtBuf, kind: Tok['kind'], c: V2, k: number, size = 1) {
  if (!(k > 0.003)) return
  if (kind === 'patch') {
    square(s, c, 0.055 * size, k3(C.muted, 0.75 * k))
    p.add(c[0], c[1], k3(C.muted, 0.25 * k), 5 * size)
  } else if (kind === 'word') {
    s.poly(capsule(c[0], c[1], 0.17 * size, 0.09 * size), () => k3(C.ink, 0.85 * k), true)
  } else if (kind === 'bin') {
    s.seg(c[0], c[1] - 0.07 * size, c[0], c[1] + 0.07 * size, k3(C.blue, 1.3 * k))
    s.seg(c[0] + 0.006, c[1] - 0.07 * size, c[0] + 0.006, c[1] + 0.07 * size, k3(C.blue, 0.6 * k))
    p.add(c[0], c[1], k3(C.blue, 0.75 * k), 9 * size)
  } else if (kind === 'button') {
    p.add(c[0], c[1], k3(C.blue, 1.0 * k), 12 * size)
  } else if (kind === 'sep') {
    s.seg(c[0], c[1] - 0.1 * size, c[0], c[1] + 0.1 * size, k3(C.gold, 1.2 * k))
    s.seg(c[0] + 0.006, c[1] - 0.1 * size, c[0] + 0.006, c[1] + 0.1 * size, k3(C.gold, 0.6 * k))
  }
}

function drawRing(s: SegBuf, p: PtBuf, g: Ring, ticks: number, sweep: number, dial?: number) {
  const A = g.amount
  if (A <= 0.003) return
  const chords = ringChords(g.rot)
  const glow = 0.075 * (1 + 0.9 * g.pulse) * A
  for (const [a, b, f] of chords) {
    const col = k3(f === 1 ? C.cream : mixc(C.cream, C.ink, 0.5), glow * (f === 2 ? 0.8 : 1))
    s.seg(g.c[0] + a[0] * g.r, g.c[1] + a[1] * g.r, g.c[0] + b[0] * g.r, g.c[1] + b[1] * g.r, col)
  }
  // rim
  const rim: V2[] = Array.from({ length: 96 }, (_, i) => [g.c[0] + g.r * Math.cos((2 * Math.PI * i) / 96), g.c[1] + g.r * Math.sin((2 * Math.PI * i) / 96)])
  s.poly(rim, () => k3(C.cream, 0.22 * A * (1 + 0.6 * g.pulse)), true)
  // twenty ticks on a dial: one second at 20 Hz
  if (ticks > 0.003) {
    const D = dial ?? g.r * 1.12
    for (let k = 0; k < TICKS; k++) {
      const a = tickAngle(k)
      // the sweep lights tick k as it passes; each tick then decays over about five ticks
      let lit = 0
      if (sweep >= 0) {
        const since = sweep * TICKS - k
        lit = since >= 0 ? Math.exp(-since / 5) : 0
      }
      const r0 = D * 0.965
      const r1 = D * (1.035 + 0.05 * lit)
      const col = mixc(C.muted, C.gold, lit)
      s.seg(g.c[0] + r0 * Math.cos(a), g.c[1] + r0 * Math.sin(a), g.c[0] + r1 * Math.cos(a), g.c[1] + r1 * Math.sin(a), k3(col, (0.55 + 1.2 * lit) * ticks * A))
      if (lit > 0.02) p.add(g.c[0] + r1 * Math.cos(a), g.c[1] + r1 * Math.sin(a), k3(C.gold, 0.9 * lit * ticks * A), 10)
    }
  }
}

/** A polyline drawn twice, one pixel apart, so line art holds up at phone size. */
export function thick(s: SegBuf, pts: V2[], col: Rgb, closed = false, off = 0.0075) {
  s.poly(pts, () => col, closed)
  s.poly(pts.map(([x, y]) => [x + off, y - off] as V2), () => k3(col, 0.6), closed)
}
function strokes(s: SegBuf, list: Stroke[], xf: Xf, k: number) {
  for (const st of list) {
    const col = st.role === 'object' ? C.coral : st.role === 'dim' ? C.muted : st.role === 'action' ? C.blue : C.ink
    const w = st.role === 'dim' ? 0.6 : st.role === 'line' ? 0.7 : 0.9
    if (st.role === 'dim') s.poly(st.pts.map(xf), () => k3(col, w * k), st.closed)
    else thick(s, st.pts.map(xf), k3(col, w * k), st.closed)
  }
}

/** One world at centre `c` with scale `sc`. Poses come from f.pose. */
export function drawWorld(s: SegBuf, p: PtBuf, w: number, c: V2, sc: number, f: WorldFrame, focus: number, glow: number) {
  const A = f.worlds.amount * f.alpha * (0.45 + 0.55 * focus) * (1 + glow)
  if (A <= 0.003) return
  const xf: Xf = ([x, y]) => [c[0] + x * sc, c[1] + y * sc]
  const ps = (sz: number) => sz * Math.max(0.55, sc)
  if (w === 0) {
    strokes(s, screenStrokes(), xf, A)
    // coarse dot grid inside the screen
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 6; j++) {
        const q = xf([lerp(SCREEN.x0 + 0.12, SCREEN.x1 - 0.12, i / 11), lerp(SCREEN.y0 + 0.32, SCREEN.y1 - 0.1, j / 5)])
        p.add(q[0], q[1], k3(C.muted, 0.16 * A), ps(3))
      }
    const b = xf(ballAt(f.pose.ball))
    p.add(b[0], b[1], k3(C.ink, 1.1 * A), ps(9))
    const bt = xf(BUTTON)
    if (f.pose.button > 0.01) p.add(bt[0], bt[1], k3(C.blue, 1.2 * f.pose.button * A), ps(16))
  } else if (w === 1) {
    strokes(s, pictureStrokes(), xf, A)
    const n = CAPTION_WORDS.length
    captionRow().forEach((cc, i) => {
      const on = clamp01(f.pose.caption * n - i + 1e-6)
      if (on > 0.01) s.poly(capsule(cc[0], cc[1], CAPTION_WORDS[i], 0.13).map(xf), () => k3(C.ink, 0.85 * on * A), true)
    })
  } else if (w === 2) {
    strokes(s, chatStrokes(), xf, A)
    const words = [...bubbleWords(0), ...bubbleWords(1)]
    words.forEach((wd, i) => {
      const on = clamp01(f.pose.chat * words.length - i + 1e-6)
      if (on > 0.01) s.poly(capsule(wd.c[0], wd.c[1], wd.w, 0.12).map(xf), () => k3(C.ink, 0.8 * on * A), true)
    })
  } else {
    // table, blocks, arm
    const tl = [xf([-0.98, TABLE_Y]), xf([1.12, TABLE_Y])]
    s.seg(tl[0][0], tl[0][1], tl[1][0], tl[1][1], k3(C.muted, 0.6 * A))
    const m = armMotion(f.pose.arm)
    if (f.pose.arm <= 0) m.wrist = [m.wrist[0] + f.pose.sway[0], m.wrist[1] + f.pose.sway[1]]
    BLOCKS.forEach((_, k) => {
      const at = k === 0 ? m.block : BLOCKS[k].c
      thick(s, blockOutline(k, at).map(xf), k3(C.coral, 0.95 * A), true)
    })
    const pose = armPose(m.wrist)
    const base = xf(ARM.base)
    const el = xf(pose.elbow)
    const wr = xf(pose.wrist)
    // pedestal under the shoulder
    const bx = ARM.base[0]
    thick(s, [xf([bx - 0.17, TABLE_Y]), xf([bx - 0.09, ARM.base[1] - 0.02]), xf([bx + 0.09, ARM.base[1] - 0.02]), xf([bx + 0.17, TABLE_Y])], k3(C.ink, 0.62 * A))
    // links as slender outlines, joints as small circles
    const link = (a: V2, b: V2, hw: number) => {
      const dx = b[0] - a[0]
      const dy = b[1] - a[1]
      const d = Math.hypot(dx, dy) || 1
      const nx = (-dy / d) * hw * sc
      const ny = (dx / d) * hw * sc
      s.seg(a[0] + nx, a[1] + ny, b[0] + nx, b[1] + ny, k3(C.ink, 0.82 * A))
      s.seg(a[0] - nx, a[1] - ny, b[0] - nx, b[1] - ny, k3(C.ink, 0.82 * A))
    }
    link(base, el, 0.032)
    link(el, wr, 0.026)
    const ring = (q: V2, r: number, k: number) => s.poly(Array.from({ length: 18 }, (_, i) => [q[0] + r * sc * Math.cos((2 * Math.PI * i) / 18), q[1] + r * sc * Math.sin((2 * Math.PI * i) / 18)] as V2), () => k3(C.ink, k * A), true)
    ring(base, 0.05, 0.9)
    ring(el, 0.042, 0.9)
    ring(wr, 0.034, 0.9)
    for (const j of [base, el, wr]) p.add(j[0], j[1], k3(C.ink, 0.45 * A), ps(6))
    // gripper: a wrist plate and two fingers with inward tips, open or closed
    const g = 0.05 + 0.06 * m.open
    const fx = (dx: number, y: number) => xf([pose.wrist[0] + dx, pose.wrist[1] + y])
    s.seg(...fx(-g - 0.02, -0.035), ...fx(g + 0.02, -0.035), k3(C.ink, 0.85 * A))
    s.seg(...fx(0, 0), ...fx(0, -0.035), k3(C.ink, 0.85 * A))
    for (const side of [-1, 1]) {
      thick(s, [fx(side * g, -0.035), fx(side * g, -ARM.grip), fx(side * (g - 0.025), -ARM.grip - 0.012)], k3(C.ink, 0.8 * A))
    }
  }
}

/** Where world w's thread meets its ring (one ring, or its own ring while split). */
export function threadOf(f: WorldFrame, w: number, s: number): V2 {
  const sp = f.ring.split
  const ringFor = { c: lerp2(f.ring.c, f.ring.splitAt[w], smooth(sp)), r: lerp(f.ring.r, f.ring.splitR, smooth(sp)) }
  return threadPoint(f.worlds.pos[w], f.worlds.scale, ringFor, s, 0.32 * (1 - 0.6 * sp))
}

/** Beads travelling the four threads, in (world to ring) and out (ring to world). */
function drawThreads(s: SegBuf, p: PtBuf, f: WorldFrame) {
  const A = f.threads.amount * f.alpha
  if (A <= 0.003) return
  const inKind: Tok['kind'][] = ['patch', 'patch', 'word', 'patch']
  const outKind: Tok['kind'][] = ['button', 'word', 'word', 'bin']
  for (let w = 0; w < 4; w++) {
    const pts: V2[] = Array.from({ length: 33 }, (_, i) => threadOf(f, w, i / 32))
    s.poly(pts, () => k3(C.cream, 0.13 * A))
    const n = 4
    for (let j = 0; j < n; j++) {
      const u = (((f.threads.phase + j / n + w * 0.13) % 1) + 1) % 1
      const fade = Math.sin(Math.PI * u)
      bead(s, p, inKind[w], threadOf(f, w, u), A * fade, 0.8)
      const v = (((f.threads.phase + j / n + 0.5 / n + w * 0.29) % 1) + 1) % 1
      bead(s, p, outKind[w], threadOf(f, w, 1 - v), A * Math.sin(Math.PI * v), 0.8)
    }
  }
}

// ----- the ruler ------------------------------------------------------------------------------------------
/** Token ids lit on the ruler (falling tokens that have landed, or a written token). */
export type Lit = { x: number; kind: Tok['kind']; amt: number; mag?: number; flash?: number }

function drawRuler(s: SegBuf, p: PtBuf, f: WorldFrame, lit: Lit[]) {
  const A = f.alpha
  const d = f.ruler.draw
  if (d <= 0.003) return
  const xEnd = lerp(RULER.x0, RULER.x1, d)
  const y = RULER.y
  const xb = idX(TEXT_IDS)
  // subword range: a cream hairline with a faint comb, one tooth per 1,000 ids
  s.seg(RULER.x0, y, Math.min(xEnd, xb), y, k3(C.cream, 0.55 * A))
  for (let i = 0; i <= 32; i++) {
    const x = idX((TEXT_IDS * i) / 32)
    if (x > xEnd) break
    const h = i % 8 === 0 ? 0.07 : 0.035
    s.seg(x, y - h, x, y, k3(C.muted, 0.45 * A))
  }
  // the bin band: 1,024 ids at the far right, drawn bright and thick
  if (xEnd > xb) {
    for (let j = 0; j < 7; j++) {
      const yy = y - 0.03 + j * 0.01
      s.seg(xb, yy, Math.min(xEnd, RULER.x1), yy, k3(C.blue, 0.55 * A))
    }
  }
  // discrete actions share ids 0..1,023 with the first subwords: a thin blue underline at the far left
  s.seg(RULER.x0, y - 0.05, idX(BINS), y - 0.05, k3(C.blue, 0.8 * A * d))
  // end caps
  s.seg(RULER.x0, y - 0.09, RULER.x0, y + 0.05, k3(C.muted, 0.6 * A))
  if (d > 0.99) s.seg(RULER.x1, y - 0.09, RULER.x1, y + 0.05, k3(C.muted, 0.6 * A))
  // lit ids: emission lines
  for (const l of lit) {
    if (l.amt <= 0.003) continue
    const col = l.kind === 'word' ? C.ink : C.blue
    const fl = l.flash ?? 0
    const top = 0.2 + 0.14 * fl
    s.seg(l.x, y - 0.07, l.x, y + top, k3(col, 0.35 * (1 + fl) * l.amt * A), k3(col, (0.95 + 0.8 * fl) * l.amt * A))
    s.seg(l.x + 0.007, y - 0.03, l.x + 0.007, y + top * 0.8, k3(col, 0.45 * l.amt * A))
    p.add(l.x, y + 0.03, k3(col, (0.45 + 0.9 * fl) * l.amt * A), 7 + 10 * fl)
  }
  // the magnified band (styleframe B only)
  const m = f.ruler.mag
  if (m > 0.003) {
    const ym = MAG.y
    const mx1 = lerp(MAG.x0, MAG.x1, smooth(m))
    s.seg(xb, y - 0.05, lerp(xb, MAG.x0, smooth(m)), lerp(y - 0.05, ym + 0.02, smooth(m)), k3(C.blue, 0.3 * A * m))
    s.seg(RULER.x1, y - 0.05, RULER.x1, lerp(y - 0.05, ym + 0.02, smooth(m)), k3(C.blue, 0.3 * A * m))
    s.seg(MAG.x0, ym, mx1, ym, k3(C.blue, 0.75 * A * m))
    for (let b = 0; b <= BINS; b += 16) {
      const x = lerp(MAG.x0, MAG.x1, b / BINS)
      if (x > mx1 + 1e-6) break
      const h = b % 128 === 0 ? 0.08 : 0.04
      s.seg(x, ym - h, x, ym, k3(C.blue, (b % 128 === 0 ? 0.65 : 0.4) * A * m))
    }
    for (const l of lit) {
      if (l.mag === undefined || l.amt <= 0.003) continue
      s.seg(l.mag, ym, l.mag, ym + 0.12, k3(C.blue, 1.0 * l.amt * A * m))
      p.add(l.mag, ym + 0.02, k3(C.blue, 0.6 * l.amt * A * m), 8)
    }
  }
}

// ----- next-token glow and rays ---------------------------------------------------------------------------------
/** An illustrative next-word distribution: a few likely words of uneven probability over a low floor. */
const WORD_PEAKS: [number, number, number][] = [
  [1300, 0.55, 420], [3900, 0.35, 700], [6200, 0.8, 380], [8800, 0.3, 900], [11500, 0.5, 520], [14100, 0.42, 650],
  [16600, 0.28, 800], [19300, 1.0, 360], [21700, 0.38, 600], [24400, 0.6, 450], [27200, 0.3, 850], [29900, 0.45, 520],
]
const BIN_PEAK = TEXT_IDS + 690
const gauss = (x: number, c: number, s: number) => Math.exp(-(((x - c) / s) ** 2))
/**
 * Height of the next-token glow over id `id` (world units), an illustrative shape: spread over the
 * subwords when `bins` is 0, gathered in the bin band when it is 1. In between, the light travels
 * across the ruler toward the band. `spread` only matters for styleframe B.
 */
export function density(id: number, bins: number, spread = 1): number {
  let wd = 0.12 + 0.05 * Math.sin(id / 900) * Math.sin(id / 2300)
  for (const [c, h, w] of WORD_PEAKS) wd += h * gauss(id, c, w)
  wd = (wd * (0.35 + 0.65 * spread) + 0.3 * (1 - spread)) * (id >= TEXT_IDS ? 0.06 : 1)
  const text = 0.3 * Math.min(1.2, wd)
  const bin = id >= TEXT_IDS ? 0.56 * gauss(id, BIN_PEAK, 95) + 0.12 * gauss(id, BIN_PEAK, 320) : 0
  const travel = Math.sin(Math.PI * clamp01(bins)) * 0.22 * gauss(id, lerp(16000, 32300, bins), lerp(6000, 700, bins))
  return (1 - bins) * text + bins * bin + travel
}
/** Ids sampled for the glow: coarse over the subwords, fine inside the bin band. */
const GLOW_IDS: number[] = [...Array.from({ length: 240 }, (_, i) => (TEXT_IDS * i) / 240), ...Array.from({ length: 97 }, (_, i) => TEXT_IDS + (BINS * i) / 96)]
export const RAY_TARGETS: number[] = [
  ...Array.from({ length: 56 }, (_, i) => (TEXT_IDS * (i + 0.5)) / 56),
  ...Array.from({ length: 14 }, (_, i) => TEXT_IDS + (BINS * (i + 0.5)) / 14),
]

function drawRays(s: SegBuf, p: PtBuf, f: WorldFrame, ringC: V2, ringR: number) {
  const A = f.rays.amount * f.alpha
  if (A <= 0.003) return
  const { bins, spread } = f.rays
  // rays from the top arc of the ring to ids on the ruler: one probability for every id
  for (const id of RAY_TARGETS) {
    const x = idX(id)
    const ang = Math.PI / 2 + lerp(0.78, -0.78, (x - RULER.x0) / (RULER.x1 - RULER.x0))
    const a: V2 = [ringC[0] + ringR * 1.03 * Math.cos(ang), ringC[1] + ringR * 1.03 * Math.sin(ang)]
    const h = density(id, bins, spread)
    const k = (0.05 + 2.2 * h) * A
    const col = id >= TEXT_IDS ? C.blue : C.cream
    s.seg(a[0], a[1], x, RULER.y - 0.07, k3(col, 0.14 * k), k3(col, 0.5 * k))
  }
  // the glow over the ruler: a curve, filled with fine vertical lines
  const y0 = RULER.y + 0.07
  let prev: V2 | null = null
  GLOW_IDS.forEach((id, i) => {
    const h = Math.min(0.62, density(id, bins, spread))
    const x = idX(id)
    const col = id >= TEXT_IDS ? C.blue : C.cream
    const q: V2 = [x, y0 + h]
    const lk = Math.min(1, 0.18 + 9 * h) * 0.95 * A // the curve fades where there is almost no probability
    if (prev && i !== 240) s.seg(prev[0], prev[1], q[0], q[1], k3(col, lk))
    if (i === 240 && prev) s.seg(prev[0], prev[1], q[0], q[1], k3(mixc(C.cream, C.blue, 0.5), lk))
    if (h > 0.012 && (id >= TEXT_IDS ? i % 2 === 0 : true)) s.seg(x, y0, x, y0 + h, k3(col, 0.16 * A), k3(col, 0.34 * A))
    if (id >= TEXT_IDS && h > 0.3 && i % 6 === 0) p.add(x, y0 + h * 0.7, k3(C.blue, 0.22 * A * (h - 0.3)), 26)
    prev = q
  })
  // and over the magnified band (styleframe B)
  if (bins > 0.01 && f.ruler.mag > 0.01) {
    const mp: V2[] = []
    for (let b = 0; b <= BINS; b += 4) mp.push([binX(b), MAG.y + 0.05 + Math.min(0.6, 0.6 * density(TEXT_IDS + b, 1, 0)) * bins])
    s.poly(mp, () => k3(C.blue, 1.0 * A * f.ruler.mag))
  }
}

// ----- the context row (composed reel) -----------------------------------------------------------------------
/** Where the line from context slot x enters the ring's lower arc. */
const fanAngle = (x: number, j: number) => -Math.PI / 2 + lerp(-1.15, 1.15, clamp01((x - CONTEXT.x0) / (ctxX(CONTEXT.slots - 1) - CONTEXT.x0))) + (j - 0.5) * 0.16

function drawContext(s: SegBuf, p: PtBuf, f: WorldFrame, arm: Tok[], chat: Tok[], ringC: V2, ringR: number) {
  const cx = f.context
  if (!cx) return
  const A = f.alpha
  const y = CONTEXT.y
  const row = (toks: Tok[], vis: number, shown: (i: number) => number, written: number, writtenKind: Tok['kind']) => {
    if (vis <= 0.003) return
    const all = [...toks]
    const nw = Math.ceil(written - 1e-6)
    for (let j = 0; j < nw; j++) all.push({ kind: writtenKind, id: -1, from: -1 })
    all.forEach((t, i) => {
      const isW = i >= toks.length
      const on = isW ? clamp01(written - (i - toks.length)) : shown(i)
      if (on <= 0.003) return
      const x = ctxX(i) + cx.slide
      const k = A * vis * on * (isW ? 1.25 : 1)
      const size = t.kind === 'word' ? 0.8 + 0.45 * (((i * 2654435761) >>> 0) % 1000) / 1000 : 1
      if (t.kind === 'word') s.poly(capsule(x, y + 0.1 * (1 - smooth(on)), 0.17 * size, 0.09), () => k3(C.ink, 0.85 * k), true)
      else bead(s, p, t.kind, [x, y + 0.1 * (1 - smooth(on))], k, 1)
      // lines into the ring: the context is read all at once
      if (cx.read > 0.003) {
        for (let j = 0; j < 2; j++) {
          const a = fanAngle(x, j)
          const q: V2 = [ringC[0] + ringR * 1.02 * Math.cos(a), ringC[1] + ringR * 1.02 * Math.sin(a)]
          const col = t.kind === 'bin' ? C.blue : t.kind === 'sep' ? C.gold : C.cream
          s.seg(x, y + 0.11, q[0], q[1], k3(col, 0.05 * cx.read * k), k3(col, 0.11 * cx.read * k))
        }
      }
    })
  }
  const n = arm.length
  row(arm, cx.arm, (i) => clamp01(cx.fill * n - i), cx.armWritten, 'bin')
  row(chat, cx.chat, () => 1, cx.chatWritten, 'word')
  // a hairline under the row
  const vis = Math.max(cx.arm, cx.chat)
  s.seg(CONTEXT.x0 - 0.12, y - 0.19, ctxX(CONTEXT.slots - 1) + 0.12, y - 0.19, k3(C.hair, 1.3 * A * vis))
  // the prompt: a gold bracket over the demonstrated timestep at the head of the arm's context
  if (cx.prompt > 0.003) {
    const k = cx.prompt * A * cx.arm
    const x0 = ctxX(0) - 0.1 + cx.slide
    const x1 = ctxX(PROMPT_LEN - 1) + 0.1 + cx.slide
    const yb = y + 0.21
    s.seg(x0, yb, x1, yb, k3(C.gold, 0.95 * k))
    s.seg(x0, yb, x0, yb - 0.07, k3(C.gold, 0.95 * k))
    s.seg(x1, yb, x1, yb - 0.07, k3(C.gold, 0.95 * k))
  }
}

// ----- the stream of styleframe B ----------------------------------------------------------------------------
export const SLOT = (STREAM.x1 - STREAM.x0) / (STREAM.slots - 1)
export const slotX = (i: number) => STREAM.x0 + i * SLOT

export function drawStream(s: SegBuf, p: PtBuf, f: WorldFrame, arm: Tok[], chat: Tok[], ringC: V2, ringR: number) {
  const A = f.stream.amount * f.alpha
  if (A <= 0.003) return
  const y = STREAM.y
  const mode = f.stream.mode // 0 the arm's context, 1 a chat context
  const n = arm.length
  arm.forEach((t, i) => {
    const on = clamp01(f.stream.fill * n - i)
    bead(s, p, t.kind, [slotX(i), y + 0.12 * (1 - smooth(on))], A * (1 - mode) * on, 1)
  })
  for (let j = 0; j < 3; j++) {
    const on = clamp01(f.stream.armWritten - j)
    const glow = j === 2 ? 1 + 0.8 * f.stream.pulse : 1
    bead(s, p, 'bin', [slotX(n + j), y], A * (1 - mode) * on * glow, 1)
  }
  chat.forEach((t, i) => bead(s, p, t.kind, [slotX(i), y], A * mode, 1))
  if (f.stream.chatWritten > 0) bead(s, p, 'word', [slotX(chat.length), y], A * mode * clamp01(f.stream.chatWritten) * 1.3, 1)
  const top: V2 = [ringC[0], ringC[1] + ringR * 1.02]
  const pts: V2[] = Array.from({ length: 17 }, (_, i) => {
    const u = i / 16
    return [lerp(STREAM.x1 + 0.1, top[0], smooth(u)), lerp(y, top[1], u)]
  })
  s.poly(pts, () => k3(C.cream, 0.3 * A))
  s.seg(STREAM.x0 - 0.08, y - 0.17, STREAM.x1 + 0.1, y - 0.17, k3(C.hair, 1.2 * A))
  if (f.stream.prompt > 0.003) {
    const k = f.stream.prompt * A * (1 - mode)
    const x0 = slotX(0) - 0.09
    const x1 = slotX(PROMPT_LEN - 1) + 0.09
    const yb = y + 0.18
    s.seg(x0, yb, x1, yb, k3(C.gold, 0.95 * k))
    s.seg(x0, yb, x0, yb - 0.07, k3(C.gold, 0.95 * k))
    s.seg(x1, yb, x1, yb - 0.07, k3(C.gold, 0.95 * k))
  }
}

// ----- the frame ----------------------------------------------------------------------------------------------
export type Flying = { kind: Tok['kind']; at: V2; amt: number; size?: number }

export const GatoWorld: React.FC<{ f: WorldFrame; lit: Lit[]; falling: Flying[]; arm: Tok[]; chat: Tok[]; children?: React.ReactNode }> = ({ f, lit, falling, arm, chat, children }) => {
  const segs = new SegBuf(14000)
  const pts = new PtBuf(1400)
  const R = f.ring
  // rings: one, or four on their way out to the worlds
  if (R.split <= 0.001) drawRing(segs, pts, { ...R, amount: R.amount * f.alpha }, R.ticks, R.sweep, R.dial)
  else
    for (let w = 0; w < 4; w++) {
      // four coinciding rings would add up to four times the light: share it while they overlap
      const g: Ring = { c: lerp2(R.c, R.splitAt[w], smooth(R.split)), r: lerp(R.r, R.splitR, smooth(R.split)), rot: R.rot + w * 0.4, amount: R.amount * f.alpha * (0.25 + 0.75 * smooth(clamp01(R.split * 1.6))), pulse: R.pulse }
      drawRing(segs, pts, g, R.ticks * (1 - R.split), -1)
    }
  drawThreads(segs, pts, f)
  for (let w = 0; w < 4; w++) drawWorld(segs, pts, w, f.worlds.pos[w], f.worlds.scale, f, f.worlds.focus[w] ?? 1, f.worlds.glow?.[w] ?? 0)
  drawRuler(segs, pts, f, lit)
  drawRays(segs, pts, f, R.c, R.r)
  if (f.context) drawContext(segs, pts, f, arm, chat, R.c, R.r)
  else drawStream(segs, pts, f, arm, chat, R.c, R.r)
  for (const fl of falling) bead(segs, pts, fl.kind, fl.at, fl.amt * f.alpha, fl.size ?? 0.9)
  return (
    <>
      <FlatStage bloom={0.95} threshold={0.2}>
        <Lines buf={segs} />
        <Sprites buf={pts} />
      </FlatStage>
      {children}
    </>
  )
}

/** A label placed in the stage (px), with a ground-coloured halo so lines behind stay readable. */
export const StageText: React.FC<{ x: number; y: number; text: string; alpha: number; size?: number; color?: string; align?: 'left' | 'right' | 'center'; weight?: number; stretch?: string }> = ({ x, y, text, alpha, size = 28, color = palette.ink, align = 'left', weight = 520, stretch = '82%' }) => {
  if (alpha <= 0.01) return null
  const style: React.CSSProperties = { position: 'absolute', top: y, fontFamily: FONT, fontSize: size, fontWeight: weight, fontStretch: stretch, color, opacity: clamp01(alpha), textShadow: SHADOW, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }
  if (align === 'left') style.left = x
  else if (align === 'right') style.right = 1080 - x
  else {
    style.left = x
    style.transform = 'translateX(-50%)'
  }
  return <div style={style}>{text}</div>
}
export { BOX, rect, VOCAB }
