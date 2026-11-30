/**
 * PerAct, composed in Remotion. Visual language: a luminous voxel lattice (styleframe A), with the
 * attention filigree (styleframe C) for the moment the whole scene is read.
 *   hook         the grid and a drawn cabinet; one lit voxel at the middle handle; it divides into
 *                three equal lights, one per identical handle
 *   problem      the camera pushes in; a local window closes around each handle and its contents
 *                lift out and line up: voxel for voxel the same
 *   core         the camera rises; every patch and the instruction's words are drawn up into a
 *                ring of latents and sent back to every patch; a score cloud condenses, strongest
 *                at the middle handle; the brightest voxel lights; a planner path takes the
 *                gripper there; the cloud re-forms in empty space and the drawer slides out to it
 *   evidence     the drawing leaves; Fig. 4 as two bars, one open-ended (a threshold, not a value)
 *   implication  the drawer closes; a wave runs through the lattice and converges on the middle
 *                handle: the opening frame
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
import { lerp3 } from './gl'
import { DETECT1, DETECT2, FIG4, GRIP_HOME, mixPose, orbit, type Pose, projector, type V3, W, WORDS } from './geometry'
import { STYLES } from './styleframes'
import { REST, WORD_ANCHORS, WorldStage, type WorldState } from './world'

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

// ----- camera ---------------------------------------------------------------------------------------------
/** The opening and closing frame. */
const OPEN: Pose = { pos: [16, 11.5, 36], target: [0.1, -0.75, 0.3], fov: 22 }
/** Pushed in on the three handles; room above for the lifted crops. */
const NEAR: Pose = { pos: [11, 7.6, 25.5], target: [0, -0.25, 0.5], fov: 21 }
/** Risen and pulled back: the grid low, the latents above it. */
const WIDE: Pose = { pos: [14, 15.5, 40.5], target: [0, 0, 0], fov: 24.5 }
/** Closer and lower for the detection and the pull. */
const WORK: Pose = { pos: [13.5, 8.2, 31], target: [0.15, -0.75, 0.8], fov: 22.5 }

/** The planner path from the gripper's waiting pose to the first detection (drawn, smooth). */
const PATH: V3[] = (() => {
  const ctrl: V3[] = [GRIP_HOME, [20, 60, 84], [31, 52, 84], [42, 45, 77], [DETECT1[0], DETECT1[1], DETECT1[2] + 7], DETECT1]
  const out: V3[] = []
  for (let i = 0; i < ctrl.length - 1; i++) for (let k = 0; k < 10; k++) out.push(lerp3(ctrl[i], ctrl[i + 1], k / 10))
  out.push(DETECT1)
  // light smoothing
  return out.map((p, i) => (i === 0 || i === out.length - 1 ? p : (lerp3(lerp3(out[i - 1], out[i + 1], 0.5), p, 0.5) as V3)))
})()
const along = (pts: V3[], u: number): V3 => {
  const f = clamp01(u) * (pts.length - 1)
  const i = Math.min(pts.length - 2, Math.floor(f))
  return lerp3(pts[i], pts[i + 1], f - i)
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
  const t = props.poster ? ev.detect.start + 0.55 : live
  const T = Math.round(timing.duration * 30) / 30
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const cue = (sc: string, i: number) => timing.cues.filter((c) => c.scene === sc)[i]
  const chartStart = ev.chart.start
  const impl = scene('implication').start
  const coreStart = scene('core').start
  const labels = props.labels

  // ---- camera ----
  let pose: Pose
  if (t < coreStart) pose = mixPose(OPEN, NEAR, ramp(t, ev.push.start, ev.push.end, easeInOut))
  else if (t < chartStart) {
    const toWide = ramp(t, ev.pull.start, ev.pull.end, easeInOut)
    const toWork = ramp(t, ev.score.start, ev.score.start + 1.8, easeInOut)
    pose = mixPose(mixPose(NEAR, WIDE, toWide), WORK, toWork)
  } else pose = mixPose(WORK, OPEN, ramp(t, impl + 0.1, ev.wave.start + 0.4, easeInOut))
  const drift = 0.05 * Math.sin((2 * Math.PI * t) / T) // periodic: the loop is seamless in motion too
  pose = orbit(pose, drift)

  // ---- state ----
  const s: WorldState = { ...REST, t, T, detects: [], grip: null, path: null, windows: [0, 0, 0] }
  const stageOn = t < impl ? 1 - ramp(t, chartStart - 0.42, chartStart - 0.04) : ramp(t, impl, impl + 0.35)

  // hook: one light divides into three
  const split = t < coreStart ? ramp(t, ev.split.start, ev.split.end, easeInOut) : 0
  const candOff = ramp(t, coreStart, coreStart + 0.6)
  s.candidates = split * (1 - candOff)
  const homeGrip = (k: number) => ({ p: GRIP_HOME, open: 1, k })
  if (t < coreStart) {
    s.detects = [{ at: DETECT1, k: 1 - split, cross: 1 - split }]
    s.detects[0].k *= 1 + 0.25 * bump(t, 0.6, 0.3, 0.6) * (t > 0.3 ? 1 : 0)
    s.grip = homeGrip(1 - ramp(t, ev.push.start, ev.push.start + 0.5))
  }

  // problem: windows and crops
  if (t >= ev.push.start && t < coreStart + 0.8) {
    const off = 1 - ramp(t, coreStart, coreStart + 0.6)
    s.windows = [0, 1, 2].map((h) => ramp(t, ev.push.start + 0.25 + 0.22 * (2 - h), ev.push.start + 0.55 + 0.22 * (2 - h)) * off) as [number, number, number]
    s.crops = t < coreStart ? ramp(t, ev.crops.start, ev.crops.end, easeInOut) : 1 - ramp(t, coreStart, coreStart + 0.6, easeInOut)
  }

  // core: the whole scene read at once
  if (t >= coreStart && t < chartStart) {
    s.lattice = 1 + 1.4 * ramp(t, ev.pull.start + 0.2, ev.pull.end) * (1 - ramp(t, ev.score.start, ev.score.start + 0.8))
    s.latents = ramp(t, ev.into.start, ev.into.start + 0.6) * (1 - ramp(t, ev.score.start + 0.1, ev.score.start + 0.8))
    s.spin = 0.25 + 1.1 * ramp(t, ev.into.start, ev.score.start + 0.8, (x) => x)
    s.attnIn = ramp(t, ev.into.start + 0.1, ev.into.end, easeOut) * (1 - ramp(t, ev.outof.start + 0.4, ev.outof.start + 1.2))
    s.words = ramp(t, cue('core', 1).start - 0.1, cue('core', 1).start + 0.35) * (1 - ramp(t, ev.score.start + 0.1, ev.score.start + 0.7))
    s.attnOut = ramp(t, ev.outof.start, ev.outof.end, easeOut) * (1 - ramp(t, ev.score.start + 0.3, ev.score.start + 1.0))
    s.scene = 1 - 0.3 * s.latents
    // the score
    const sc = ramp(t, ev.score.start + 0.1, ev.score.start + 1.5, easeOut)
    const again = ramp(t, ev.again.start, ev.again.start + 0.35, easeInOut)
    s.shape = [0, 1 - again, again]
    const dip = 1 - 0.55 * bump(t, ev.again.start + 0.15, 0.15, 0.25) * (t > ev.again.start - 0.2 ? 1 : 0)
    s.cloud = sc * (1 - 0.45 * ramp(t, ev.detect.start, ev.detect.start + 0.5) * (1 - again)) * dip
    s.scoreTint = sc * (1 - 0.4 * again)
    // detections
    const d1 = ramp(t, ev.detect.start, ev.detect.start + 0.25, easeOut)
    const d1flash = 1 + 0.6 * bump(t, ev.detect.start + 0.12, 0.12, 0.35) * (t > ev.detect.start ? 1 : 0)
    const pull = ramp(t, ev.pull2.start, ev.pull2.end, easeInOut)
    const d2 = ramp(t, ev.again.start + 0.3, ev.again.start + 0.6, easeOut)
    if (d1 > 0) s.detects.push({ at: lerp3(DETECT1, DETECT1, 0), k: d1 * d1flash * (1 - 0.6 * d2), cross: d1 * (1 - d2) })
    if (d2 > 0) s.detects.push({ at: DETECT2, k: d2 * (1 + 0.5 * bump(t, ev.again.start + 0.42, 0.12, 0.35)), cross: d2 })
    // gripper: waits, follows the planner path, closes, pulls
    const gIn = ramp(t, ev.score.start + 0.9, ev.score.start + 1.5)
    const go = ramp(t, ev.reach.start + 0.15, ev.reach.end - 0.1, easeInOut)
    const close = ramp(t, ev.reach.end - 0.1, ev.reach.end + 0.2)
    if (gIn > 0) {
      const p = pull > 0 ? lerp3(DETECT1, DETECT2, pull) : along(PATH, go)
      s.grip = { p, open: 1 - close, k: gIn }
    }
    const pathK = ramp(t, ev.reach.start, ev.reach.start + 0.3) * (1 - ramp(t, ev.again.start, ev.again.start + 0.6))
    if (pathK > 0) s.path = { pts: PATH, reveal: ramp(t, ev.reach.start, ev.reach.start + 0.55, easeOut), k: pathK }
    s.drawer = pull
  }

  // implication: the drawer closes, the gripper returns, a wave converges on the middle handle
  if (t >= impl) {
    const close = ramp(t, impl + 0.2, impl + 1.6, easeInOut)
    s.drawer = 1 - close
    const back = ramp(t, impl + 0.5, impl + 2.2, easeInOut)
    const gp = close < 1 ? lerp3(DETECT2, DETECT1, close) : DETECT1
    s.grip = { p: back > 0 ? lerp3(gp, GRIP_HOME, back) : gp, open: ramp(t, impl + 1.5, impl + 1.9), k: 1 }
    const d2off = 1 - ramp(t, impl + 0.1, impl + 1.0)
    if (d2off > 0) s.detects.push({ at: lerp3(DETECT2, DETECT1, close), k: 0.8 * d2off, cross: 0 })
    s.wave = t >= ev.wave.start && t < ev.wave.end + 0.3 ? ramp(t, ev.wave.start, ev.wave.end, (x) => x) : -1
    const lit = ramp(t, ev.wave.end - 0.15, ev.wave.end + 0.25, easeOut)
    if (lit > 0) s.detects.push({ at: DETECT1, k: lit * (1 + 0.5 * bump(t, ev.wave.end + 0.05, 0.1, 0.25)), cross: ramp(t, ev.wave.end, ev.loop.start + 0.6) })
    s.lattice = 1
    // seen whole: the frame flashes as the wave sets off, and the score condenses where it lands
    s.frame = 1 + 1.3 * bump(t, ev.wave.start + 0.1, 0.1, 0.45) * (t > ev.wave.start - 0.1 ? 1 : 0)
    const settle = t > ev.wave.start + 0.3 ? bump(t, ev.wave.end, 0.45, 0.3) : 0
    s.cloud = 0.8 * settle
    s.scoreTint = 0.5 * settle
    s.shape = [0, 1, 0]
  }

  const proj = projector(pose)
  const px = (v: V3) => proj(W(v[0], v[1], v[2]))
  const instrSpan = { start: 0, end: scene('hook').end - 0.1 }
  const instrEnd = { start: ev.loop.start, end: T + 1 }

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {stageOn > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stageOn) }}>
          <WorldStage state={s} pose={pose} />
        </div>
      )}
      {/* word tokens of the instruction, drawn up into the latents */}
      {s.words > 0.01 &&
        WORDS.map((w, i) => {
          const [x, y] = proj(WORD_ANCHORS[i])
          return (
            <div key={w} style={{ position: 'absolute', right: 1080 - (x - 16), top: y - 20, textAlign: 'right', fontFamily: FONT, fontSize: 30, fontWeight: 520, fontStretch: '85%', color: palette.ink, opacity: s.words * stageOn, textShadow: SHADOW }}>
              {w}
            </div>
          )
        })}
      {/* explanatory labels: at most one at the top and one in the scene */}
      <TopLabel t={t} span={instrSpan} text={labels.hook?.[0]} quote />
      <TopLabel t={t} span={instrEnd} text={labels.implication?.[0]} quote />
      <TopLabel t={t} span={{ start: ev.push.start + 0.3, end: scene('problem').end - 0.05 }} text={labels.problem?.[0]} />
      <TopLabel t={t} span={{ start: cue('core', 0).start + 0.1, end: cue('core', 1).start - 0.05 }} text={labels.core?.[0]} />
      <TopLabel t={t} span={{ start: cue('core', 1).start, end: ev.score.start - 0.05 }} text={labels.core?.[1]} />
      <TopLabel t={t} span={{ start: ev.score.start + 0.05, end: ev.detect.start + 1.2 }} text={labels.core?.[2]} />
      <SceneLabel t={t} span={{ start: ev.detect.start + 0.1, end: ev.again.start - 0.05 }} at={px(DETECT1)} text={labels.core?.[3]} />
      <SceneLabel t={t} span={{ start: ev.again.start + 0.45, end: chartStart - 0.45 }} at={px(DETECT2)} text={labels.core?.[4]} below />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

// ----- overlays --------------------------------------------------------------------------------------------
const SHADOW = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(s.start <= 0 ? 1 : clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))

const TopLabel: React.FC<{ t: number; span: Span; text?: string; quote?: boolean }> = ({ t, span, text, quote }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: span.start <= 0 ? undefined : `translateY(${(1 - o) * 8}px)`, textShadow: SHADOW }}>
      <div style={{ fontSize: quote ? 40 : 36, fontWeight: quote ? 500 : 540, fontStretch: quote ? '90%' : '80%', color: palette.ink, letterSpacing: '0.005em' }}>{text}</div>
    </div>
  )
}

const SceneLabel: React.FC<{ t: number; span: Span; at: [number, number]; text?: string; below?: boolean }> = ({ t, span, at, text, below }) => {
  const o = fade(t, span, 0.25, 0.2)
  if (!text || o <= 0) return null
  const left = Math.max(SAFE.left, Math.min(at[0] + 34, SAFE.right - 300))
  const top = below ? at[1] + 26 : at[1] - 58
  return (
    <div style={{ position: 'absolute', left, top, fontFamily: FONT, opacity: o, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 22, height: 1.5, background: palette.tokens, opacity: 0.85 }} />
      <div style={{ fontSize: 34, fontWeight: 580, fontStretch: '80%', color: palette.tokens }}>{text}</div>
    </div>
  )
}

/** §4.3 / Fig. 4: two bars; PerAct's is open-ended because the paper states a threshold. */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start - 0.1) / 0.35), clamp01((span.end - t) / 0.25))
  if (o <= 0) return null
  const [base, ours] = chart.rows
  if (Math.abs(base.value - FIG4.localAbout) > 1e-9 || Math.abs(ours.value - FIG4.perActAbove) > 1e-9) throw new Error('storyboard chart rows no longer match Fig. 4 in geometry.ts')
  const X0 = SAFE.left
  const X1 = SAFE.right - 30
  const x = (v: number) => X0 + (X1 - X0) * v
  const axes = ramp(t, span.start + 0.2, span.start + 0.8, easeOut)
  const gA = ramp(t, ev.base.start, ev.base.start + 0.8, easeOut)
  const gB = ramp(t, ev.ours.start, ev.ours.start + 0.9, easeOut)
  const open = ramp(t, ev.ours.start + 0.8, ev.ours.start + 1.3)
  const caveat = ramp(t, ev.base.start + 0.9, ev.base.start + 1.4)
  const [subA, subB] = chart.sub.split('; ')
  const desc: React.CSSProperties = { fontFamily: FONT, fontSize: 28, fontWeight: 460, fontStretch: '85%', fill: palette.muted }
  const rowLabel: React.CSSProperties = { fontFamily: FONT, fontSize: 32, fontWeight: 520, fontStretch: '80%' }
  const num: React.CSSProperties = { fontFamily: FONT, fontSize: 58, fontWeight: 640, fill: palette.ink }
  const YA = 640
  const YB = 870
  const AX = 1040
  const BAR = 54
  const chance = x(1 / 3)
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
        <text x={X0} y={STAGE.top + 34} style={{ fontFamily: FONT, fontSize: 38, fontWeight: 560, fontStretch: '80%', fill: palette.ink }}>
          {chart.head}
        </text>
        <text x={X0} y={STAGE.top + 82} style={desc}>
          {subA}
        </text>
        <text x={X0} y={STAGE.top + 120} style={desc} opacity={axes}>
          {subB ? subB[0].toUpperCase() + subB.slice(1) : ''}
        </text>
        {/* scale */}
        <line x1={X0} x2={X0 + (X1 - X0) * axes} y1={AX} y2={AX} stroke={palette.hairline} strokeWidth={2} />
        {[0, 1 / 3, 0.7, 1].map((v) => (
          <g key={v} opacity={axes}>
            <line x1={x(v)} x2={x(v)} y1={AX - 6} y2={AX + 8} stroke={palette.muted} strokeWidth={1.5} />
            <text x={x(v)} y={AX + 46} textAnchor={v === 0 ? 'start' : v === 1 ? 'end' : 'middle'} style={desc}>
              {v === 0 ? '0' : v < 0.5 ? 'Chance' : `${Math.round(v * 100)}%`}
            </text>
          </g>
        ))}
        {/* chance, one of three drawers: marked at each bar and on the scale, never across a label */}
        {[YA, YB].map((y, i) => (
          <line key={y} x1={chance} x2={chance} y1={y - 12} y2={y + BAR + 12} stroke={palette.ink} strokeWidth={1.5} strokeDasharray="4 5" opacity={0.55 * axes * (i === 0 ? 1 : clamp01(gB * 3))} />
        ))}
        {/* C2FARM-BC: seven local-view variants, all at chance */}
        <text x={X0} y={YA - 22} style={{ ...rowLabel, fill: palette.muted }} opacity={axes}>
          {base.label}
        </text>
        <rect x={X0} y={YA} width={Math.max(2, (chance - X0) * gA)} height={BAR} fill="#56627D" />
        <text x={x(base.value) + 22} y={YA + 40} style={{ ...desc, fontSize: 34, fontWeight: 560, fill: palette.ink }} opacity={clamp01((gA - 0.6) / 0.4)}>
          {base.display}
        </text>
        {/* PerAct: solid to 70%, open beyond it */}
        <g opacity={clamp01(gB * 3)}>
          <text x={X0} y={YB - 22} style={{ ...rowLabel, fill: palette.ink }}>
            {ours.label}
          </text>
          <rect x={X0} y={YB} width={(x(ours.value) - X0) * gB} height={BAR} fill={palette.tokens} filter="url(#pglow)" opacity={0.95} />
          {Array.from({ length: 9 }, (_, i) => (
            <rect key={i} x={x(ours.value) + 8 + i * 15} y={YB + BAR / 2 - 4} width={8} height={8} fill={palette.tokens} opacity={open * (1 - i / 9) * 0.9} />
          ))}
          <text x={X0} y={YB + BAR + 74} style={num} opacity={clamp01((gB - 0.6) / 0.4)}>
            {ours.display}
          </text>
        </g>
        <text x={X0} y={AX + 116} style={{ ...desc, fontSize: 27 }} opacity={caveat}>
          One task. The paper gives thresholds, not exact values.
        </text>
      </svg>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 66, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    The next best voxel.
  </div>
)

export default Reel
