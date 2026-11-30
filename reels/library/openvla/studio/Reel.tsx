/**
 * OpenVLA, composed in Remotion. Visual language: an exploded tower of weight planes (styleframe A).
 *   hook         the adapted tower (also the last frame) relaxes to the pretrained model; a new robot
 *   problem      full fine-tuning: every plane runs hot with a rough, full-rank relief
 *   core         freeze; close on one plane; its two thin matrices draw in along two edges; their
 *                product sweeps the whole plane; pull back; every plane, vision last
 *   evidence     the drawing leaves; Table 1 as five bars with trained-parameter counts
 *   implication  the frozen tower returns; thin strips light on every plane at once: frame 0
 * Every time comes from out/props.json (measured narration, named events in sheet.json).
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { Label, type ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import { ARM, HOME, PLANES, type View, ZOOM } from './geometry'
import { STYLES } from './styleframes'
import { ADAPTED, FROZEN, type PlaneState, Robot, Strips, Tag, Tokens, Tower, World } from './world'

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

const FOCUS = 4 // the plane the camera closes on
const SPREAD = [6, 5, 3, 2] // the other language-model and projector planes, top down; vision (1, 0) last
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)))
const lerpView = (a: View, b: View, u: number): View => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, s: a.s + (b.s - a.s) * u })

/** Trained parameters per Table 1 row, in the chart's row order (storyboard data_labels). */
const TRAINED: Record<string, string> = {
  'Full fine-tuning': '7,188M trained',
  'LoRA, rank 32': '97.6M trained',
  Sandwich: '914M trained',
  'Frozen vision': '6,760M trained',
  'Last layer only': '465M trained',
}

const Reel: React.FC<Props> = (props) => {
  const live = useTime()
  if (props.styleframe) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const end = timing.duration
  const t = props.poster ? end - 0.02 : live
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!

  // ----- per-plane state ------------------------------------------------------------------------
  const relax = ramp(t, ev.relax.start, ev.relax.end) // hook: adapted -> pretrained
  const freeze = ramp(t, ev.freeze.start, ev.freeze.end)
  const zoomAmt = ramp(t, ev.zoom.start, ev.zoom.end, easeInOut) * (1 - ramp(t, ev.pullback.start, ev.pullback.end, easeInOut))
  const relit = ramp(t, ev.relight.start, ev.relight.end, easeOut)

  const state = (k: number): PlaneState => {
    if (t < scene('problem').start) {
      // Frame 0 is the adapted model; it relaxes, then a scan climbs the tower.
      const a = 1 - relax
      const glow = 0.9 * bump(t, ev.scan.start + k * 0.15, ev.scan.start + k * 0.15 + 0.5)
      return { ...ADAPTED, lora: a, sweep: 1, stripB: a, stripA: a, glow }
    }
    if (t < ev.freeze.start) {
      const d = k * 0.1
      const heat = ramp(t, ev.heat.start + d, ev.heat.start + d + 0.55)
      const rough = ramp(t, ev.rough.start + d * 0.5, ev.rough.start + d * 0.5 + 0.6)
      return { ...FROZEN, heat, rough }
    }
    if (t < ev.out.end) {
      // Freezing drains the heat; a cool pulse passes through each plane as it locks.
      const heat = 1 - freeze
      const rough = 1 - ramp(t, ev.freeze.start, ev.freeze.start + 0.6)
      const glow = 0.5 * bump(t, ev.freeze.start + 0.2 + (6 - k) * 0.06, ev.freeze.start + 0.75 + (6 - k) * 0.06)
      const dim = k === FOCUS ? 1 : 1 - (k > FOCUS ? 0.94 : 0.85) * zoomAmt
      let s: PlaneState = { ...FROZEN, heat, rough, glow, dim }
      if (k === FOCUS) {
        s = { ...s, stripB: ramp(t, ev.stripB.start, ev.stripB.end, easeOut), stripA: ramp(t, ev.stripA.start, ev.stripA.end, easeOut), lora: t >= ev.product.start ? 1 : 0, sweep: ramp(t, ev.product.start, ev.product.end - 0.35, easeInOut) }
      } else {
        const i = SPREAD.indexOf(k)
        const at = i >= 0 ? ev.spread.start + i * 0.32 : ev.vision.start + (1 - k) * 0.18
        const strips = ramp(t, at, at + 0.5, easeOut)
        s = { ...s, stripB: strips, stripA: strips, lora: strips > 0 ? 1 : 0, sweep: ramp(t, at + 0.15, at + 0.9, easeInOut), glow: s.glow + (i < 0 ? 0.6 * bump(t, at, at + 0.9) : 0) }
      }
      return s
    }
    // Implication: the frozen tower returns, then every plane relights at once into frame 0.
    return { ...FROZEN, lora: relit > 0 ? 1 : 0, sweep: relit, stripB: relit, stripA: relit }
  }

  // ----- world opacity, view, robot -------------------------------------------------------------
  const away = ramp(t, ev.out.start, ev.out.end) * (1 - ramp(t, ev.back.start, ev.back.end))
  const view = lerpView(HOME, ZOOM, zoomAmt)
  const robotLight = 0.62 + 0.38 * bump(t, ev.robot.start, scene('hook').end)
  const rest = 1 - 0.95 * zoomAmt // everything except the focus plane during the close-up
  const labels = props.labels
  const tagFade = (a: number, b: number) => Math.min(clamp01((t - a) / 0.3), clamp01((b - t) / 0.3))

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={end}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {/* The world never reaches the caption band: it is masked out above CAPTION.top (1346 px). */}
      <div style={{ position: 'absolute', inset: 0, opacity: 1 - away, maskImage: 'linear-gradient(to bottom, #000 0px, #000 1292px, transparent 1322px)', WebkitMaskImage: 'linear-gradient(to bottom, #000 0px, #000 1292px, transparent 1322px)' }}>
        <FlatStage bloom={1.0}>
          <World view={view}>
            <Robot light={robotLight * rest} threads={rest} />
            <Tower state={state} t={t} />
            <Strips state={state} width={1.8 * view.s / HOME.s} />
            <Tokens on={rest} />
          </World>
        </FlatStage>
      </div>
      {/* Explanatory labels: never more than two at once. */}
      <Tag text={labels.hook?.[0] ?? ''} at={ARM[2]} opacity={tagFade(ev.robot.start, scene('hook').end - 0.1)} dx={22} align="right" />
      {labels.problem?.[0] && <Label text={labels.problem[0]} span={{ start: ev.heat.start + 0.3, end: scene('problem').end }} t={t} swatch={{ color: palette.ember }} />}
      {labels.core?.[0] && <Label text={labels.core[0]} span={{ start: ev.freeze.start + 0.1, end: ev.stripB.start - 0.05 }} t={t} />}
      {labels.core?.[1] && <Label text={labels.core[1]} span={{ start: ev.stripB.start, end: ev.product.end }} t={t} swatch={{ color: palette.ember }} />}
      <Tag text={labels.core?.[3] ?? ''} at={[-PLANES[5].half, PLANES[5].y, -PLANES[5].half]} opacity={tagFade(ev.spread.start, ev.out.start)} align="right" dx={-8} />
      <Tag text={labels.core?.[2] ?? ''} at={[-PLANES[0].half, PLANES[0].y + 0.33, -PLANES[0].half]} opacity={tagFade(ev.vision.start - 0.1, ev.out.start)} align="right" dx={-8} color={palette.field} />
      {props.chart && <Evidence spec={props.chart} span={ev.chart} bars={ev.bars} t={t} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

/** Table 1 as five bars on one 0-100% scale, each with the parameters it trained, and the caveat. */
const Evidence: React.FC<{ spec: ChartSpec; span: Span; bars: Span; t: number }> = ({ spec, span, bars, t }) => {
  const o = Math.min(clamp01((t - span.start - 0.45) / 0.4), clamp01((span.end - 0.1 - t) / 0.35))
  if (o <= 0) return null
  const width = 600
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, top: 420, opacity: o }}>
      <div style={{ fontSize: 44, fontWeight: 560, color: palette.ink, letterSpacing: '-0.005em' }}>{spec.head}</div>
      <div style={{ marginTop: 10, fontSize: 27, color: palette.muted }}>{spec.sub}</div>
      <div style={{ marginTop: 52, display: 'flex', flexDirection: 'column', gap: 30 }}>
        {spec.rows.map((r, i) => {
          const g = ramp(t, bars.start + i * 0.2, bars.start + i * 0.2 + 0.8, easeOut)
          return (
            <div key={r.label}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <span style={{ fontSize: 32, fontWeight: 540, fontStretch: '80%', color: r.highlight ? palette.ink : palette.muted }}>{r.label}</span>
                <span style={{ fontSize: 25, fontWeight: 440, fontStretch: '85%', color: r.highlight ? palette.ember : palette.muted }}>{TRAINED[r.label] ?? ''}</span>
              </div>
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 18, height: 46 }}>
                <div style={{ width: 3, height: 46, background: palette.hairline }} />
                <div style={{ height: 40, width: width * r.value * g, background: r.highlight ? palette.ember : '#56627D', boxShadow: r.highlight ? `0 0 26px ${palette.ember}66` : 'none', marginLeft: -18 }} />
                <div style={{ fontSize: 44, fontWeight: 640, color: palette.ink, opacity: clamp01((g - 0.6) / 0.4), fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ marginTop: 34, fontSize: 24, lineHeight: 1.3, color: palette.muted, maxWidth: 840 }}>
        Tested on an OpenVLA variant with a SigLIP-only vision encoder. Standard error about 7 points.
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1340, fontSize: 60, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Not more of the model.
    <br />A little of all of it.
  </div>
)

export default Reel
