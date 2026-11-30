/**
 * Gato, composed in Remotion. Visual language: the mandala (styleframe A), one ring of string art
 * for one set of weights with four line-drawn worlds around it; the core opens it into the token
 * ruler of styleframe B, lit like the emission lines of styleframe D.
 *   hook         the closing picture: four worlds around one ring, beads of their tokens travelling
 *                in and out; each world brightens as it is named; the arm lifts a block
 *   problem      the ring divides into four smaller rings, one per world: four tasks, four networks
 *   core         the rings merge into one below a ruler of Gato's token ids, drawn to scale (32,000
 *                subwords, then 1,024 bins); tokens rain from every world onto their ids (image
 *                patches have none and pass through); the arm's context forms in a row and is read
 *                by the ring; rays from the ring give every id a probability; the glow gathers in
 *                the bin band and two action tokens are written; the context swaps to a chat and
 *                the glow spreads over the subwords, a word is written; back to the arm with its
 *                prompt, the glow gathers again, the last action token is written, the arm places
 *                the block
 *   evidence     the drawing leaves; Fig. 8 as three bars on one 0 to 100% scale (values read from
 *                the curves); then, as its own chart, the Atari counts as two grids of 51 games
 *   implication  the opening picture returns; on "why not bigger?" the ring swells against its dial;
 *                the twenty ticks light in one second of real time and each sends an action to the
 *                arm, which steps toward the block: the first frame
 * Times come from out/props.json (measured narration); the scene model is geometry.ts.
 */
import { FONT, loadFonts } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { clamp01, easeIn, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React, { useMemo } from 'react'
import { Audio, staticFile } from 'remotion'
import {
  ARM_LIFTED, ARM_LOOP, ARM_PLACED, ARM_PROMPT, armContext, ATARI, CAPTION_REST, CHAT_MORE, CHAT_REST, chatContext, CONTEXT, ctxX, FIG8, idX, lerp, lerp2, MANDALA,
  rainTokens, RING_CORE, RING_HOME, rng, ROW, ROW_SCALE, RULER, smooth, SPLIT, SPLIT_R, TEXT_IDS, TICKS, type Tok, toRow, type V2, WRITTEN,
} from './geometry'
import { STYLES } from './styleframes'
import { type Flying, GatoWorld, type Lit, SHADOW, StageText, threadOf, toPx, type WorldFrame } from './world'

type Props = {
  poster?: boolean
  styleframe?: string
  header: { title: string; credit: string }
  honesty: Honesty[]
  timing: Timing
  events: Record<string, Span>
  chart: ChartSpec
  labels: Record<string, string[]>
  audio: string | null
}

const bump = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? ((t - at + rise) / rise) ** 2 : Math.exp(-(t - at) / fall))
const win = (t: number, s: Span, fin = 0.3, fout = 0.3) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))

/** Seconds a written token takes from its id on the ruler down to the context row. */
const FLIGHT = 0.42
/** Seconds an action takes from the dial to the arm in the closing sweep. */
const SEND = 0.28
/** The world drawing is gone this long before a reported result appears (and returns after). */
const CLEAR = 0.04

/** A written token's path: from its id on the ruler, bowing out to the right of the ring, to its slot. */
function flight(id: number, slot: number, u: number): V2 {
  const a: V2 = [idX(id), RULER.y - 0.04]
  const b: V2 = [ctxX(slot), CONTEXT.y]
  const c: V2 = [Math.min(3.42, Math.max(a[0], b[0]) + 0.35), lerp(a[1], b[1], 0.45)]
  const v = easeInOut(clamp01(u))
  return [(1 - v) * (1 - v) * a[0] + 2 * (1 - v) * v * c[0] + v * v * b[0], (1 - v) * (1 - v) * a[1] + 2 * (1 - v) * v * c[1] + v * v * b[1]]
}

type Resolved = { f: WorldFrame; lit: Lit[]; falling: Flying[]; labels: { text: string; a: number; at: 'top' | 'subwords' | 'bins' | 'prompt' }[] }

type Drop = { x0: number; y0: number; delay: number }

function resolve(t: number, p: Props, T: number, toks: Tok[], arm: Tok[], chat: Tok[], drops: Drop[]): Resolved {
  const ev = p.events
  const sc = (id: string) => p.timing.scenes.find((s) => s.id === id)!
  const cue = (s: string, i: number) => p.timing.cues.filter((c) => c.scene === s)[i]
  const core = sc('core')
  const evid = sc('evidence')
  const impl = sc('implication')
  const L = p.labels
  const labels: Resolved['labels'] = []

  // ---- which picture: the mandala (hook, problem, implication) or the core's ruler layout ----
  const inCore = t >= core.start && t < evid.start
  const lay = inCore ? ramp(t, ev.regroup.start, ev.regroup.end, easeInOut) : 0
  const layRing = inCore ? ramp(t, ev.regroup.start, ev.regroup.start + 0.6 * (ev.regroup.end - ev.regroup.start), easeInOut) : 0
  // the drawing leaves before the chart and returns after it
  const alpha = t < evid.start ? 1 - ramp(t, evid.start - 0.42, evid.start - CLEAR) : t < impl.start ? 0 : ramp(t, impl.start + CLEAR, impl.start + 0.42)

  // ---- ring ----
  const split = t < core.start ? ramp(t, ev.split.start, ev.split.end, easeInOut) : 1 - ramp(t, core.start, core.start + 0.8, easeInOut)
  const swell = t >= impl.start ? 0.075 * ramp(t, ev.swell.start, ev.swell.end - 0.15, easeInOut) * (1 - ramp(t, ev.swell.end + 0.05, ev.swell.end + 0.9, easeInOut)) : 0
  const ringC = lerp2(RING_HOME.c, RING_CORE.c, layRing)
  const ringR = lerp(RING_HOME.r, RING_CORE.r, layRing) * (1 + swell)
  const rot = ((2 * Math.PI) / 120) * 3 * (t / T) // three chord steps per loop: the pattern returns exactly
  let pulse = 0
  const sweep = t >= impl.start && t >= ev.sweep.start ? (t - ev.sweep.start) / (ev.sweep.end - ev.sweep.start) : -1
  if (sweep >= 0) {
    const k = Math.floor(sweep * TICKS)
    if (k < TICKS) pulse += 0.35 * Math.exp(-((sweep * TICKS - k) * 0.05) / 0.03)
  }
  const touch = swell / 0.075
  const f: WorldFrame = {
    alpha,
    ring: { c: ringC, r: ringR, rot, amount: 1, pulse, split, splitAt: SPLIT, splitR: SPLIT_R, ticks: (1 - layRing) * (1 + 0.8 * touch), sweep, dial: RING_HOME.r * 1.12 },
    worlds: { pos: MANDALA.map((_, w) => toRow(w, lay)), scale: lerp(1, ROW_SCALE, lay), amount: 1, focus: [1, 1, 1, 1], glow: [0, 0, 0, 0] },
    pose: { ball: (2 * t) / T, caption: CAPTION_REST, chat: CHAT_REST, arm: ARM_LOOP, button: 0, sway: [0, 0] },
    threads: { amount: inCore ? 1 - ramp(t, core.start, core.start + 0.4) : 1, phase: (9 * t) / T },
    ruler: { draw: 0, mag: 0, lit: 0 },
    falls: null,
    stream: { amount: 0, fill: 0, mode: 0, prompt: 0, armWritten: 0, chatWritten: 0, pulse: 0 },
    rays: { amount: 0, bins: 1, spread: 1, write: 0, writeKind: 'bin' },
  }
  // after the sweep the lit ticks decay (exp(-since/5)); by the last frame they are dark again
  const lit: Lit[] = []
  const falling: Flying[] = []

  // ---- hook: each world brightens as it is named; the arm lifts the block ----
  if (t < core.start) {
    const off = [0, 0.55, 1.1, 1.65]
    f.worlds.glow = off.map((o) => 1.0 * bump(t, ev.name.start + o, 0.12, 0.55))
    f.pose.arm = lerp(ARM_LOOP, ARM_LIFTED, ramp(t, 0.5, cue('hook', 0).end - 0.2, easeInOut))
  }

  // while the ring is divided, each world's tokens circle its own small ring
  if (split > 0.02) {
    const kinds: Tok['kind'][] = ['button', 'word', 'word', 'bin']
    for (let w = 0; w < 4; w++) {
      const c = lerp2(ringC, SPLIT[w], smooth(split))
      const rr = lerp(ringR, SPLIT_R, smooth(split)) * 1.18
      for (let j = 0; j < 3; j++) {
        const a = 2 * Math.PI * ((1.6 * t) / 1 + j / 3 + w * 0.21) * (w % 2 === 0 ? 1 : -1)
        falling.push({ kind: kinds[w], at: [c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a)], amt: 0.9 * split, size: 0.75 })
      }
    }
  }
  // ---- core ----
  if (inCore) {
    f.pose.arm = ARM_LIFTED
    const c1 = cue('core', 1)
    // the ruler draws itself; tokens rain from every world onto their ids
    f.ruler.draw = ramp(t, ev.ruler.start, ev.ruler.end, easeOut)
    const restLit = 1 - 0.7 * ramp(t, c1.start, c1.start + 0.6)
    toks.forEach((tk, i) => {
      const d = drops[i]
      const t0 = ev.fall.start + d.delay
      const u = (t - t0) / 0.6
      if (u < 0) return
      const x0 = ROW[tk.from][0] + d.x0 * ROW_SCALE
      const y0 = ROW[tk.from][1] - 0.36 + d.y0
      if (tk.kind === 'patch') {
        // no id: patches pass through the ruler and fade (each is embedded by a ResNet block instead)
        if (u <= 1) {
          const y = lerp(y0, RULER.y - 0.6, easeIn(u))
          falling.push({ kind: 'patch', at: [x0, y], amt: Math.sin(Math.PI * Math.min(1, u * 1.1)) * 0.9, size: 0.8 })
        }
        return
      }
      const x1 = idX(tk.id)
      if (u <= 1) {
        const v = easeIn(u)
        falling.push({ kind: tk.kind, at: [lerp(x0, x1, easeOut(u)), lerp(y0, RULER.y + 0.03, v)], amt: 0.95, size: 0.8 })
      } else {
        lit.push({ x: x1, kind: tk.kind, amt: (0.6 + 0.4 * Math.exp(-(u - 1) * 0.6 * 2.5)) * restLit, flash: Math.exp(-(u - 1) * 0.6 * 5) })
      }
    })
    // labels under the ruler, once the bins have landed
    const la = win(t, ev.labels, 0.35, 0.3)
    labels.push({ text: L.core?.[0] ?? '', a: la, at: 'subwords' })
    labels.push({ text: L.core?.[1] ?? '', a: la * ramp(t, ev.labels.start + 0.25, ev.labels.start + 0.6), at: 'bins' })

    // which world is in focus
    const toChat = ramp(t, ev.chat.start, ev.chat.start + 0.4)
    const toArm = ramp(t, ev.arm.start, ev.arm.start + 0.35)
    const armFocus = ramp(t, ev.stream.start, ev.stream.start + 0.5)
    const fo = (w: number) => {
      const solo = w === 3 ? 1 : 0.32
      const chatSolo = w === 2 ? 1 : 0.32
      const a = lerp(1, solo, armFocus)
      const b = lerp(a, chatSolo, toChat)
      return lerp(b, solo, toArm)
    }
    f.worlds.focus = [0, 1, 2, 3].map(fo)

    // the context row: the arm's, read by the ring from below
    const armVis = 1 - toChat + toArm
    const chatVis = toChat * (1 - toArm)
    const arrive = (e: Span) => ramp(t, e.start + FLIGHT - 0.06, e.start + FLIGHT + 0.06)
    f.context = {
      arm: clamp01(armVis) * ramp(t, ev.stream.start, ev.stream.start + 0.2),
      chat: chatVis,
      fill: ramp(t, ev.stream.start, ev.stream.end - 0.15, (x) => x),
      armWritten: arrive(ev.write1) + arrive(ev.write2) + arrive(ev.torque),
      chatWritten: arrive(ev.word),
      prompt: 0.55 * ramp(t, ev.stream.start + 0.3, ev.stream.start + 0.8) + 0.45 * ramp(t, ev.arm.start + 0.1, ev.arm.start + 0.45),
      read: 0.35 * ramp(t, ev.stream.start + 0.4, ev.stream.end) + 0.65 * ramp(t, ev.read.start, ev.read.end) * (1 - 0.35 * ramp(t, ev.read.end, ev.read.end + 0.8)),
      slide: 0,
    }
    if (ev.arm.start <= t) labels.push({ text: L.core?.[2] ?? '', a: win(t, { start: ev.arm.start + 0.15, end: evid.start - 0.42 }, 0.3, 0.3), at: 'prompt' })

    // the next token: rays from the ring to every id, a glow where the probability is
    f.rays.amount = ramp(t, ev.rays.start, ev.rays.end, easeOut)
    f.rays.bins = 1 - ramp(t, ev.chat.start + 0.1, ev.chat.start + 0.95, easeInOut) + ramp(t, ev.arm.start, ev.arm.start + 0.45, easeInOut)
    f.ring.pulse = 0.5 * ramp(t, ev.read.start, ev.read.start + 0.3) * (1 - ramp(t, ev.read.end, ev.read.end + 0.6))
    // written tokens: the sampled id flashes on the ruler, then the token falls into the context
    const writes: { e: Span; id: number; slot: number; kind: Tok['kind'] }[] = [
      { e: ev.write1, id: WRITTEN.arm[0], slot: arm.length, kind: 'bin' },
      { e: ev.write2, id: WRITTEN.arm[1], slot: arm.length + 1, kind: 'bin' },
      { e: ev.word, id: WRITTEN.word, slot: chat.length, kind: 'word' },
      { e: ev.torque, id: WRITTEN.arm[2], slot: arm.length + 2, kind: 'bin' },
    ]
    for (const w of writes) {
      const since = t - w.e.start
      if (since < -0.05) continue
      const fl = since < 0 ? 0 : Math.exp(-since / 0.35)
      if (since < 1.2) lit.push({ x: idX(w.id), kind: w.kind, amt: since < 0 ? 0 : Math.exp(-since / 0.6), flash: fl })
      if (since >= 0 && since <= FLIGHT)
        for (let g = 0; g < 5; g++) {
          const u = since / FLIGHT - g * 0.06
          if (u >= 0) falling.push({ kind: w.kind, at: flight(w.id, w.slot, u), amt: (g === 0 ? 1.5 : 0.5 * (1 - g / 5)), size: g === 0 ? 1.15 : 0.9 })
        }
      f.ring.pulse += 0.6 * bump(t, w.e.start, 0.08, 0.25)
    }
    // the chat bubble gains the written word; the arm places the block when its action is complete
    f.pose.chat = t >= ev.word.start + FLIGHT ? CHAT_MORE : CHAT_REST
    f.pose.arm = lerp(ARM_LIFTED, ARM_PLACED, ramp(t, ev.step.start, ev.step.end, easeInOut))
  }

  // ---- implication: the opening picture; twenty actions in one second ----
  if (t >= impl.start) {
    f.pose.arm = 0
    if (sweep >= 0) {
      let arrived = 0
      for (let k = 0; k < TICKS; k++) {
        const tk = ev.sweep.start + (k * (ev.sweep.end - ev.sweep.start)) / TICKS
        const u = (t - tk) / SEND
        if (u >= 1) arrived++
        else if (u >= 0) falling.push({ kind: 'bin', at: threadOf(f, 3, 1 - u), amt: 1.1 * Math.sin(Math.PI * Math.min(1, u * 1.2 + 0.1)), size: 0.85 })
      }
      f.pose.arm = (ARM_LOOP * arrived) / TICKS
    }
    labels.push({ text: L.implication?.[0] ?? '', a: win(t, { start: ev.sweep.start - 0.35, end: T - 0.45 }, 0.3, 0.4), at: 'top' })
  }
  void rng
  return { f, lit, falling, labels }
}

// ----- labels ------------------------------------------------------------------------------------------------
const Labels: React.FC<{ items: Resolved['labels'] }> = ({ items }) => (
  <>
    {items.map((l, i) => {
      if (!l.text || l.a <= 0.01) return null
      if (l.at === 'top')
        return (
          <div key={i} style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, fontSize: 36, fontWeight: 540, fontStretch: '80%', color: palette.ink, opacity: l.a, transform: `translateY(${(1 - l.a) * 8}px)`, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{ width: 30, height: 2, background: palette.diffusion, display: 'inline-block' }} />
            {l.text}
          </div>
        )
      if (l.at === 'subwords') {
        const [x, y] = toPx(idX(TEXT_IDS / 2), RULER.y)
        return <StageText key={i} x={x} y={y + 16} text={l.text} alpha={l.a} size={30} align="center" color={palette.ink} />
      }
      if (l.at === 'bins') {
        const [x, y] = toPx(RULER.x1, RULER.y)
        return <StageText key={i} x={x + 4} y={y + 60} text={l.text} alpha={l.a} size={30} align="right" color={palette.tokens} />
      }
      const [x, y] = toPx(ctxX(0) - 0.1, CONTEXT.y)
      return <StageText key={i} x={x} y={y - 76} text={l.text} alpha={l.a} size={29} color={palette.diffusion} />
    })}
  </>
)

// ----- evidence -------------------------------------------------------------------------------------------------
const SLATE = '#56627D'
const textMuted: React.CSSProperties = { fontFamily: FONT, fontSize: 27, lineHeight: 1.3, fontWeight: 440, color: palette.muted }

/** Fig. 8: three model sizes at equal training tokens, on one 0 (random) to 100% (expert) scale. */
const ScalingChart: React.FC<{ t: number; span: Span; bars: Span; spec: ChartSpec }> = ({ t, span, bars, spec }) => {
  const o = Math.min(ramp(t, span.start + 0.06, span.start + 0.4), 1 - ramp(t, span.end - 0.25, span.end - 0.02))
  if (o <= 0) return null
  const vals = spec.rows.map((r) => r.value)
  if (Math.abs(vals[0] - FIG8.m79) > 1e-9 || Math.abs(vals[1] - FIG8.m364) > 1e-9 || Math.abs(vals[2] - FIG8.b118) > 1e-9) throw new Error('storyboard chart rows no longer match Fig. 8 in geometry.ts')
  const X0 = SAFE.left
  const X1 = SAFE.right
  const x = (v: number) => X0 + (X1 - X0) * v
  const [sub1, sub2] = spec.sub.split('. ')
  const top = STAGE.top + 40
  const Y = [top + 290, top + 430, top + 570]
  const BAR = 46
  const AX = top + 700
  const axis = ramp(t, span.start + 0.25, span.start + 0.8, easeOut)
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: X0, top, width: X1 - X0 }}>
        <div style={{ fontSize: 42, fontWeight: 580, fontStretch: '88%', color: palette.ink, letterSpacing: '-0.004em', lineHeight: 1.12 }}>{spec.head}</div>
        <div style={{ ...textMuted, marginTop: 14 }}>{sub1.endsWith('.') ? sub1 : `${sub1}.`}</div>
        <div style={{ ...textMuted, marginTop: 4 }}>{sub2.endsWith('.') ? sub2 : `${sub2}.`}</div>
      </div>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="gglow" filterUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <feGaussianBlur stdDeviation="8" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {/* the scale: 0 is a random policy, 100% the expert agent that made the data */}
        <line x1={X0} x2={X0 + (X1 - X0) * axis} y1={AX} y2={AX} stroke="#2A3550" strokeWidth={2} />
        {[0, 0.5, 1].map((v) => (
          <g key={v} opacity={axis}>
            <line x1={x(v)} x2={x(v)} y1={Y[0] - 14} y2={AX + 8} stroke={v === 1 ? palette.muted : '#2A3550'} strokeWidth={v === 1 ? 1.5 : 1.2} strokeDasharray={v === 1 ? '5 6' : undefined} />
            <text x={x(v)} y={AX + 44} textAnchor={v === 0 ? 'start' : v === 1 ? 'end' : 'middle'} style={{ fontFamily: FONT, fontSize: 27, fill: palette.muted }}>
              {v === 0 ? '0, random' : v === 1 ? '100%, expert' : '50%'}
            </text>
          </g>
        ))}
        {spec.rows.map((r, i) => {
          const g = ramp(t, bars.start + i * 0.22, bars.start + i * 0.22 + 0.8, easeOut)
          const on = ramp(t, bars.start - 0.25 + i * 0.22, bars.start + i * 0.22)
          return (
            <g key={r.label} opacity={on}>
              <text x={X0} y={Y[i] - 18} style={{ fontFamily: FONT, fontSize: 31, fontWeight: 520, fontStretch: '82%', fill: r.highlight ? palette.ink : palette.muted }}>
                {r.label}
              </text>
              <rect x={X0} y={Y[i]} width={Math.max(2, (x(r.value) - X0) * g)} height={BAR} fill={r.highlight ? palette.tokens : SLATE} filter={r.highlight ? 'url(#gglow)' : undefined} opacity={r.highlight ? 0.95 : 1} />
              <text x={x(r.value) + 20} y={Y[i] + BAR / 2 + 15} style={{ fontFamily: FONT, fontSize: 42, fontWeight: 620, fill: palette.ink, fontVariantNumeric: 'tabular-nums' }} opacity={clamp01((g - 0.6) / 0.4)}>
                {r.display}
              </text>
            </g>
          )
        })}
      </svg>
      <div style={{ ...textMuted, position: 'absolute', left: X0, top: AX + 80, width: X1 - X0, fontSize: 26, opacity: ramp(t, bars.end, bars.end + 0.4) }}>
        Read from the curves of Fig. 8. Three model sizes, one data mixture.
      </div>
    </div>
  )
}

/** §4.1 and §5.5: ALE Atari games at or above the average human, as two grids of 51 games. */
const AtariChart: React.FC<{ t: number; span: Span; dots: Span }> = ({ t, span, dots }) => {
  const o = Math.min(ramp(t, span.start + 0.08, span.start + 0.36), 1 - ramp(t, span.end - 0.26, span.end - 0.02))
  if (o <= 0) return null
  const X0 = SAFE.left
  const top = STAGE.top + 40
  const COLS = 17
  const S = 32
  const G = 13
  const rows = [
    { label: 'Gato, one set of weights for every task', n: ATARI.gato, fill: palette.tokens, at: top + 236 },
    { label: 'Atari-only agent, same 1.18B architecture', n: ATARI.specialist, fill: '#C3CAD6', at: top + 476 },
  ]
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: X0, top, width: SAFE.right - SAFE.left }}>
        <div style={{ fontSize: 42, fontWeight: 580, fontStretch: '88%', color: palette.ink, letterSpacing: '-0.004em', lineHeight: 1.12 }}>Atari, 51 games</div>
        <div style={{ ...textMuted, marginTop: 14 }}>All seen in training. Filled: the agent’s mean score reaches the average human’s.</div>
      </div>
      {rows.map((r, ri) => {
        const lit = ramp(t, dots.start + ri * 0.3, dots.end + ri * 0.3, easeOut) * r.n
        return (
          <div key={r.label} style={{ position: 'absolute', left: X0, top: r.at, width: SAFE.right - SAFE.left }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <div style={{ fontSize: 31, fontWeight: 520, fontStretch: '82%', color: ri === 0 ? palette.ink : palette.muted }}>{r.label}</div>
              <div style={{ fontSize: 40, fontWeight: 620, color: palette.ink, fontVariantNumeric: 'tabular-nums', opacity: ramp(t, dots.start + ri * 0.3 + 0.5, dots.start + ri * 0.3 + 0.9) }}>{`${r.n} of ${ATARI.games}`}</div>
            </div>
            <svg width={SAFE.right - SAFE.left} height={3 * (S + G)} style={{ display: 'block', marginTop: 18 }}>
              {Array.from({ length: ATARI.games }, (_, i) => {
                const col = i % COLS
                const row = Math.floor(i / COLS)
                const on = clamp01(lit - i)
                return (
                  <g key={i}>
                    <rect x={col * (S + G) + 1} y={row * (S + G) + 1} width={S - 2} height={S - 2} fill="none" stroke="#3A465E" strokeWidth={1.5} />
                    {on > 0 && <rect x={col * (S + G)} y={row * (S + G)} width={S} height={S} fill={r.fill} opacity={on * (ri === 0 ? 0.95 : 0.9)} />}
                  </g>
                )
              })}
            </svg>
          </div>
        )
      })}
      <div style={{ ...textMuted, position: 'absolute', left: X0, top: top + 720, width: SAFE.right - SAFE.left, fontSize: 26, opacity: ramp(t, dots.start + 0.7, dots.start + 1.1) }}>
        The RL agents that made Gato’s Atari data also outscored it.
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: 1340, fontFamily: FONT, fontSize: 66, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    A word or a torque.
  </div>
)

// ----- the reel -----------------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  loadFonts()
  const live = useTime()
  const toks = useMemo(() => rainTokens(), [])
  const arm = useMemo(() => armContext(), [])
  const chat = useMemo(() => chatContext(), [])
  const drops = useMemo(() => {
    const r = rng(511)
    return toks.map((tk) => ({ x0: (r() - 0.5) * 1.3, y0: (r() - 0.5) * 0.08, delay: 1.45 * tk.delay }))
  }, [toks])
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.torque.start + 0.3 : live
  const T = Math.round(timing.duration * 30) / 30 // the rendered length, so periodic motion closes the loop
  const r = resolve(t, props, T, toks, arm, chat, drops)
  // two reported results in the evidence beat, each with its own tag
  const honesty: Honesty[] = props.honesty.flatMap((h) =>
    h.kind === 'reported' ? [{ ...h, end: ev.atari.start }, { ...h, start: ev.atari.start, label: 'Reported result, §4.1 and §5.5' }] : [h],
  )
  return (
    <Frame header={props.header} honesty={honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {r.f.alpha > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, opacity: 1 }}>
          <GatoWorld f={r.f} lit={r.lit} falling={r.falling} arm={arm} chat={chat}>
            <div style={{ position: 'absolute', inset: 0, opacity: clamp01(r.f.alpha) }}>
              <Labels items={r.labels} />
            </div>
          </GatoWorld>
        </div>
      )}
      {props.chart && <ScalingChart t={t} span={ev.chart} bars={ev.bars} spec={props.chart} />}
      <AtariChart t={t} span={ev.atari} dots={ev.dots} />
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

export default Reel
