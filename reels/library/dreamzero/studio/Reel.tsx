/**
 * DreamZero, composed in Remotion. Visual language: a tower of time (styleframe A). Each picture of
 * the table lies flat at its moment and height is time; the prediction is a block of pink frames
 * above the present, and the robot's actions are two orange worldlines inside that block.
 *   hook         the present (a shoe, two grippers at the bow) and above it the next 1.6 s: eight
 *                predicted frames with the two arms' 48 actions threaded through them
 *   problem      the dream dissolves (the baseline predicts actions only); the camera pushes in; a
 *                slate path takes the right gripper to the shoe's side; it grasps and lifts the shoe
 *   core         a forest of worldlines (motion a video model has learned) lights behind the tower;
 *                noise fills the next 1.6 s; one dial turns and frames and actions sharpen together;
 *                the dream descends into the present and each frame that arrives is replaced by the
 *                real picture; a new dream condenses from the real frames
 *   evidence     the drawing leaves; Fig. 9, real AgiBot G1 robots, 10 unseen tasks
 *   implication  a new attempt: noise condenses into frames and worldlines; the opening frame
 * Times come from out/props.json (measured narration). The scene model is geometry.ts and world.tsx.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import { CHUNK_S, FIG9, mixPose, onSheet, type Pose, projector, RISE } from './geometry'
import { NEAR, OPEN, STYLES, WIDE } from './styleframes'
import { type Dream, VIDEO, WorldStage, type WorldState } from './world'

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

const win = (t: number, s: Span, fin = 0.25, fout = 0.25) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))
const lin = (x: number) => x
/** Mostly constant speed with soft ends: the robot executing a chunk. */
const cruise = (x: number) => 0.8 * x + 0.2 * easeInOut(x)

const Reel: React.FC<Props> = (props) => {
  const live = useTime()
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.clean1.start + 0.12 : live
  const T = Math.round(timing.duration * 30) / 30
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const probStart = scene('problem').start
  const coreStart = scene('core').start
  const chartStart = ev.chart.start
  const impl = scene('implication').start
  const labels = props.labels

  // ---- camera ----
  let pose: Pose = OPEN
  if (t >= probStart && t < coreStart) pose = mixPose(OPEN, NEAR, ramp(t, ev.dissolve.start, ev.dissolve.end + 0.5, easeInOut))
  else if (t >= coreStart && t < chartStart) {
    const toWide = ramp(t, ev.reset.start, ev.forest.end - 0.6, easeInOut)
    const toOpen = ramp(t, ev.noise.start - 0.25, ev.noise.end + 0.35, easeInOut)
    pose = mixPose(mixPose(NEAR, WIDE, toWide), OPEN, toOpen)
  }
  const w = (2 * Math.PI * t) / T // periodic drift, so the loop is seamless in motion too
  pose = { ...pose, pos: [pose.pos[0] + 0.45 * Math.sin(w), pose.pos[1] + 0.25 * Math.sin(2 * w), pose.pos[2]] }

  // ---- state ----
  const s: WorldState = { t, now: 0, present: { k: 1 }, dreams: [], forest: null, dial: 0, vla: 0, pose, gain: 1 }
  const stageOn = t < impl ? 1 - ramp(t, chartStart - 0.42, chartStart - 0.04) : ramp(t, ev.back.start, ev.back.end)
  let ticks = 0

  if (t < probStart) {
    // hook: the opening frame; the worldlines twinkle on 'never showed this motion'
    s.dreams.push({ at: 0, denoise: 1, k: 1, shimmer: win(t, ev.shimmer, 0.3, 0.6) })
    ticks = 1
  } else if (t < coreStart) {
    // problem: the dream falls back to noise and goes; the baseline reaches and grasps the shoe
    const re = ramp(t, ev.dissolve.start, ev.dissolve.start + 0.6, easeOut)
    const k = 1 - ramp(t, ev.dissolve.start + 0.25, ev.dissolve.end)
    if (k > 0) s.dreams.push({ at: 0, denoise: 1 - re, k })
    ticks = 1 - ramp(t, ev.dissolve.start, ev.dissolve.start + 0.3)
    const u =
      t < ev.reach.end
        ? 0.6 * ramp(t, ev.reach.start, ev.reach.end, easeInOut)
        : t < ev.grasp.end
          ? 0.6 + 0.14 * ramp(t, ev.grasp.start, ev.grasp.end)
          : 0.74 + 0.26 * ramp(t, ev.grasp.end, ev.grasp.end + 0.6, easeInOut)
    // a fresh attempt by the baseline: the grippers back off to the start, then the right one reaches
    s.present = { k: 1, habit: u, tau: 0.25 * (1 - ramp(t, ev.dissolve.start, ev.dissolve.end, easeInOut)) }
    s.vla = ramp(t, ev.reach.start - 0.3, ev.reach.start + 0.1) * (1 - 0.35 * ramp(t, ev.grasp.start, ev.grasp.end))
  } else if (t < chartStart) {
    // core
    const reset = ramp(t, ev.reset.start, ev.reset.end)
    s.present = reset < 0.5 ? { k: 1 - 1.4 * reset, habit: 1, tau: 0 } : { k: 0.3 + 0.7 * (2 * reset - 1) }
    s.vla = 0.4 * (1 - ramp(t, ev.reset.start, ev.reset.start + 0.3))
    // the forest: motion a video model has learned, lit behind the tower; it fades as the dream sharpens
    const fk = ramp(t, ev.forest.start, ev.forest.start + 0.4) * (1 - 0.7 * ramp(t, ev.noise.start - 0.2, ev.noise.end)) * (1 - ramp(t, ev.dream1.start + 0.6, ev.dream1.start + 2.2))
    if (fk > 0.003) s.forest = { k: fk, rise: ramp(t, ev.forest.start, ev.forest.end, easeOut), pulse: t > ev.dream1.start ? ((t - ev.dream1.start) / 1.1) % 1 : 0 }
    // the first dream: noise in the next 1.6 s, then 16 shared steps
    if (t >= ev.noise.start && t < ev.dream2.end) {
      const denoise = ramp(t, ev.dream1.start, ev.dream1.end, lin)
      const lit = 0.9 * Math.exp(-Math.max(0, t - ev.clean1.start) / 0.45) * (t >= ev.clean1.start ? 1 : 0)
      s.dreams.push({ at: 0, denoise, k: ramp(t, ev.noise.start, ev.noise.end), lit })
    }
    s.dial = ramp(t, ev.noise.start + 0.3, ev.noise.end + 0.2) * (1 - ramp(t, ev.move1.start, ev.move1.start + 0.35))
    ticks = ramp(t, ev.dream1.start, ev.dream1.start + 0.4) * (1 - ramp(t, ev.move1.start - 0.1, ev.move1.start + 0.2))
    // the robot executes: the dream descends into the present, frame by frame
    let now = CHUNK_S * ramp(t, ev.move1.start, ev.move1.end, cruise)
    let moving = t > ev.move1.start && t < ev.move1.end + 0.1 ? 1 : 0
    // and dreams again, from the real frames, then starts on the new chunk as the stage fades
    if (t >= ev.dream2.start - 0.1) {
      const d: Dream = { at: CHUNK_S, denoise: ramp(t, ev.dream2.start, ev.dream2.end, easeOut), k: ramp(t, ev.dream2.start - 0.1, ev.dream2.start + 0.12) }
      s.dreams.push(d)
      const run = ramp(t, ev.dream2.end + 0.05, chartStart - 0.05, lin)
      now += 0.55 * run
      if (run > 0 && run < 1) moving = 1
    }
    s.now = now
    if (s.present && t > ev.move1.start) {
      // a frame arrives every 0.2 s of task time; the present's edge lights as it is replaced
      const since = now - Math.floor(now * 5 + 1e-6) / 5
      s.present.flash = moving * Math.exp(-since / 0.07)
    }
    if (t > ev.dream2.start - 0.1 && t < ev.dream2.end) s.present = { ...s.present!, flash: Math.max(s.present?.flash ?? 0, 0.6 * (1 - ramp(t, ev.dream2.start - 0.1, ev.dream2.end))) }
  } else if (t >= impl) {
    // implication: a new attempt; noise condenses once more and the frame lands on frame 0
    const denoise = ramp(t, ev.redream.start, ev.redream.end - 0.5, lin)
    const lu = clamp01((t - ev.lit.start) / (ev.lit.end - ev.lit.start))
    const lit = t >= ev.lit.start && t <= ev.lit.end ? 0.85 * Math.sin(Math.PI * lu) ** 2 : 0
    s.dreams.push({ at: 0, denoise, k: 1, lit })
    ticks = ramp(t, ev.redream.end - 0.6, ev.redream.end - 0.1)
  }

  const P = projector(pose)
  const quoteSpan = { start: 0, end: coreStart - 0.05 }
  const quoteEnd = { start: ev.back.start + 0.15, end: T + 1 }
  const top = CHUNK_S * RISE // the chunk's last frame (ticks are hidden while the dream descends)

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {stageOn > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stageOn) }}>
          <WorldStage state={s} />
          {/* time tags on the tower's right edge */}
          <Tick at={P.px(onSheet([1, 1], 0))} text="now" o={ticks} />
          <Tick at={P.px(onSheet([1, 1], top))} text="+1.6 s" color={VIDEO} o={ticks} />
        </div>
      )}
      {/* explanatory labels: at most one at the top and one in the scene */}
      <TopLabel t={t} span={quoteSpan} text={labels.hook?.[0]} quote />
      <TopLabel t={t} span={quoteEnd} text={labels.implication?.[0]} quote />
      <SceneLabel t={t} span={{ start: ev.reach.start + 0.25, end: coreStart + 0.25 }} at={P.px(onSheet([-0.15, 1.0], 0))} text={labels.problem?.[0]} color={palette.muted} swatch="dashed" />
      <TopLabel t={t} span={{ start: ev.forest.start + 0.3, end: ev.noise.start + 0.05 }} text={labels.core?.[0]} />
      <TopLabel t={t} span={{ start: ev.dream1.start + 0.6, end: ev.move1.start }} text={labels.core?.[1]} swatches />
      <TopLabel t={t} span={{ start: ev.move1.start + 0.1, end: ev.dream2.end + 0.45 }} text={labels.core?.[2]} />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

// ----- overlays --------------------------------------------------------------------------------------------
const SHADOW = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(s.start <= 0 ? 1 : clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))

const TopLabel: React.FC<{ t: number; span: Span; text?: string; quote?: boolean; swatches?: boolean }> = ({ t, span, text, quote, swatches }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: span.start <= 0 ? undefined : `translateY(${(1 - o) * 8}px)`, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 14 }}>
      {swatches && <span style={{ width: 34, height: 0, borderTop: `3px dashed ${VIDEO}`, display: 'inline-block' }} />}
      {swatches && <span style={{ width: 13, height: 13, borderRadius: 7, background: palette.flow, display: 'inline-block', marginRight: 4, boxShadow: `0 0 8px ${palette.flow}` }} />}
      <div style={{ fontSize: quote ? 40 : 36, fontWeight: quote ? 500 : 540, fontStretch: quote ? '90%' : '80%', color: palette.ink, letterSpacing: '0.005em' }}>{text}</div>
    </div>
  )
}

const SceneLabel: React.FC<{ t: number; span: Span; at: [number, number]; text?: string; color: string; swatch?: 'dashed' }> = ({ t, span, at, text, color, swatch }) => {
  const o = fade(t, span, 0.25, 0.2)
  if (!text || o <= 0) return null
  const width = 560
  const left = Math.max(SAFE.left, Math.min(at[0], SAFE.right - width))
  const top = Math.min(1262, at[1] - 62)
  return (
    <div style={{ position: 'absolute', left, top, width, fontFamily: FONT, opacity: o, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 14 }}>
      {swatch && <span style={{ width: 40, height: 0, borderTop: `3px dashed #7D8AA6`, display: 'inline-block', flex: 'none' }} />}
      <div style={{ fontSize: 33, fontWeight: 560, fontStretch: '80%', color, whiteSpace: 'nowrap' }}>{text}</div>
    </div>
  )
}

const Tick: React.FC<{ at: [number, number]; text: string; color?: string; o?: number }> = ({ at, text, color = palette.muted, o = 1 }) =>
  o > 0.003 ? <div style={{ position: 'absolute', left: at[0] + 26, top: at[1] - 18, fontFamily: FONT, fontSize: 27, fontWeight: 520, fontStretch: '80%', color, opacity: o, textShadow: SHADOW, whiteSpace: 'nowrap' }}>{text}</div> : null

/** Fig. 9, real AgiBot G1, ten unseen tasks: one protocol, one 0 to 100% scale, printed values. */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start - 0.1) / 0.35), clamp01((span.end - t) / 0.25))
  if (o <= 0) return null
  const [dz, pi, scratch] = chart.rows
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-9
  if (!same(dz.value, FIG9.dreamzero) || !same(pi.value, FIG9.pi05Pretrained) || !same(scratch.value, FIG9.scratch.groot)) throw new Error('storyboard chart rows no longer match Fig. 9 in geometry.ts')
  const X0 = SAFE.left
  const X1 = SAFE.right - 30
  const x = (v: number) => X0 + (X1 - X0) * v
  const axes = ramp(t, span.start + 0.2, span.start + 0.8, easeOut)
  const gB = ramp(t, ev.base.start, ev.base.start + 0.8, easeOut)
  const gS = ramp(t, ev.base.start + 0.25, ev.base.start + 0.9, easeOut)
  const gD = ramp(t, ev.ours.start, ev.ours.start + 0.9, easeOut)
  const gN = ramp(t, ev.notes.start, ev.notes.end, easeOut)
  const desc: React.CSSProperties = { fontFamily: FONT, fontSize: 28, fontWeight: 460, fontStretch: '85%', fill: palette.muted }
  const note: React.CSSProperties = { fontFamily: FONT, fontSize: 25, fontWeight: 460, fontStretch: '82%', fill: palette.muted }
  const rowLabel: React.CSSProperties = { fontFamily: FONT, fontSize: 32, fontWeight: 520, fontStretch: '80%' }
  const num: React.CSSProperties = { fontFamily: FONT, fontSize: 54, fontWeight: 640, fill: palette.ink }
  const accent = VIDEO
  const slate = '#56627D'
  const YD = 620
  const YP = 780
  const YS = 920
  const BAR = 54
  const AX = 1004
  const [n1, n2] = [FIG9.untie.dreamzero, FIG9.untie.pi05].map((v) => `${(v * 100).toFixed(1)}%`)
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="dzglow" filterUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <feGaussianBlur stdDeviation="9" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <text x={X0} y={STAGE.top + 34} style={{ fontFamily: FONT, fontSize: 38, fontWeight: 560, fontStretch: '80%', fill: palette.ink }}>
          {chart.head}
        </text>
        <text x={X0} y={STAGE.top + 82} style={desc}>
          {chart.sub}
        </text>
        <text x={X0} y={STAGE.top + 120} style={desc}>
          Unseen rooms and objects; no data from these tasks
        </text>
        {/* DreamZero */}
        <g opacity={clamp01(gD * 4)}>
          <text x={X0} y={YD - 20} style={{ ...rowLabel, fill: palette.ink }}>
            {dz.label}
          </text>
          <rect x={X0} y={YD} width={(x(dz.value) - X0) * gD} height={BAR} fill={accent} filter="url(#dzglow)" opacity={0.95} />
          <text x={x(dz.value) + 22} y={YD + 44} style={num} opacity={clamp01((gD - 0.6) / 0.4)}>
            {dz.display}
          </text>
        </g>
        {/* the best VLA baseline, pretrained on other robots' data */}
        <text x={X0} y={YP - 20} style={{ ...rowLabel, fill: palette.muted }} opacity={axes}>
          {pi.label}
        </text>
        <rect x={X0} y={YP} width={Math.max(3, (x(pi.value) - X0) * gB)} height={BAR} fill={slate} opacity={axes} />
        <text x={x(pi.value) + 22} y={YP + 44} style={num} opacity={clamp01((gB - 0.6) / 0.4)}>
          {pi.display}
        </text>
        {/* VLAs from image-text models only */}
        <text x={X0} y={YS - 20} style={{ ...rowLabel, fontSize: 30, fill: palette.muted }} opacity={axes}>
          {scratch.label}
        </text>
        <rect x={X0} y={YS} width={Math.max(3, (x(scratch.value) - X0) * gS)} height={BAR * 0.6} fill={slate} opacity={axes} />
        <text x={X0 + 30} y={YS + 28} style={{ ...num, fontSize: 40, fill: palette.muted }} opacity={clamp01((gS - 0.6) / 0.4)}>
          {scratch.display}
        </text>
        {/* scale */}
        <line x1={X0} x2={X0 + (X1 - X0) * axes} y1={AX} y2={AX} stroke={palette.hairline} strokeWidth={2} />
        {[0, 0.5, 1].map((v) => (
          <g key={v} opacity={axes}>
            <line x1={x(v)} x2={x(v)} y1={AX - 6} y2={AX + 8} stroke={palette.muted} strokeWidth={1.5} />
            <text x={x(v)} y={AX + 42} textAnchor={v === 0 ? 'start' : v === 1 ? 'end' : 'middle'} style={desc}>
              {v === 0 ? '0' : `${Math.round(v * 100)}%`}
            </text>
          </g>
        ))}
        {/* what the numbers are */}
        <g opacity={gN}>
          <text x={X0} y={AX + 116} style={note}>
            Task progress gives partial credit; it is not a success rate.
          </text>
          <text x={X0} y={AX + 152} style={note}>
            8 rollouts per task, on 4 robots.
          </text>
          <text x={X0} y={AX + 188} style={note}>
            Every model trained on the same ~500 h of AgiBot data.
          </text>
          <text x={X0} y={AX + 240} style={{ ...note, fill: palette.ink }}>
            Untie Shoelaces, averaged over four setups including a shoe:
          </text>
          <text x={X0} y={AX + 276} style={{ ...note, fill: palette.ink }}>
            DreamZero {n1}, π0.5 {n2}.
          </text>
        </g>
      </svg>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Acting is part of the dream.
  </div>
)

export default Reel
