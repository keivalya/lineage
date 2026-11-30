/**
 * FAST (π0-FAST), composed in Remotion. Visual language: a spectral waterfall.
 *   panel      one second of the elbow, sampled (beads), predicted (ember line), followed by the arm
 *   tape       per-step bin tokens (blue ticks); FAST tokens are seven pale-cyan capsules
 *   waterfall  the motion peeled into cosine lanes in depth; front to back is FAST's order
 * Beats:
 *   hook         the opening frame (50 samples a second, seven capsules, the arm in motion); the
 *                beads multiply to 800 and fill a tape of bins; the prediction flattens to the first
 *                value and the arm stops at its first pose
 *   problem      twelve tokens open into numerals, nearly all equal; the copy guess rings true
 *   core         tilt; the motion peels into lanes; rounding darkens all but the first few; survivors
 *                rise low-first into the band and fold into capsules; the capsules are read one by one
 *                and the ember line converges coarse to fine; the arm moves again
 *   evidence     the drawing leaves; Table I as four pairs of bars on one scale; Fig. 6 in a footnote
 *   implication  the drawing returns; the beads fall from 800 to 50 a second while the capsules stay:
 *                the opening frame
 * Every time comes from out/props.json (measured narration); geometry and arithmetic are geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { FONT, loadFonts } from '@lineage/fonts'
import { type ChartSpec, Label } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import { JOINTS, clamp01, lerp, partial } from './geometry'
import { FAST_CYAN, FastWorld, type WorldFrame, predicted } from './world'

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

const win = (t: number, s: Span, fin = 0.3, fout = 0.3) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))
const lin = (t: number, s: Span) => clamp01((t - s.start) / Math.max(0.01, s.end - s.start))

/** Samples per second at time t: 50 at the loop point, 800 through the middle. */
function rateAt(t: number, ev: Record<string, Span>): number {
  if (t < ev.multiply.start) return 50
  if (t < ev.back.start) return 50 * Math.pow(16, easeInOut(lin(t, ev.multiply)))
  return 800 / Math.pow(16, easeInOut(lin(t, ev.sweep)))
}

/** A readable count for the label: whole steps of 10 on the way. */
const shownRate = (r: number) => (r >= 795 ? 800 : r <= 52 ? 50 : Math.round(r / 10) * 10)

export function resolve(t: number, p: Props, T: number): { world: WorldFrame; stage: number; rate: number } {
  const ev = p.events
  // the drawing is gone before the evidence beat (and its tag) begins, and returns after it
  const stage = 1 - ramp(t, ev.out.start, ev.out.end) + ramp(t, ev.back.start, ev.back.end)
  const inCore = t >= ev.clear.start && t < ev.back.start

  // ---- the arm's slow, out-and-back pass through the one-second motion ----
  const n = Math.max(1, Math.round(T / 2.6))
  const P = T / n
  const m = (1 - Math.cos(2 * Math.PI * (t / P + 0.3))) / 2

  // ---- the binned model's prediction collapses as the sampling rate rises ----
  const collapse = t < ev.clear.start ? ramp(t, ev.multiply.start + 0.5, ev.collapse.end, easeInOut) : 0

  // ---- the core ----
  const tilt = ramp(t, ev.tilt.start, ev.tilt.end, easeInOut) * (1 - ramp(t, ev.untilt.start, ev.untilt.end, easeInOut))
  const peel = lin(t, ev.peel) * (1 - ramp(t, ev.untilt.start, ev.untilt.end, easeInOut))
  const rounding = lin(t, ev.round)
  const rise = t < ev.untilt.end ? lin(t, ev.rise) : 0
  const merge = t < ev.merge.start ? 0 : lin(t, ev.merge)
  const decoding = t >= ev.decode.start && t < ev.back.start
  const lit = decoding ? 7 * easeInOut(lin(t, ev.decode)) : t >= ev.back.start || t < ev.merge.start ? 7 : 0
  const kMax = decoding ? Math.min(6, lit) : null

  // ---- what is visible ----
  const capsules = t < ev.clear.start ? 1 - ramp(t, ev.capsOff.start, ev.capsOff.end) : t < ev.merge.start ? 0 : 1
  const tape = t < ev.clear.start ? ramp(t, ev.multiply.start, ev.multiply.start + 0.3) : 1 - ramp(t, ev.clear.start, ev.clear.end)
  const beads = inCore ? 1 - ramp(t, ev.clear.start, ev.clear.end) : 1
  const predAmt = !inCore ? 1 : decoding ? ramp(lit, 0.1, 0.6) : 1 - ramp(t, ev.clear.start, ev.clear.end)
  const armAmt = !inCore ? 1 : decoding || t >= ev.untilt.start ? ramp(t, ev.untilt.start, ev.untilt.end) : 1 - ramp(t, ev.tilt.start, ev.tilt.start + 0.6)
  const ghosts = decoding ? 1 - ramp(t, ev.decode.end - 0.1, ev.out.end) : 0
  const laneAlpha = 1 - ramp(t, ev.untilt.start + 0.2, ev.untilt.end)

  const world: WorldFrame = {
    alpha: clamp01(stage),
    tilt,
    axis: 1 - tilt,
    target: 1,
    rate: rateAt(t, ev),
    beads,
    pred: { amount: predAmt, collapse, kMax, ghosts },
    playhead: m,
    playheadAlpha: 1 - tilt,
    tape: t < ev.back.start ? tape : 0,
    tapeFill: ramp(t, ev.multiply.start, ev.multiply.end + 0.1, (x) => x),
    zoom: { open: lin(t, ev.open), ghost: lin(t, ev.copy), rings: lin(t, ev.rings) },
    peel,
    rounding,
    laneAlpha,
    rise,
    merge,
    capsules,
    lit,
    arm: armAmt,
    armQ: [0, 0],
  }
  // the arm follows the ember line (the model's prediction) at the playhead
  world.armQ = [predicted(world, 1, m), predicted(world, 0, m)]
  if (kMax !== null && predAmt < 1) world.armQ = [lerp(JOINTS[1](0), partial(1, m, kMax), predAmt), lerp(JOINTS[0](0), partial(0, m, kMax), predAmt)]
  return { world, stage: clamp01(stage), rate: rateAt(t, ev) }
}

// ----- the evidence chart -----------------------------------------------------------------------------
/** Table I as four pairs of bars on one linear token scale; Fig. 6 as a separated footnote. */
const TokenChart: React.FC<{ spec: ChartSpec; ev: Record<string, Span>; t: number }> = ({ spec, ev, t }) => {
  const span = ev.chart
  const o = Math.min(ramp(t, span.start + 0.08, span.start + 0.45), 1 - ramp(t, span.end - 0.45, span.end - 0.05))
  if (o <= 0) return null
  const W = 620
  const groups = [0, 2, 4, 6].map((i) => ({ name: spec.rows[i].label.split(':')[0], bin: spec.rows[i], fast: spec.rows[i + 1] }))
  const pulse = win(t, ev.hit53, 0.12, 0.45)
  const bar = (value: number, display: string, grow: number, kind: 'bin' | 'fast', emph: number) => (
    <div style={{ display: 'flex', alignItems: 'center', gap: 16, height: 30, marginTop: 6 }}>
      <div style={{ width: 2, height: 30, background: palette.hairline }} />
      <div style={{ marginLeft: -16, height: 24, width: Math.max(2, W * value * grow), background: kind === 'fast' ? FAST_CYAN : '#56627D', boxShadow: kind === 'fast' ? `0 0 ${10 + 18 * emph}px rgba(163,237,255,${0.25 + 0.4 * emph})` : 'none' }} />
      <div style={{ fontSize: 34, fontWeight: 640, color: palette.ink, opacity: clamp01((grow - 0.5) / 0.5), fontVariantNumeric: 'tabular-nums', transform: `scale(${1 + 0.08 * emph})`, transformOrigin: 'left center' }}>{display}</div>
    </div>
  )
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, top: 396, fontFamily: FONT, opacity: o }}>
      <div style={{ fontSize: 42, fontWeight: 560, color: palette.ink, letterSpacing: '-0.005em', lineHeight: 1.1 }}>{spec.head}</div>
      <div style={{ marginTop: 8, fontSize: 26, color: palette.muted }}>{spec.sub}</div>
      <div style={{ marginTop: 18, display: 'flex', gap: 34, fontSize: 25, fontWeight: 500, fontStretch: '84%', color: palette.muted }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 26, height: 14, background: '#56627D', display: 'inline-block' }} />Binned per step</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span style={{ width: 26, height: 14, background: FAST_CYAN, display: 'inline-block' }} />FAST</span>
      </div>
      {groups.map((g, i) => {
        const g1 = ramp(t, ev.bars1.start + i * 0.22, ev.bars1.start + i * 0.22 + 0.8, easeOut)
        const g2 = ramp(t, ev.bars2.start + i * 0.15, ev.bars2.start + i * 0.15 + 0.7, easeOut)
        return (
          <div key={g.name} style={{ marginTop: i === 0 ? 30 : 24, opacity: ramp(t, ev.bars1.start + i * 0.22 - 0.2, ev.bars1.start + i * 0.22 + 0.1) }}>
            <div style={{ fontSize: 28, fontWeight: 520, fontStretch: '84%', color: i === 3 ? palette.ink : palette.muted }}>{g.name}</div>
            {bar(g.bin.value, g.bin.display, g1, 'bin', 0)}
            {bar(g.fast.value, g.fast.display, g2, 'fast', i === 3 ? pulse : 0)}
          </div>
        )
      })}
      <div style={{ marginTop: 30, paddingTop: 16, borderTop: `1px solid ${palette.hairline}`, fontSize: 24, lineHeight: 1.3, color: palette.muted, opacity: ramp(t, ev.foot.start, ev.foot.end), maxWidth: 830 }}>
        A separate test (Fig. 6): policies trained on binned tokens made no progress on the 20 Hz and 50 Hz tasks; compressed tokens trained effectively.
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1336, fontSize: 62, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Count the motion,
    <br />
    not the clock.
  </div>
)

// ----- the reel ---------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  loadFonts()
  const live = useTime()
  const { events: ev, timing } = props
  const t = props.poster ? ev.round.start + 0.55 : live
  const T = Math.round(timing.duration * 30) / 30 // the rendered length, so the arm's pass closes the loop exactly
  const r = resolve(t, props, T)
  const L = props.labels ?? {}
  const core = L.core ?? []
  const problem = L.problem ?? []
  const rateText = `${L.hook?.[0] ?? 'Samples per second'}: ${shownRate(r.rate)}`
  const end = timing.duration + 1
  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      <FastWorld f={r.world} />
      {/* one explanatory label at a time, in the label slot */}
      <Label text={rateText} span={{ start: -1, end: ev.open.start }} t={t} swatch={{ color: palette.ink }} />
      <Label text={problem[0] ?? 'Elbow: one token per step'} span={{ start: ev.open.start + 0.05, end: ev.copy.start }} t={t} swatch={{ color: palette.tokens }} />
      <Label text={problem[1] ?? 'Guess: same as last'} span={{ start: ev.copy.start + 0.05, end: ev.clear.end }} t={t} swatch={{ color: palette.muted, dashed: true }} />
      <Label text={core[0] ?? 'Frequencies of each joint'} span={{ start: ev.peel.start + 0.2, end: ev.round.start }} t={t} swatch={{ color: palette.ink }} />
      <Label text={core[1] ?? 'Scaled by 10, rounded'} span={{ start: ev.round.start + 0.05, end: ev.rise.start }} t={t} swatch={{ color: FAST_CYAN }} />
      <Label text={core[2] ?? 'Low frequencies first'} span={{ start: ev.rise.start + 0.05, end: ev.merge.start + 0.25 }} t={t} swatch={{ color: palette.ink }} />
      <Label text={core[3] ?? 'Merged into a few tokens'} span={{ start: ev.merge.start + 0.3, end: ev.decode.start + 0.1 }} t={t} swatch={{ color: FAST_CYAN }} />
      <Label text={core[4] ?? 'Coarse shape first'} span={{ start: ev.decode.start + 0.15, end: ev.out.end }} t={t} swatch={{ color: palette.ember }} />
      <Label text={rateText} span={{ start: ev.back.start + 0.2, end }} t={t} swatch={{ color: palette.ink }} />
      {props.chart && <TokenChart spec={props.chart} ev={ev} t={t} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

export default Reel
