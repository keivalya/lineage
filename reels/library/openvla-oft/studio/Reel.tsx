/**
 * OpenVLA-OFT, composed in Remotion. Visual language: depth counts sequential passes (styleframe A),
 * with string-art attention (styleframe B) for the moment every slot sees every other.
 *   hook         frame 0 is the closing frame: a plan of 8 steps x 7 numbers, face-on, its path lit.
 *                It drains, and OpenVLA spells the first step back in, one token per pass
 *   problem      the camera turns: each token sits one pass deeper than the last, a corridor of 56
 *                frames with the feedback thread zig-zagging through it, while the gripper waits
 *   core         the corridor folds flat into 56 empty slots; filaments join every pair; one pass
 *                sweeps through and fills them all at once; distances to a demonstration shrink;
 *                the gripper runs the eight steps without waiting
 *   evidence     the drawing leaves; Tables I and II as three rows: success and actions per second
 *   implication  the flat plan returns at an angle and turns face-on: the opening frame, one pass deep
 * Every time comes from out/props.json (measured narration, named events in sheet.json).
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { clamp01, easeInOut, easeOut, linear, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import { COLS, GH, GW, PLAN, POSE, type Pose, RESULTS, depthOf, mixPose, projector } from './geometry'
import { STYLES } from './styleframes'
import { LOOP, REST, WorldStage, type WorldState } from './world'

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

const bump = (t: number, a: number, rise: number, fall: number) => (t < a - rise ? 0 : t < a ? ((t - (a - rise)) / rise) ** 2 : Math.exp(-(t - a) / fall))
/** Gripper opening along the path: the gripper row of the step in progress. */
const openAlong = (u: number) => {
  const f = Math.max(0, Math.min(COLS - 1, u - 0.5))
  const j = Math.floor(f)
  const v = PLAN[6][j] + (PLAN[6][Math.min(COLS - 1, j + 1)] - PLAN[6][j]) * (f - j)
  return 0.5 + 0.5 * v
}

const Reel: React.FC<Props> = (props) => {
  const live = useTime()
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.fill.start + 0.55 : live
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const problem = scene('problem').start
  const core = scene('core').start
  const impl = scene('implication').start
  const chartStart = ev.chart.start
  const labels = props.labels

  // ---- camera ----
  let pose: Pose
  if (t < core) {
    const turned = mixPose(POSE.face, POSE.corridor, ramp(t, ev.turn.start, ev.turn.end, easeInOut))
    pose = mixPose(turned, POSE.corridorFar, ramp(t, ev.far.start, ev.far.end + 0.4, linear))
  } else if (t < impl) pose = mixPose(POSE.corridorFar, POSE.work, ramp(t, ev.fold.start, ev.fold.end + 0.2, easeInOut))
  else pose = mixPose(POSE.work, POSE.face, ramp(t, ev.face.start, ev.face.end, easeInOut))

  // ---- state ----
  let s: WorldState = { ...REST, t }
  let stageOn = 1
  if (t < problem) {
    // hook: the plan drains; the first step is spelled back in, one token per pass (face-on)
    const d = ramp(t, ev.drain.start, ev.drain.end)
    s = { ...s, plan: 1 - d, path: 1 - 0.72 * d, lit: COLS * (1 - d), grid: 1 }
    s.written = clamp01((t - ev.spell.start) / (ev.spell.end - ev.spell.start)) * 7
    s.tokens = 1
    s.thread = 1
    s.hist = ramp(t, ev.spell.start, ev.spell.start + 0.08, linear) * (1 - ramp(t, ev.spell.end - 0.02, ev.spell.end + 0.1, linear))
    s.active = ramp(t, ev.spell.start, ev.spell.start + 0.1) * (1 - ramp(t, ev.spell.end, ev.spell.end + 0.3))
  } else if (t < core) {
    // problem: the turn reveals the depth; the run fills the corridor while the gripper waits
    const u = ramp(t, ev.turn.start, ev.turn.end, easeInOut)
    const x = ramp(t, ev.run.start, ev.run.end, linear)
    s = { ...s, corridor: u, active: 1, tokens: 1, thread: 1, path: 0.28, lit: 0 }
    s.written = 7 + 49 * x ** 1.55
    s.hist = ramp(t, ev.run.start, ev.run.start + 0.08, linear) * (1 - ramp(t, ev.run.start + 0.6, ev.run.start + 1.6))
    s.grid = 1 - 0.45 * u
    s.table = 1 - 0.75 * u
    s.object = 1 - 0.92 * u
  } else if (t < chartStart) {
    // core: fold flat, empty slots, filaments, one pass fills every slot, grade, run the chunk
    const f = ramp(t, ev.fold.start, ev.fold.end, easeInOut)
    const fillOn = ramp(t, ev.fill.start, ev.fill.start + 0.1, linear)
    const gr = ramp(t, ev.grade.start, ev.grade.end, easeInOut)
    s = { ...s, written: 56, depth: 1 - f, corridor: (1 - f) ** 3, tokens: 1 - ramp(t, ev.fold.start, ev.fold.start + 0.9), thread: 1 - ramp(t, ev.fold.start, ev.fold.start + 0.6) }
    s.active = 0
    s.grid = 0.55 + 0.35 * f
    s.table = 0.3 + 0.7 * f
    s.object = 0.2 + 0.8 * f
    s.slots = ramp(t, ev.slots.start, ev.slots.end) * (1 - ramp(t, ev.fill.start, ev.fill.start + 0.5))
    s.filaments = ramp(t, ev.attend.start, ev.attend.end, linear) * (1 - 0.7 * ramp(t, ev.fill.start, ev.fill.start + 0.9)) * (1 - ramp(t, ev.grade.start - 0.3, ev.grade.start + 0.3))
    s.pass = Math.sin(Math.PI * ramp(t, ev.pass.start, ev.pass.end, linear))
    s.passZ = 1.3 - 2.6 * ramp(t, ev.pass.start, ev.pass.end, linear)
    s.plan = fillOn
    s.fill = 1 + 0.8 * bump(t, ev.fill.start + 0.08, 0.08, 0.35)
    s.grade = gr
    s.demo = ramp(t, ev.grade.start - 0.25, ev.grade.start + 0.25) * (1 - ramp(t, ev.grade.end + 0.05, ev.grade.end + 0.4))
    s.links = bump(t, ev.fill.start + 0.25, 0.25, 0.7)
    s.path = 0.28 + 0.72 * ramp(t, ev.fill.start, ev.fill.start + 0.4)
    s.lit = COLS * ramp(t, ev.fill.start + 0.05, ev.fill.start + 0.5, linear)
    const gu = COLS * ramp(t, ev.go.start, ev.go.end, easeInOut)
    s.grip = { u: gu, open: openAlong(gu), k: 1 }
    stageOn = 1 - ramp(t, chartStart - 0.42, chartStart - 0.05)
  } else if (t < impl) {
    stageOn = 0
  } else {
    // implication: the flat plan returns and turns face-on into the opening frame
    s = { ...LOOP, t }
    stageOn = ramp(t, ev.back.start, ev.back.end)
    // 'in one pass': one quiet sweep through the plane, gone before the loop frame
    const sw = ramp(t, ev.echo.start, ev.echo.end, linear)
    s.pass = 0.75 * Math.sin(Math.PI * sw)
    s.passZ = 1.1 - 2.2 * sw
    s.fill = 1 + 0.45 * bump(t, (ev.echo.start + ev.echo.end) / 2, 0.08, 0.3)
  }

  const P = projector(pose)
  const far = P([GW / 2 + 0.16, GH / 2 + 0.16, depthOf(55)])

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {stageOn > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stageOn), maskImage: MASK, WebkitMaskImage: MASK }}>
          <WorldStage state={s} pose={pose} />
        </div>
      )}
      {/* explanatory labels: never more than two at once */}
      <TopLabel t={t} span={{ start: ev.spell.start + 0.1, end: problem - 0.05 }} text={labels.hook?.[0]} />
      <TopLabel t={t} span={{ start: ev.turn.start + 0.45, end: core - 0.05 }} text={labels.problem?.[0]} />
      <SceneLabel t={t} span={{ start: ev.turn.end + 0.2, end: core - 0.05 }} at={far} text={labels.problem?.[1]} color={palette.tokens} />
      <TopLabel t={t} span={{ start: ev.attend.start, end: ev.pass.start - 0.05 }} text={labels.core?.[0]} />
      <TopLabel t={t} span={{ start: ev.pass.start, end: ev.grade.start - 0.3 }} text={labels.core?.[1]} />
      <TopLabel t={t} span={{ start: ev.grade.start - 0.25, end: chartStart - 0.45 }} text={labels.core?.[2]} />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

const MASK = 'linear-gradient(to bottom, #000 0px, #000 1292px, transparent 1320px)'

// ----- overlays -----------------------------------------------------------------------------------
const SHADOW = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))

const TopLabel: React.FC<{ t: number; span: Span; text?: string; color?: string }> = ({ t, span, text, color = palette.ink }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: SHADOW, fontSize: 36, fontWeight: 540, fontStretch: '80%', color, letterSpacing: '0.005em' }}>
      {text}
    </div>
  )
}

const SceneLabel: React.FC<{ t: number; span: Span; at: [number, number]; text?: string; color: string }> = ({ t, span, at, text, color }) => {
  const o = fade(t, span, 0.3, 0.2)
  if (!text || o <= 0) return null
  const right = Math.max(1080 - SAFE.right, 1080 - at[0] - 4)
  return (
    <div style={{ position: 'absolute', right, top: at[1] - 58, fontFamily: FONT, opacity: o, textShadow: SHADOW, fontSize: 32, fontWeight: 580, fontStretch: '80%', color, whiteSpace: 'nowrap' }}>
      {text}
    </div>
  )
}

/** Tables I and II: three rows, each with LIBERO success (bar) and measured actions per second. */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start - 0.3) / 0.35), clamp01((span.end - 0.1 - t) / 0.3))
  if (o <= 0) return null
  chart.rows.forEach((r, i) => {
    if (Math.abs(r.value - RESULTS[i].success) > 1e-9) throw new Error('storyboard chart rows no longer match RESULTS in geometry.ts')
  })
  const X0 = SAFE.left
  const BARW = 600
  const speedOn = (i: number) => ramp(t, ev.speed.start + i * 0.22, ev.speed.start + i * 0.22 + 0.4)
  const grow = (i: number) => ramp(t, ev.bars.start + i * 0.3, ev.bars.start + i * 0.3 + 0.8, easeOut)
  const foot = ramp(t, ev.bars.end - 0.2, ev.bars.end + 0.3)
  const ROW0 = 560
  const GAP = 182
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: X0, right: 1080 - SAFE.right, top: STAGE.top + 18 }}>
        <div style={{ fontSize: 42, fontWeight: 580, fontStretch: '88%', color: palette.ink, letterSpacing: '-0.005em' }}>{chart.head}</div>
        <div style={{ marginTop: 10, fontSize: 28, fontWeight: 440, fontStretch: '88%', color: palette.muted }}>{chart.sub}</div>
      </div>
      {chart.rows.map((r, i) => {
        const y = ROW0 + i * GAP
        const g = grow(i)
        const color = r.highlight ? palette.regression : i === 0 ? '#56627D' : '#7F8BA6'
        const hz = RESULTS[i].hz
        return (
          <div key={r.label} style={{ position: 'absolute', left: X0, width: SAFE.right - SAFE.left, top: y }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <span style={{ fontSize: 33, fontWeight: 540, fontStretch: '80%', color: r.highlight ? palette.ink : palette.muted }}>{r.label}</span>
              <span style={{ fontSize: 30, fontWeight: 560, fontStretch: '82%', color: r.highlight ? palette.regression : palette.ink, opacity: speedOn(i), fontVariantNumeric: 'tabular-nums' }}>
                {hz.toFixed(1)} actions/s
              </span>
            </div>
            <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 22, height: 60 }}>
              <div style={{ height: 54, width: Math.max(2, BARW * r.value * g), background: color, boxShadow: r.highlight ? `0 0 26px ${palette.regression}55` : 'none' }} />
              <div style={{ fontSize: 56, fontWeight: 640, color: palette.ink, opacity: clamp01((g - 0.55) / 0.45), fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
            </div>
          </div>
        )
      })}
      {/* the shared 0-100% scale under the bars */}
      <div style={{ position: 'absolute', left: X0, top: ROW0 + 3 * GAP - 26, width: BARW, height: 2, background: palette.hairline, opacity: grow(0) }} />
      {[0, 0.5, 1].map((v) => (
        <div key={v} style={{ position: 'absolute', left: X0 + BARW * v - (v === 0 ? 0 : v === 1 ? 60 : 30), width: 60, textAlign: v === 0 ? 'left' : v === 1 ? 'right' : 'center', top: ROW0 + 3 * GAP - 14, fontSize: 24, fontWeight: 460, color: palette.muted, opacity: grow(0) }}>
          {v === 0 ? '0' : `${v * 100}%`}
        </div>
      ))}
      <div style={{ position: 'absolute', left: X0, right: 1080 - SAFE.right, top: ROW0 + 3 * GAP + 40, fontSize: 25, lineHeight: 1.35, fontWeight: 440, fontStretch: '78%', color: palette.muted, opacity: foot, whiteSpace: 'nowrap' }}>
        <div>Success: 500 trials per suite; OpenVLA's row as reported in its own paper.</div>
        <div>Speed (one A100): OpenVLA 0.240 s per action, OFT 0.073 s per chunk of 8.</div>
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Fifty-six passes, or one.
  </div>
)

export default Reel
