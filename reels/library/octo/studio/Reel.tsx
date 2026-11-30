/**
 * Octo, composed in Remotion. Visual language: an arc loom. A row of tokens; above it, every pair
 * that Octo's block-wise mask lets attend is a bundle of fine arcs (string art), so the mask itself
 * is the picture.
 *   hook         the loom with a dark block: this example has no wrist camera; a wave of light
 *                travels the arcs and leaps over the block
 *   problem      the arcs straighten into fixed wires fused into one point; a force token has no
 *                slot; the wiring scatters as if re-initialised
 *   core         glyphs emit tokens; arcs grow under the mask; the masked block stays dark; readouts
 *                take light in and give none; a small head draws a 7-trace chunk; the head is swapped
 *                for a 14-trace one; the row opens and force tokens slot in
 *   evidence     the loom leaves; Table I, Berkeley Insertion
 *   implication  the loom returns as it opened; the dark block brightens; the row breathes open and
 *                closes; the last frame is the first
 * Every time comes from out/props.json (measured narration); geometry is geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { FONT } from '@lineage/fonts'
import { SAFE } from '@lineage/layout'
import { Chart, type ChartSpec, Label } from '@lineage/overlays'
import { hex, palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import { ALL_PAIRS, type Kind, type P3, SEQ, type Tok, chunk, layout, rng, spline } from './geometry'
import { Hairlines, type Rgb, SHAPE, SegWriter, SpriteWriter, Sprites } from './gl'

type Props = {
  poster?: boolean
  header: { title: string; credit: string }
  honesty: Honesty[]
  timing: Timing
  events: Record<string, Span>
  chart: ChartSpec
  labels: Record<string, string[]>
  audio: string | null
}

const Y0 = 0.25 // the token row (world units, 120 px each, origin at the frame centre)
const C: Record<Kind | 'slate' | 'noise' | 'muted' | 'ink', Rgb> = {
  task: hex('#F1DFB6'),
  cam: hex(palette.field),
  wrist: hex(palette.field),
  force: hex('#FF7A3C'),
  readout: hex(palette.diffusion),
  slate: hex('#7D8AA8'),
  noise: hex(palette.noise),
  muted: hex(palette.muted),
  ink: hex(palette.ink),
}
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const lerp3 = (a: Rgb, b: Rgb, u: number): Rgb => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
const bell = (t: number, s: Span, rise = 0.25, fall = 0.35) => Math.min(clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))
const pulse = (t: number, s: Span) => (t < s.start || t > s.end ? 0 : Math.sin((Math.PI * (t - s.start)) / Math.max(0.01, s.end - s.start)))

// Arc shape table: a half-ellipse sampled once, scaled per arc.
const ARC_N = 36
const COS = Array.from({ length: ARC_N + 1 }, (_, k) => Math.cos(Math.PI - (Math.PI * k) / ARC_N))
const SIN = Array.from({ length: ARC_N + 1 }, (_, k) => Math.sin(Math.PI - (Math.PI * k) / ARC_N))
const HEADS = 8

const READOUT0 = SEQ.find((t) => t.kind === 'readout' && t.step === 0)!.i
const READOUT1 = SEQ.find((t) => t.kind === 'readout' && t.step === 1)!.i
const blockOf = (kind: Kind, step: number) => SEQ.filter((t) => t.kind === kind && t.step === step)
const blockX = (xs: number[], kind: Kind, step: number) => {
  const b = blockOf(kind, step)
  return b.reduce((a, t) => a + xs[t.i], 0) / b.length
}

/** A drawn state of the loom, all weights 0..1. */
type State = {
  open: number // force tokens inserted (row spacing)
  force: number // force tokens present
  tokens: number // task and camera tokens lit
  readouts: number // readout rings lit
  obsGrow: number // arcs among task and observation tokens: drawn fraction
  roGrow: number // arcs into readouts
  forceGrow: number // arcs touching force tokens
  arcs: number // overall arc brightness
  head7: number
  head14: number
  trace: number // fraction of each trace drawn
  wave: number // -1 off, else the wave front position 0..1 across the row
  flow: number // light running into readouts (0 off)
  flowT: number
  leap: number // arcs that pass over a readout or the masked block, highlighted
  sockets: number // brightness boost on the masked block
  emberSockets: number // empty dashed sockets where force tokens could slot in
  ghost: number // would-be arcs to the missing block, withdrawn by the mask
}

const OPENING: State = { open: 0, force: 0, tokens: 1, readouts: 1, obsGrow: 1, roGrow: 1, forceGrow: 0, arcs: 1, head7: 1, head14: 0, trace: 1, wave: -1, flow: 0, flowT: 0, leap: 0, sockets: 0, emberSockets: 0, ghost: 0 }

function headGeometry(xs: number[], dims: 7 | 14) {
  const rx = xs[READOUT1]
  const cx = dims === 7 ? rx - 1.05 : rx - 1.3
  const nCols = dims === 7 ? 6 : 8
  const width = dims === 7 ? 1.3 : 1.9
  const rows = [-0.95, -1.25, -1.55]
  const cols = Array.from({ length: nCols }, (_, k) => cx - width / 2 + (width * k) / (nCols - 1))
  const groups = dims === 7 ? [[cx - 0.78, cx + 0.78]] : [[cx - 1.42, cx - 0.12], [cx + 0.12, cx + 1.42]]
  return { rx, cx, rows, cols, groups }
}

const CHUNK7 = chunk(7, 4)
const CHUNK14 = chunk(14, 11)
const SCATTER = (() => {
  const r = rng(77)
  return Array.from({ length: 64 }, () => [r.gauss(), r.gauss(), r.gauss(), r.gauss(), r.next()])
})()

// ----- the reel -----------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  const { events: ev, timing } = props
  const live = useTime()
  const t = props.poster ? ev.insert.end + 0.25 : live
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const core = scene('core')
  const labels = props.labels

  // Phase weights.
  const lockP = ramp(t, ev.lock.start, ev.lock.end)
  const arrive = ramp(t, ev.arrive.start, ev.arrive.end, easeOut)
  const scr = ramp(t, ev.scramble.start, ev.scramble.end + 0.35, easeOut)
  const flash = Math.max(0, 1 - Math.abs(t - ev.scramble.start) / 0.3) * (t >= ev.scramble.start - 0.05 ? 1 : 0)
  const clearP = ramp(t, ev.clear.start, ev.clear.end)
  const stage = 1 - ramp(t, ev.chart.start - 0.42, ev.chart.start - 0.02) + ramp(t, ev.chart.end, ev.chart.end + 0.5)

  const s: State = { ...OPENING }
  const inProblem = t >= ev.lock.start && t < core.start
  const inCore = t >= core.start && t < ev.chart.end
  const inEnd = t >= ev.chart.end
  if (t < ev.lock.start) {
    s.wave = t >= ev.wave.start && t <= ev.wave.end ? (t - ev.wave.start) / (ev.wave.end - ev.wave.start) : -1
  } else if (inProblem) {
    s.arcs = 1 - lockP
    s.readouts = 1 - lockP
    s.head7 = 1 - ramp(t, ev.lock.start, ev.lock.start + 0.45)
    s.tokens = 1 - 0.75 * scr
  } else if (inCore) {
    const tok = ramp(t, ev.tokenize.start + 0.3, ev.tokenize.end)
    s.tokens = 0.25 + 0.75 * tok
    s.obsGrow = ramp(t, ev.weave.start, ev.weave.end, easeOut)
    s.roGrow = ramp(t, ev.listen.start, ev.listen.start + 1.1, easeOut)
    s.readouts = 0.3 + 0.7 * ramp(t, ev.listen.start, ev.listen.start + 0.4)
    s.flow = t >= ev.listen.start ? clamp01((t - ev.listen.start) / 0.3) * (1 - ramp(t, ev.head.start + 0.6, ev.head.end)) : 0
    s.flowT = t - ev.listen.start
    s.leap = 0.9 * pulse(t, { start: ev.mask.start, end: ev.mask.end + 0.3 }) + 0.8 * pulse(t, { start: ev.listen.start + 0.6, end: ev.listen.end + 0.2 })
    s.sockets = pulse(t, { start: ev.mask.start, end: ev.mask.end + 0.3 })
    const headIn = ramp(t, ev.head.start, ev.head.start + 0.6)
    const swapOut = ramp(t, ev.swap.start, ev.swap.start + 0.5)
    const swapIn = ramp(t, ev.swap.start + 0.35, ev.swap.end)
    // When the force sensor arrives, the single-arm head returns: the force beat matches the
    // single-arm Berkeley Insertion setup in the chart, and the head swap stays its own moment.
    const back = ramp(t, ev.insert.start, ev.insert.start + 0.5)
    s.head7 = headIn * (1 - swapOut) + ramp(t, ev.insert.start + 0.15, ev.insert.start + 0.6)
    s.head14 = swapIn * (1 - back)
    s.trace = t < ev.swap.start ? ramp(t, ev.head.start + 0.3, ev.head.end + 0.2) : ramp(t, ev.swap.start + 0.5, ev.swap.end + 0.15)
    const ins = ramp(t, ev.insert.start, ev.insert.start + 0.6, easeInOut)
    s.open = ins
    s.force = ramp(t, ev.insert.start + 0.25, ev.insert.start + 0.65)
    s.forceGrow = ramp(t, ev.insert.start + 0.4, ev.insert.end, easeOut)
    s.ghost = s.obsGrow * (1 - ramp(t, ev.mask.start, ev.mask.start + 0.75, easeInOut))
  } else if (inEnd) {
    s.sockets = bell(t, ev.room, 0.35, 0.5)
    const b = bell(t, ev.breathe, 0.45, 0.55)
    s.open = 0.7 * easeInOut(b)
    s.emberSockets = b
  }

  const xs = layout(s.open)
  const shown = (tk: Tok) => tk.kind !== 'wrist' && (tk.kind !== 'force' || s.force > 0)

  // ----- hairlines: arcs, wires, noise, head, traces, glyphs, bracket ------------------------------
  const lines = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 160000)
    const xMin = xs[0]
    const xMax = xs[xs.length - 1]
    // arcs
    if (s.arcs > 0.003) {
      for (const p of ALL_PAIRS) {
        const a = SEQ[p.a]
        const b = SEQ[p.b]
        if ((a.kind === 'wrist' || b.kind === 'wrist') && s.ghost > 0.003 && a.kind !== 'force' && b.kind !== 'force') {
          // The mask at work: dim pairs that would touch the missing block retract into nothing.
          const span = xs[p.b] - xs[p.a]
          const mid = (xs[p.a] + xs[p.b]) / 2
          const last = Math.max(1, Math.round(ARC_N * s.ghost))
          for (let h = 0; h < HEADS; h += 2) {
            const hgt = span * 0.5 * (0.8 + (0.2 * h) / (HEADS - 1))
            // withdraw away from the missing token, whichever end it is
            const k0 = a.kind === 'wrist' ? ARC_N - last + 1 : 1
            for (let k = k0; k < k0 + last; k++) {
              const e = 0.022 * s.ghost * Math.sin((Math.PI * k) / ARC_N)
              w.seg([mid + (span / 2) * COS[k - 1], Y0 + hgt * SIN[k - 1], 0], [mid + (span / 2) * COS[k], Y0 + hgt * SIN[k], 0], k3(C.muted, e))
            }
          }
          continue
        }
        if (!shown(a) || !shown(b)) continue
        const isForce = a.kind === 'force' || b.kind === 'force'
        const toRo = b.kind === 'readout'
        const grow = isForce ? s.forceGrow : toRo ? s.roGrow : s.obsGrow
        if (grow <= 0.001) continue
        const pres = (isForce ? s.force : 1) * (a.kind === 'task' || a.kind === 'cam' ? s.tokens : 1) * (b.kind === 'cam' ? s.tokens : 1)
        const xa = xs[p.a]
        const xb = xs[p.b]
        const span = xb - xa
        const ca = C[a.kind]
        const cb = C[b.kind]
        // Arcs that leap over a readout or the masked block light up when the story points at them.
        const overRo = (p.a < READOUT0 && p.b > READOUT0) || (p.a < READOUT1 && p.b > READOUT1 && b.kind !== 'readout')
        const overMask = SEQ.some((tk) => tk.kind === 'wrist' && tk.i > p.a && tk.i < p.b)
        const hi = 1 + 1.4 * s.leap * (overRo || overMask ? 1 : 0)
        const base = (toRo ? 0.07 : isForce ? 0.085 : 0.042) * s.arcs * pres * hi
        const last = Math.max(1, Math.round(ARC_N * grow))
        for (let h = 0; h < HEADS; h++) {
          const hgt = span * 0.5 * (0.8 + (0.2 * h) / (HEADS - 1))
          const mid = (xa + xb) / 2
          const r = span / 2
          let px = mid + r * COS[0]
          let py = Y0
          for (let k = 1; k <= last; k++) {
            const nx = mid + r * COS[k]
            const ny = Y0 + hgt * SIN[k]
            const u0 = (k - 1) / ARC_N
            const u1 = k / ARC_N
            const col0 = arcColor(ca, cb, u0, px, base)
            const col1 = arcColor(ca, cb, u1, nx, base)
            w.seg([px, py, 0], [nx, ny, 0], col0, col1)
            px = nx
            py = ny
          }
        }
      }
    }
    function arcColor(ca: Rgb, cb: Rgb, u: number, x: number, base: number): Rgb {
      const m = clamp01((u - 0.1) / 0.6)
      let e = base * (0.5 + 0.5 * Math.sin(Math.PI * u))
      if (s.wave >= 0) {
        const front = -0.15 + 1.3 * s.wave
        const xn = (x - xMin) / (xMax - xMin)
        e *= 1 + 2.2 * Math.exp(-(((xn - front) / 0.07) ** 2))
      }
      if (s.flow > 0 && cb === C.readout) e *= 1 + 2.4 * s.flow * Math.max(0, Math.sin(2 * Math.PI * (u * 3 - s.flowT * 1.4))) ** 8
      return [(ca[0] + (cb[0] - ca[0]) * m) * e, (ca[1] + (cb[1] - ca[1]) * m) * e, (ca[2] + (cb[2] - ca[2]) * m) * e]
    }
    // the row's hairline
    w.seg([xMin - 0.45, Y0, 0], [xMax + 0.45, Y0, 0], k3(C.ink, 0.05 * stage), k3(C.ink, 0.05 * stage))

    // problem: fixed wires fused into one point, a bracket of fixed slots, a slate head
    if (inProblem) {
      const F: P3 = [0.9, -1.0, 0]
      const wiresOn = ramp(t, ev.lock.start + 0.35, ev.lock.end) * (1 - scr)
      const grow = ramp(t, ev.lock.start + 0.2, ev.lock.end, easeOut)
      SEQ.forEach((tk, n) => {
        if (tk.kind === 'force') return
        const a: P3 = [xs[tk.i], Y0 - 0.05, 0]
        const b: P3 = [a[0] + (F[0] - a[0]) * grow, a[1] + (F[1] - a[1]) * grow, 0]
        if (wiresOn > 0.01) w.seg(a, b, k3(C.slate, 0.16 * wiresOn), k3(C.slate, 0.3 * wiresOn))
        if (scr > 0) {
          const j = SCATTER[n % SCATTER.length]
          const sc = 1.6 * scr
          const e = 0.32 * Math.sin(Math.PI * Math.min(1, scr * 1.15)) * (1 - clearP)
          const cx = (v: number) => Math.max(-4.2, Math.min(4.2, v))
          const cy = (v: number) => Math.max(-2.6, Math.min(3.6, v))
          w.seg([cx(a[0] + j[0] * sc * 0.5), cy(a[1] + j[1] * sc * 0.6), 0], [cx(F[0] + j[2] * sc * 0.8), cy(F[1] + j[3] * sc * 0.5), 0], k3(C.noise, e), k3(C.noise, e * 0.4))
        }
      })
      const bOn = lockP * (1 - scr) + flash
      if (bOn > 0.01) {
        const col = lerp3(C.slate, C.ink, flash)
        const k = 0.45 * clamp01(bOn)
        const x0 = xMin - 0.2
        const x1 = xMax + 0.2
        const yb = Y0 - 0.22
        const yt = Y0 + 0.22
        w.seg([x0, yb, 0], [x1, yb, 0], k3(col, k))
        w.seg([x0, yt, 0], [x1, yt, 0], k3(col, k))
        w.seg([x0, yb, 0], [x0, yt, 0], k3(col, k))
        w.seg([x1, yb, 0], [x1, yt, 0], k3(col, k))
        for (const tk of SEQ) if (tk.kind !== 'force') w.seg([xs[tk.i], yb, 0], [xs[tk.i], yb - 0.09, 0], k3(col, k * 0.8))
      }
      if (wiresOn > 0.01) {
        const rows = [-1.32, -1.62]
        const cols = Array.from({ length: 5 }, (_, k) => F[0] - 0.6 + 0.3 * k)
        for (const x of cols) w.seg(F, [x, rows[0], 0], k3(C.slate, 0.2 * wiresOn))
        for (const a of cols) for (const b of cols) w.seg([a, rows[0], 0], [b, rows[1], 0], k3(C.slate, 0.07 * wiresOn))
        CHUNK7.forEach((vals, d) => {
          const yb = -1.98 - d * 0.12
          const pts = vals.map((v, k) => [F[0] - 0.75 + 0.5 * k, yb + 0.045 * v] as [number, number])
          w.poly(spline(pts, 8).map(([x, y]) => [x, y, 0] as P3), () => k3(C.slate, 0.3 * wiresOn))
        })
      }
    }

    // core: tokenizer glyphs (words, image patches, an empty wrist frame)
    const glyph = inCore ? bell(t, { start: ev.tokenize.start, end: ev.mask.end }, 0.3, 0.5) : 0
    if (glyph > 0.01) {
      const xs0 = layout(0)
      const tx = blockX(xs0, 'task', -1)
      ;[0.24, 0.32, 0.2, 0.28].forEach((len, k) => {
        const y = -1.0 - 0.13 * k
        w.seg([tx - len / 2, y, 0], [tx + len / 2, y, 0], k3(C.task, 0.55 * glyph))
      })
      for (const step of [0, 1]) {
        const cx = blockX(xs0, 'cam', step)
        const W2 = 0.42
        const H2 = 0.3
        const yc = -1.18
        const col = k3(C.cam, 0.5 * glyph)
        for (const yy of [yc - H2, yc + H2]) w.seg([cx - W2, yy, 0], [cx + W2, yy, 0], col)
        for (const xx of [cx - W2, cx + W2]) w.seg([xx, yc - H2, 0], [xx, yc + H2, 0], col)
        for (const f of [-1 / 3, 1 / 3]) w.seg([cx + 2 * W2 * f, yc - H2, 0], [cx + 2 * W2 * f, yc + H2, 0], k3(C.cam, 0.22 * glyph))
        w.seg([cx - W2, yc, 0], [cx + W2, yc, 0], k3(C.cam, 0.22 * glyph))
        const wx = blockX(xs0, 'wrist', step)
        const ww = 0.2
        const wh = 0.16
        const wc = k3(C.muted, 0.4 * glyph)
        for (let d = 0; d < 8; d++) {
          // dashed frame: no image in this example
          const u0 = d / 8
          const u1 = (d + 0.5) / 8
          const per = (u: number): P3 => {
            const L = 2 * (2 * ww + 2 * wh)
            let q = u * L
            if (q < 2 * ww) return [wx - ww + q, yc + wh, 0]
            q -= 2 * ww
            if (q < 2 * wh) return [wx + ww, yc + wh - q, 0]
            q -= 2 * wh
            if (q < 2 * ww) return [wx + ww - q, yc - wh, 0]
            q -= 2 * ww
            return [wx - ww, yc - wh + q, 0]
          }
          w.seg(per(u0), per(u1), wc)
        }
      }
    }

    // the readouts' head (gold), 7 traces or 14 in two groups
    const head = (dims: 7 | 14, on: number) => {
      if (on <= 0.01) return
      const g = headGeometry(xs, dims)
      const gold = C.readout
      const drop = dims === 14 ? 0 : 0.12 * (inCore && t >= ev.swap.start && t < ev.insert.start ? ramp(t, ev.swap.start, ev.swap.start + 0.5) : 0)
      for (const x of g.cols) {
        const pts = spline([[g.rx, Y0 - 0.16], [g.rx - 0.12, Y0 - 0.5], [x, g.rows[0] - drop]], 10)
        w.poly(pts.map(([a, b]) => [a, b, 0] as P3), (u) => k3(gold, (0.1 + 0.16 * u) * on))
      }
      for (let r = 0; r < g.rows.length - 1; r++)
        g.cols.forEach((a, i) => g.cols.forEach((b, j) => Math.abs(i - j) <= 1 && w.seg([a, g.rows[r] - drop, 0], [b, g.rows[r + 1] - drop, 0], k3(gold, 0.13 * on))))
      const data = dims === 7 ? CHUNK7 : CHUNK14
      data.forEach((vals, d) => {
        const grp = g.groups[dims === 7 ? 0 : Math.floor(d / 7)]
        const yb = -1.98 - (d % 7) * 0.12 - drop
        const pts = vals.map((v, k) => [grp[0] + ((grp[1] - grp[0]) * k) / 3, yb + 0.075 * v] as [number, number])
        const sp = spline(pts, 10)
        const n = Math.max(2, Math.round(sp.length * s.trace))
        w.poly(sp.slice(0, n).map(([a, b]) => [a, b, 0] as P3), () => k3(gold, 0.5 * on))
        // a faint thread from the head's last layer to the start of each trace
        const from = g.cols[Math.round(((d % 7) / 6) * (g.cols.length - 1))]
        w.seg([from, g.rows[2] - drop, 0], [grp[0], yb, 0], k3(gold, 0.035 * on))
      })
    }
    head(7, s.head7 * stage)
    head(14, s.head14 * stage)

    // force encoders: a small node under each force block feeding its two tokens
    if (s.force > 0.01) {
      for (const step of [0, 1]) {
        const fx = blockX(xs, 'force', step)
        const e: P3 = [fx, Y0 - 0.62, 0]
        for (const tk of blockOf('force', step)) w.poly(spline([[e[0], e[1]], [(e[0] + xs[tk.i]) / 2, Y0 - 0.32], [xs[tk.i], Y0 - 0.1]], 8).map(([a, b]) => [a, b, 0] as P3), (u) => k3(C.force, (0.12 + 0.25 * u) * s.force * stage))
      }
    }
    // scale everything by the stage weight (fade before and after the chart)
    if (stage < 0.999) for (let i = 0; i < w.n * 6; i++) col[i] *= clamp01(stage)
    return w.n
  }

  // ----- sprites: tokens, sockets, head points, patches, the stray force token -------------------
  const sprites = (pos: Float32Array, tint: Float32Array, size: Float32Array, shape: Float32Array) => {
    const w = new SpriteWriter(pos, tint, size, shape, 900)
    const st = clamp01(stage)
    const xs0 = layout(0)
    for (const tk of SEQ) {
      const p: P3 = [xs[tk.i], Y0, 0]
      if (tk.kind === 'wrist') {
        const k = (1.0 + 1.0 * s.sockets) * st
        w.add(p, k3(C.muted, k), 28 + 6 * s.sockets, SHAPE.socket)
      } else if (tk.kind === 'readout') {
        w.add(p, k3(C.readout, (0.25 + 0.75 * s.readouts) * st * (1 + 0.5 * s.flow)), 38, SHAPE.ring)
      } else if (tk.kind === 'force') {
        if (s.force > 0.01) w.add(p, k3(C.force, 0.72 * s.force * st), 32 * (0.5 + 0.5 * s.force), SHAPE.diamond)
        if (s.emberSockets > 0.01) w.add(p, k3(C.force, 0.85 * s.emberSockets * st), 28, SHAPE.socket)
      } else {
        // task and camera tokens; during tokenisation they arrive from their glyphs
        let lit = s.tokens
        let at = p
        if (inCore && t < ev.tokenize.end + 0.2) {
          const blockIdx = tk.kind === 'task' ? 0 : 1 + tk.step
          const u = ramp(t, ev.tokenize.start + 0.15 * blockIdx + 0.03 * tk.slot, ev.tokenize.start + 0.15 * blockIdx + 0.03 * tk.slot + 0.75, easeInOut)
          const from: [number, number] = tk.kind === 'task' ? [blockX(xs0, 'task', -1) + 0.07 * (tk.slot - 1.5), -1.0 - 0.13 * tk.slot] : [blockX(xs0, 'cam', tk.step) + (tk.slot - 2) * 0.17, -1.18 + 0.12 * ((tk.slot % 2) * 2 - 1)]
          const mid: [number, number] = [(from[0] + p[0]) / 2, (from[1] + Y0) / 2 + 0.15]
          const q = spline([from, mid, [p[0], Y0]], 12)
          const at2 = q[Math.min(q.length - 1, Math.round(u * (q.length - 1)))]
          at = [at2[0], at2[1], 0]
          lit = 0.3 + 0.7 * u
        }
        w.add(at, k3(C[tk.kind], lit * st), 19, tk.kind === 'task' ? SHAPE.square : SHAPE.disc)
      }
    }
    // head points
    const headPts = (dims: 7 | 14, on: number) => {
      if (on <= 0.01) return
      const g = headGeometry(xs, dims)
      const drop = dims === 14 ? 0 : 0.12 * (inCore && t >= ev.swap.start && t < ev.insert.start ? ramp(t, ev.swap.start, ev.swap.start + 0.5) : 0)
      g.rows.forEach((y) => g.cols.forEach((x) => w.add([x, y - drop, 0], k3(C.readout, 0.85 * on * st), 9, SHAPE.disc)))
      const data = dims === 7 ? CHUNK7 : CHUNK14
      data.forEach((vals, d) => {
        const grp = g.groups[dims === 7 ? 0 : Math.floor(d / 7)]
        const yb = -1.98 - (d % 7) * 0.12 - drop
        vals.forEach((v, k) => {
          if (k / 3 <= s.trace + 1e-3) w.add([grp[0] + ((grp[1] - grp[0]) * k) / 3, yb + 0.075 * v, 0], k3(C.readout, 0.75 * on * st), 6, SHAPE.disc)
        })
      })
    }
    headPts(7, s.head7)
    headPts(14, s.head14)
    // force encoders
    if (s.force > 0.01) for (const step of [0, 1]) w.add([blockX(xs, 'force', step), Y0 - 0.62, 0], k3(C.force, 0.8 * s.force * st), 16, SHAPE.ring)
    // problem: the stray force token with no slot; the fused point
    if (inProblem) {
      const slateOn = ramp(t, ev.lock.start + 0.35, ev.lock.end) * (1 - scr)
      if (slateOn > 0.01) w.add([0.9, -1.0, 0], k3(C.slate, 0.9 * slateOn), 14, SHAPE.disc)
      if (t >= ev.arrive.start) {
        const xEnd = xs[xs.length - 1] + 0.42
        const bump = t >= ev.arrive.end ? 0.06 * Math.sin(Math.min(Math.PI, (t - ev.arrive.end) * 9)) : 0
        const x = 4.9 + (xEnd - 4.9) * arrive + bump
        const fade = 1 - ramp(t, core.start - 0.1, core.start + 0.35)
        w.add([x, Y0, 0], k3(C.force, 0.72 * fade), 32, SHAPE.diamond)
      }
      if (slateOn > 0.01) {
        const rows = [-1.32, -1.62]
        rows.forEach((y) => Array.from({ length: 5 }, (_, k) => 0.3 + 0.3 * k).forEach((x) => w.add([x, y, 0], k3(C.slate, 0.7 * slateOn), 8, SHAPE.disc)))
      }
    }
    return w.n
  }

  // Screen tag for the masked block in the hook (world units to pixels).
  const px = (x: number) => 540 + x * 120
  const py = (y: number) => 960 - y * 120
  const xs0 = layout(0)
  const tagOn = Math.min(clamp01((t - ev.wave.start - 0.1) / 0.3), clamp01((ev.lock.start - t) / 0.3))

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      <FlatStage bloom={0.9} threshold={0.16}>
        <Hairlines cap={160000} fill={lines} />
        <Sprites cap={900} fill={sprites} />
      </FlatStage>
      {/* Hook: name the dark block in place. */}
      {labels.hook?.[0] && tagOn > 0 && !props.poster && (
        <Tag text={labels.hook[0]} x={px(blockX(xs0, 'wrist', 0))} y={py(Y0 - 0.42)} o={tagOn} />
      )}
      {/* Explanatory labels, one at a time in the label slot. */}
      {labels.problem?.[0] && <Label text={labels.problem[0]} span={{ start: ev.lock.start + 0.3, end: ev.arrive.start + 0.45 }} t={t} />}
      {labels.problem?.[1] && <Label text={labels.problem[1]} span={{ start: ev.scramble.start - 0.05, end: core.start + 0.2 }} t={t} />}
      {labels.core?.[0] && <Label text={labels.core[0]} span={{ start: ev.tokenize.start, end: ev.mask.start }} t={t} />}
      {labels.core?.[1] && <Label text={labels.core[1]} span={{ start: ev.mask.start, end: ev.listen.start }} t={t} swatch={{ color: palette.muted, dashed: true }} />}
      {labels.core?.[2] && <Label text={labels.core[2]} span={{ start: ev.listen.start, end: ev.head.start }} t={t} />}
      {labels.core?.[3] && <Label text={labels.core[3]} span={{ start: ev.head.start, end: ev.swap.start }} t={t} />}
      {labels.core?.[4] && <Label text={labels.core[4]} span={{ start: ev.swap.start, end: ev.insert.start }} t={t} />}
      {labels.core?.[5] && <Label text={labels.core[5]} span={{ start: ev.insert.start, end: ev.chart.start - 0.3 }} t={t} />}
      {props.chart && <Chart spec={props.chart} span={ev.chart} bars={ev.bars} t={t} />}
      {props.chart && <Footnote span={ev.chart} bars={ev.bars} t={t} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

/** A small tag in the stage (at least 24 px), centred under a world point. */
const Tag: React.FC<{ text: string; x: number; y: number; o: number }> = ({ text, x, y, o }) => (
  <div style={{ position: 'absolute', left: x - 300, width: 600, top: y, textAlign: 'center', fontFamily: FONT, fontSize: 27, fontWeight: 500, fontStretch: '80%', color: palette.muted, opacity: o, textShadow: `0 0 12px ${palette.ground}` }}>
    {text}
  </div>
)

/** The chart's caveat: the same data for every method, and what was fine-tuned. */
const Footnote: React.FC<{ span: Span; bars: Span; t: number }> = ({ span, bars, t }) => {
  const o = Math.min(clamp01((t - bars.end) / 0.4), clamp01((span.end - t) / 0.35))
  if (o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: 1250, fontFamily: FONT, fontSize: 25, color: palette.muted, opacity: o, lineHeight: 1.3 }}>
      Same 100 demos for each method; Octo's whole model fine-tuned
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 60, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    New sensor, new tokens.
    <br />New actions, new head.
  </div>
)

export default Reel
