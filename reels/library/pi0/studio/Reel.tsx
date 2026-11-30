/**
 * π0, composed in Remotion. Visual language: the motion score (styleframe A), with flow time drawn
 * as depth (styleframe B) at the moment the noise becomes motion.
 *   hook         frame 0 is the last frame: noise in the chunk's fourteen lanes, the two stacks dim,
 *                the arms waiting; the noise condenses into curves and the arms start to reach
 *   problem      rewind; the language model alone answers in tokens, one at a time, snapped to
 *                bins, while the robot's clock sweeps the chunk's 700 empty slots fifty a second
 *   core         the expert assembles beside the language model and reads it; the language model's
 *                single pass is cached; fifty action tokens seed the band with noise; ten pulses
 *                carry every value along a straight thread while the camera turns to show flow
 *                time as depth; the chunk resolves and a playhead starts along it
 *   evidence     the drawing leaves; shirt folding, four models, trial counts
 *   implication  the drawing returns; the language model glows and emits nothing; the expert's
 *                threads and fan light; the curves give way to fresh noise: the opening frame
 * Times come from out/props.json (measured narration). The scene model is geometry.ts.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import { BAND, EXEC, FIG7_SHIRT, flowStates, H, HOME, jointsAt, mixPose, orbit, plateY, type Pose, projector, STACK, STEPS, type V3, VLM } from './geometry'
import { STYLES } from './styleframes'
import { REST, WorldStage, type WorldState } from './world'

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

/** Two noise samples: the opening chunk (also the closing frame) and the core's new chunk. */
const OPENING = flowStates(2410)
const CORE = flowStates(2411)

// ----- camera ---------------------------------------------------------------------------------------------
/** The opening and closing frame: the stacks above, the chunk, the arms over the shirt. */
const OPEN: Pose = { pos: [0, 10, 19], target: [0, 1.2, -0.5], fov: 29 }
/** A little closer on the language model and the band, for the tokens. */
const PROB: Pose = { pos: [-0.3, 9.7, 18.2], target: [-0.2, 1.28, -0.6], fov: 29 }
/** Up to the stacks: the expert assembles beside the language model. */
const STACKS: Pose = { pos: [0.5, 6.5, 14.2], target: [-0.25, 2.25, -1.4], fov: 31 }
/** Back out to stacks and band for the seed. */
const SEED: Pose = { pos: [0.4, 6.6, 13.8], target: [-0.15, 2.2, -1.3], fov: 31 }
/** Turned to the side: flow time recedes as depth behind the band. */
const SIDE: Pose = { pos: [7.6, 5.2, 8.8], target: [0.1, 1.75, -2.3], fov: 32 }
const DEPTH = 2.8

/** A stepped progression over N flow steps: k moves in the last part of each step, after the pulse. */
function stepped(p: number, n = STEPS) {
  const f = clamp01(p) * n
  const j = Math.min(n - 1, Math.floor(f))
  const u = p >= 1 ? 1 : f - j
  const move = clamp01((u - 0.55) / 0.45)
  return { k: j + move * move * (3 - 2 * move), j, pulse: clamp01(u / 0.6), fan: clamp01((u - 0.42) / 0.5), done: p >= 1 }
}
const bump = (t: number, at: number, rise: number, fall: number) => (t < at ? clamp01(1 - (at - t) / rise) ** 2 : Math.exp(-(t - at) / fall))

// ----- the reel ----------------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  const live = useTime()
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.resolve.start + 0.4 : live
  const T = Math.round(timing.duration * 30) / 30
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const probStart = scene('problem').start
  const coreStart = scene('core').start
  const chartStart = ev.chart.start
  const impl = scene('implication').start
  const labels = props.labels

  // ---- camera ----
  let pose: Pose
  if (t < probStart) pose = OPEN
  else if (t < coreStart) pose = mixPose(OPEN, PROB, ramp(t, ev.rewind.start, ev.rewind.end + 0.8, easeInOut))
  else if (t < chartStart) {
    pose = mixPose(PROB, STACKS, ramp(t, ev.rise.start, ev.rise.end, easeInOut))
    pose = mixPose(pose, SEED, ramp(t, ev.cache.end - 0.3, ev.seed.end, easeInOut))
    pose = mixPose(pose, SIDE, ramp(t, ev.turn.start, ev.flow.start + 1.3, easeInOut))
  } else pose = OPEN
  pose = orbit(pose, 0.035 * Math.sin((2 * Math.PI * t) / T)) // periodic: the loop is seamless in motion too

  // ---- state ----
  const s: WorldState = { ...REST, t, arms: HOME, flow: { states: OPENING, k: 0 } }
  const stageOn = t < impl ? 1 - ramp(t, chartStart - 0.42, chartStart - 0.04) : ramp(t, impl, ev.back.end)

  if (t < probStart) {
    // hook: the noise condenses in ten quick pulses; the head runs 25 actions; the arms start to reach
    const h = stepped(ramp(t, ev.hookflow.start, ev.hookflow.end, (x) => x))
    s.flow = { states: OPENING, k: h.k }
    if (t > ev.hookflow.start && !h.done) s.pulse = h.pulse
    const ph = ramp(t, ev.hookplay.start, ev.hookplay.end, (x) => x) * EXEC
    if (t >= ev.hookplay.start) s.playhead = ph
    s.arms = jointsAt(ph / (H - 1))
  } else if (t < coreStart) {
    // problem: rewind, then the language model alone, one token at a time; the clock runs ahead
    const rw = ramp(t, ev.rewind.start, ev.rewind.end, easeInOut)
    s.flow = { states: OPENING, k: STEPS }
    s.fog = 1 - rw
    s.arms = jointsAt(((1 - rw) * EXEC) / (H - 1))
    s.expert = 1 - rw
    s.tokens = Math.max(0, (t - ev.tokens.start) * 9.5)
    s.bins = ramp(t, ev.tokens.start, ev.tokens.start + 0.5)
    s.slots = ramp(t, ev.tokens.start, ev.tokens.start + 0.6)
    if (t >= ev.clock.start) s.playhead = ((t - ev.clock.start) * 50) % H
  } else if (t < chartStart) {
    // core
    const out = 1 - ramp(t, coreStart, coreStart + 0.5)
    s.tokens = out > 0.01 ? (coreStart - ev.tokens.start) * 9.5 : 0
    s.tokenK = out
    s.bins = 0.6 * out
    // the 700 empty slots keep waiting until the seed fills them with noise
    s.slots = 1 - ramp(t, ev.seed.start, ev.seed.end)
    s.flow = null
    s.build = ramp(t, ev.build.start, ev.build.end, (x) => x)
    s.expert = s.build > 0 ? 1 : 0
    s.threads = ramp(t, ev.threads.start, ev.threads.end)
    s.vlmWave = t >= ev.cache.start && t <= ev.cache.end + 0.2 ? ramp(t, ev.cache.start, ev.cache.end, (x) => x) * 1.15 : -1
    s.vlmLit = ramp(t, ev.cache.start + 0.25, ev.cache.end)
    // the seed: fifty action tokens light and send noise down the fan
    s.actTokens = ramp(t, ev.seed.start, ev.seed.start + 0.3)
    s.fan = 0.7 * ramp(t, ev.seed.start, ev.seed.end)
    if (t >= ev.seed.start) {
      s.flow = { states: CORE, k: 0 }
      s.fog = ramp(t, ev.seed.start + 0.15, ev.seed.end)
    }
    // ten flow steps: each pulse climbs the expert, reads the cached language model, and moves every value
    if (t >= ev.flow.start) {
      const f = stepped(ramp(t, ev.flow.start, ev.flow.end, (x) => x))
      s.flow = { states: CORE, k: f.k }
      s.trails = 1
      s.depth = DEPTH
      if (!f.done) {
        s.pulse = f.pulse
        s.read = f.pulse
        s.fanPulse = f.fan
      }
      s.threads = 1
      s.trails = 1 - 0.35 * ramp(t, ev.resolve.start + 0.2, ev.play.end)
    }
    s.curves = t >= ev.resolve.start ? 0.6 + 0.6 * bump(t, ev.resolve.start + 0.1, 0.1, 0.35) : 0
    s.body = 1 - ramp(t, ev.turn.start, ev.flow.start + 0.5) // the table and arms leave the side view
    if (t >= ev.play.start) {
      const ph = ramp(t, ev.play.start, ev.play.end, (x) => x) * EXEC
      s.playhead = ph
    }
  } else {
    // implication: the drawing returns; the language model glows and emits nothing; the expert reads it once
    // more; the curves give way to fresh noise, the opening frame
    s.flow = { states: CORE, k: STEPS }
    s.curves = 0.25 * (1 - ramp(t, ev.renoise.start, ev.renoise.end))
    const glow = ramp(t, ev.glow.start, ev.glow.start + 0.6) * (1 - ramp(t, ev.renoise.start, ev.loop.start))
    s.vlmLit = glow
    s.vlmWave = t >= ev.glow.start && t < ev.glow.end ? ramp(t, ev.glow.start, ev.glow.end, (x) => x) : -1
    const steer = ramp(t, ev.steer.start, ev.steer.start + 0.25) * (1 - ramp(t, ev.steer.end, ev.loop.start))
    s.threads = steer
    s.read = steer * clamp01((t - ev.steer.start) / (ev.steer.end - ev.steer.start))
    s.pulse = t >= ev.steer.start && t < ev.steer.end ? ramp(t, ev.steer.start, ev.steer.end, (x) => x) : -1
    // the expert's step reaches the band through the fan: how the language model steers
    s.fan = 0.6 * steer
    s.fanPulse = t >= ev.steer.start && t < ev.renoise.end ? ramp(t, ev.steer.start + 0.3, ev.renoise.start + 0.5, (x) => x) : -1
    const rn = ramp(t, ev.renoise.start, ev.renoise.end, easeInOut)
    s.fog = 1 - rn
    s.next = { states: OPENING, k: 0, fog: rn }
    if (t >= ev.renoise.end) {
      s.flow = { states: OPENING, k: 0 }
      s.fog = 1
      s.next = null
    }
  }

  const proj = projector(pose)
  const px = (v: V3) => proj(v)
  const flowK = t >= ev.flow.start && t < ev.resolve.start ? Math.min(STEPS, stepped(ramp(t, ev.flow.start, ev.flow.end, (x) => x)).j + 1) : STEPS

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {stageOn > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stageOn) }}>
          <WorldStage state={s} pose={pose} />
        </div>
      )}
      {/* explanatory labels: at most one at the top and one in the scene */}
      <TopLabel t={t} span={{ start: ev.hookflow.end + 0.05, end: probStart - 0.05 }} text={labels.hook?.[0]} color={palette.flow} />
      <TopLabel t={t} span={{ start: ev.tokens.start + 0.1, end: coreStart - 0.05 }} text={labels.problem?.[0]} color={palette.tokens} />
      <SceneLabel t={t} span={{ start: ev.clock.start + 0.15, end: coreStart - 0.05 }} at={px([BAND.x0, BAND.y0 - 0.32, BAND.z])} text={labels.problem?.[1]} />
      <TopLabel t={t} span={{ start: ev.build.start + 0.15, end: ev.cache.start - 0.05 }} text={labels.core?.[0]} color={palette.flow} />
      <SceneLabel t={t} span={{ start: ev.cache.start + 0.2, end: ev.seed.end }} at={px([VLM.x0, plateY(17) + 0.3, STACK.z + STACK.depth / 2])} text={labels.core?.[1]} />
      <TopLabel t={t} span={{ start: ev.flow.start, end: ev.resolve.start }} text={labels.core?.[2] ? `Flow step ${flowK} of ${STEPS}` : undefined} color={palette.flow} />
      <TopLabel t={t} span={{ start: ev.resolve.start, end: chartStart - 0.45 }} text={labels.core?.[3]} color={palette.flow} />
      <TopLabel t={t} span={{ start: ev.renoise.start, end: ev.loop.start + 0.25 }} text={labels.implication?.[0]} />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

// ----- overlays --------------------------------------------------------------------------------------------
const SHADOW = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(s.start <= 0 ? 1 : clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))

const TopLabel: React.FC<{ t: number; span: Span; text?: string; color?: string }> = ({ t, span, text, color = palette.ink }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: SHADOW }}>
      <div style={{ fontSize: 36, fontWeight: 540, fontStretch: '80%', color, letterSpacing: '0.005em' }}>{text}</div>
    </div>
  )
}

const SceneLabel: React.FC<{ t: number; span: Span; at: [number, number]; text?: string }> = ({ t, span, at, text }) => {
  const o = fade(t, span, 0.25, 0.2)
  if (!text || o <= 0) return null
  const left = Math.max(SAFE.left, Math.min(at[0], SAFE.right - 520))
  const top = Math.max(STAGE.top + 60, Math.min(1262, at[1] - 22))
  return (
    <div style={{ position: 'absolute', left, top, fontFamily: FONT, opacity: o, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 22, height: 1.5, background: palette.ink, opacity: 0.7 }} />
      <div style={{ fontSize: 32, fontWeight: 540, fontStretch: '80%', color: palette.ink }}>{text}</div>
    </div>
  )
}

/** Fig. 7, shirt folding: four models on one scale, trial counts on every row (claims c20, c22, c24). */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start) / 0.25), clamp01((span.end - t) / 0.25))
  if (o <= 0) return null
  const expect = [FIG7_SHIRT.pi0, FIG7_SHIRT.pi0Small, FIG7_SHIRT.openvla, FIG7_SHIRT.octo]
  chart.rows.forEach((r, i) => {
    if (Math.abs(r.value - expect[i]) > 1e-9) throw new Error('storyboard chart rows no longer match Fig. 7 in geometry.ts')
  })
  const X0 = SAFE.left
  const X1 = SAFE.right
  const grow = [ramp(t, ev.bar1.start, ev.bar1.end, easeOut), ramp(t, ev.bar2.start, ev.bar2.end, easeOut), ramp(t, ev.zeros.start, ev.zeros.end, easeOut), ramp(t, ev.zeros.start + 0.15, ev.zeros.end + 0.15, easeOut)]
  const axes = ramp(t, span.start + 0.05, span.start + 0.55, easeOut)
  const note = ramp(t, ev.note.start, ev.note.end)
  const Y0 = 650
  const PITCH = 150
  const BAR = 46
  const desc: React.CSSProperties = { fontFamily: FONT, fontSize: 28, fontWeight: 460, fontStretch: '85%', fill: palette.muted }
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="pglow" filterUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <feGaussianBlur stdDeviation="9" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <text x={X0} y={STAGE.top + 70} style={{ fontFamily: FONT, fontSize: 40, fontWeight: 560, fontStretch: '85%', fill: palette.ink }}>
          {chart.head}
        </text>
        <text x={X0} y={STAGE.top + 118} style={desc}>
          {chart.sub}
        </text>
        {chart.rows.map((r, i) => {
          const y = Y0 + i * PITCH
          const g = grow[i]
          const color = r.highlight ? palette.flow : i === 1 ? '#6B7894' : '#56627D'
          const shown = clamp01((g - 0.5) / 0.5)
          return (
            <g key={r.label} opacity={axes}>
              <text x={X0} y={y - 20} style={{ fontFamily: FONT, fontSize: 31, fontWeight: r.highlight ? 560 : 500, fontStretch: '80%', fill: r.highlight ? palette.ink : palette.muted }}>
                {r.label}
              </text>
              <text x={X1} y={y - 20} textAnchor="end" style={{ fontFamily: FONT, fontSize: 34, fontWeight: 620, fill: palette.ink, fontVariantNumeric: 'tabular-nums' }} opacity={shown}>
                {r.display}
              </text>
              {/* the track: ten trials, a tick for each */}
              <line x1={X0} x2={X1} y1={y + BAR / 2} y2={y + BAR / 2} stroke={palette.hairline} strokeWidth={2} />
              {Array.from({ length: FIG7_SHIRT.trials + 1 }, (_, k) => (
                <line key={k} x1={X0 + ((X1 - X0) * k) / FIG7_SHIRT.trials} x2={X0 + ((X1 - X0) * k) / FIG7_SHIRT.trials} y1={y + BAR / 2 - (k % 5 === 0 ? 9 : 5)} y2={y + BAR / 2 + (k % 5 === 0 ? 9 : 5)} stroke={palette.muted} strokeWidth={1.2} opacity={0.6} />
              ))}
              {r.value > 0 ? (
                <rect x={X0} y={y} width={(X1 - X0) * r.value * g} height={BAR} fill={color} filter={r.highlight ? 'url(#pglow)' : undefined} opacity={r.highlight ? 0.95 : 1} />
              ) : (
                <rect x={X0} y={y} width={3} height={BAR} fill={color} opacity={shown} />
              )}
            </g>
          )
        })}
        <text x={X0} y={Y0 + 4 * PITCH - 6} style={{ ...desc, fontSize: 27 }} opacity={note}>
          Task seen in pre-training. Baselines trained fewer steps;
        </text>
        <text x={X0} y={Y0 + 4 * PITCH + 32} style={{ ...desc, fontSize: 27 }} opacity={note}>
          a π0 trained as briefly still beat them.
        </text>
      </svg>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 66, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    It steers the flow.
  </div>
)

export default Reel
