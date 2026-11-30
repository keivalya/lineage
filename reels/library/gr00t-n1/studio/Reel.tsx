/**
 * GR00T N1, composed in Remotion. Visual language: a floor of film (styleframe A), with the encoder
 * drawn as a string-art hourglass between two frames.
 *   hook         frame 0 is the last frame: two frames of a hand carrying an apple, a gold code in
 *                the gap; the camera rises over lanes of human video; every code goes out
 *   problem      tilt up to the far edge: the humanoid's own strip, three frames with recorded
 *                actions that rise into it; the human lanes stay empty
 *   core         tilt down to the pair; the strip parts; threads from both pictures close onto one
 *                point that unfolds into the code; a dashed redraw lands on the later frame; a robot
 *                arm strip slides in and gets the same code; pull back: a gold wave fills every gap,
 *                a gold ring joins the two blue rings and the video's actions rise into the humanoid
 *   evidence     the drawing leaves; Table 3, two groups on one scale, with the caveat
 *   implication  the drawing returns at the far end; the camera descends to the opening frame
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
import { HUMANOID_Z, mixPose, type Pose, sway, TABLE3 } from './geometry'
import { STYLES } from './styleframes'
import { anchors, REST, WorldStage, type WorldState } from './world'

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
/** The opening and closing frame: over the hero pair. */
export const CLOSE: Pose = { pos: [0, 7, 2.2], target: [0, 0, 0.3], fov: 32 }
/** Risen over the lanes of human video. */
export const MID: Pose = { pos: [0.35, 10.2, 6.6], target: [0, 0, -3.2], fov: 40 }
/** The far end: the archive's edge, the humanoid's strip, the rings, the humanoid. */
export const WIDE: Pose = { pos: [0, 9, 4], target: [0, 0.5, -9], fov: 42 }
/** The pair, parted, with room for the hourglass. */
export const PAIR: Pose = { pos: [0, 9.4, 3.1], target: [0, 0, 0.42], fov: 32 }
/** The pair and the robot arm strip beside it. */
export const PAIR2: Pose = { pos: [0.75, 11.4, 3.7], target: [0.75, 0, 0.47], fov: 32 }

const ln = (x: number) => x

// ----- the reel ----------------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  const live = useTime()
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.rise.start + 0.6 : live
  const T = Math.round(timing.duration * 30) / 30
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const probStart = scene('problem').start
  const coreStart = scene('core').start
  const chartStart = ev.chart.start
  const impl = scene('implication').start
  const labels = props.labels

  // ---- camera ----
  let pose: Pose
  if (t < probStart) pose = mixPose(CLOSE, MID, ramp(t, ev.pull.start, ev.pull.end, easeInOut))
  else if (t < ev.dive.start) pose = mixPose(MID, WIDE, ramp(t, ev.tilt.start, ev.tilt.end, easeInOut))
  else if (t < chartStart) {
    pose = mixPose(WIDE, PAIR, ramp(t, ev.dive.start, ev.dive.end, easeInOut))
    pose = mixPose(pose, PAIR2, ramp(t, ev.truck.start, ev.truck.end, easeInOut))
    pose = mixPose(pose, WIDE, ramp(t, ev.pullout.start, ev.pullout.end, easeInOut))
  } else if (t < impl) pose = WIDE
  else pose = mixPose(WIDE, CLOSE, ramp(t, ev.descend.start, ev.descend.end, easeInOut))
  if (t >= ev.tilt.start && t < probStart) pose = mixPose(pose, WIDE, ramp(t, ev.tilt.start, ev.tilt.end, easeInOut))
  pose = sway(pose, 0.028 * Math.sin((2 * Math.PI * t) / T)) // periodic: the loop is seamless in motion too

  // ---- state ----
  const s: WorldState = { ...REST, t, T, humanoid: 0 }
  const stageOn = t < impl ? 1 - ramp(t, ev.fadeout.start, ev.fadeout.end) : ramp(t, impl, ev.back.end)
  s.alpha = clamp01(stageOn)

  if (t < probStart) {
    // hook: the opening close-up, gold in every gap; the camera rises; every code goes out
    const out = ramp(t, ev.goldout.start, ev.goldout.end)
    s.gold = 1 - out
    s.heroGold = 1 - out
    s.focus = 1 - ramp(t, ev.pull.start, ev.pull.start + 1.4)
  } else if (t < coreStart) {
    // problem: the humanoid's own short strip; its recorded actions rise into it
    // the figure fades in only once the tilt has brought it clear of the header
    s.humanoid = ramp(t, ev.strip.end - 0.15, ev.tilt.end - 0.1)
    s.humanoidStrip = ramp(t, ev.strip.start, ev.strip.end)
    s.ringHumanoid = ramp(t, ev.risehum.start - 0.2, ev.risehum.start + 0.4)
    s.riseHumanoid = ramp(t, ev.risehum.start, ev.risehum.start + 0.7)
  } else if (t < chartStart) {
    // core
    s.humanoid = 1
    s.humanoidStrip = 1
    s.ringHumanoid = 1
    s.riseHumanoid = 1
    const back = ramp(t, ev.pullout.start, ev.pullout.start + 0.9)
    s.dim = ramp(t, ev.part.start, ev.part.end) * (1 - back)
    s.open = ramp(t, ev.part.start, ev.part.end) * (1 - ramp(t, ev.pullout.start, ev.pullout.start + 0.8))
    // the hero pair: threads close onto one point; it unfolds into the code; the decoder redraws
    s.threads = ramp(t, ev.threads.start, ev.threads.end, ln) * (1 - ramp(t, ev.ghost.start - 0.1, ev.ghost.start + 0.45))
    s.point = ramp(t, ev.point.start, ev.point.end) * (1 - back)
    s.bloom = ramp(t, ev.bloom.start, ev.bloom.end, easeOut)
    if (t >= ev.ghost.start && t <= ev.ghost.end + 0.25) s.ghost = ramp(t, ev.ghost.start, ev.ghost.end, ln)
    // the robot arm: the same move, the same code
    s.grip = ramp(t, ev.grip.start, ev.grip.end, easeOut)
    s.gripThreads = ramp(t, ev.gthreads.start, ev.gthreads.end, ln) * (1 - back)
    s.gripPoint = ramp(t, ev.gbloom.start - 0.3, ev.gbloom.start) * (1 - back)
    s.gripBloom = ramp(t, ev.gbloom.start, ev.gbloom.end, easeOut)
    s.same = ramp(t, ev.same.start, ev.same.end, ln) * (1 - ramp(t, ev.pullout.start + 0.2, ev.pullout.start + 0.7))
    // video becomes one more body: a wave of codes, the arm strip unrolls, a gold ring, actions rise
    if (t >= ev.wave.start) s.wave = ramp(t, ev.wave.start, ev.wave.end, ln)
    s.gold = ramp(t, ev.wave.end - 0.1, ev.wave.end + 0.3)
    s.empty = 1
    s.gripLen = ramp(t, ev.unroll.start, ev.unroll.end)
    s.ringVideo = ramp(t, ev.rings.start, ev.rings.end, ln)
    s.ringArm = ramp(t, ev.rings.start + 0.15, ev.rings.end + 0.15, ln)
    s.riseVideo = ramp(t, ev.rise.start, ev.rise.start + 0.7)
    s.riseArm = ramp(t, ev.rise.start + 0.1, ev.rise.start + 0.8)
    s.glow = ramp(t, ev.rise.start + 0.2, ev.rise.start + 0.9)
  } else {
    // implication: the far end returns; the camera descends; the opening frame
    const d = ramp(t, ev.descend.start, ev.descend.end)
    const gone = ramp(t, ev.descend.start + 0.5, ev.descend.start + 1.4)
    s.gold = 1
    s.heroGold = 1
    s.grip = 1 - ramp(t, ev.descend.start + 0.2, ev.descend.start + 1.3)
    s.gripLen = 1
    s.gripBloom = 1
    s.humanoid = 1 - gone
    s.humanoidStrip = 1 - gone
    s.ringVideo = 1 - gone
    s.ringHumanoid = 1 - gone
    s.ringArm = 1 - gone
    s.riseVideo = 1 - gone
    s.riseHumanoid = 1 - gone
    s.riseArm = 1 - gone
    s.glow = 1 - gone
    s.focus = ramp(t, ev.loop.start - 0.6, ev.loop.end)
    void d
  }

  const A = anchors(pose)
  const stripTop = A.px([0, 0, HUMANOID_Z - 0.5])
  const archive = A.px([-3.6, 0, -7.25])

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {stageOn > 0.002 && (
        <div style={{ position: 'absolute', inset: 0 }}>
          <WorldStage state={s} pose={pose} />
        </div>
      )}
      {/* explanatory labels: at most one at the top and one in the scene */}
      <SceneLabel t={t} span={ev.labvideo} at={[SAFE.left, Math.min(1200, archive[1])]} text={labels.problem?.[0]} />
      <SceneLabel t={t} span={ev.labhum} at={[stripTop[0] + 92, stripTop[1] - 38]} text={labels.problem?.[1]} color={palette.field} />
      <TopLabel t={t} span={{ start: ev.threads.start + 0.15, end: ev.ghost.start - 0.05 }} text={labels.core?.[0]} />
      <TopLabel t={t} span={{ start: ev.ghost.start + 0.2, end: ev.truck.start + 0.35 }} text={labels.core?.[1]} />
      <TopLabel t={t} span={{ start: ev.gbloom.start, end: ev.pullout.start + 0.5 }} text={labels.core?.[2]} />
      <SceneLabel t={t} span={{ start: ev.rings.end - 0.1, end: ev.fadeout.start }} at={[SAFE.left, A.ringVideo[1] - 72]} text={labels.core?.[3]} color={GOLD} />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

// ----- overlays --------------------------------------------------------------------------------------------
const GOLD = '#F0E442'
const SHADOW = `0 0 22px ${palette.ground}, 0 0 12px ${palette.ground}, 0 0 6px ${palette.ground}, 0 0 2px ${palette.ground}`
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))

const TopLabel: React.FC<{ t: number; span: Span; text?: string; color?: string }> = ({ t, span, text, color = palette.ink }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: SHADOW }}>
      <div style={{ fontSize: 36, fontWeight: 540, fontStretch: '80%', color, letterSpacing: '0.005em' }}>{text}</div>
    </div>
  )
}

const SceneLabel: React.FC<{ t: number; span: Span; at: [number, number]; text?: string; color?: string; anchor?: 'left' | 'right' }> = ({ t, span, at, text, color = palette.ink, anchor = 'left' }) => {
  const o = fade(t, span, 0.25, 0.2)
  if (!text || o <= 0) return null
  const top = Math.max(STAGE.top + 50, Math.min(1240, at[1] - 22))
  const style: React.CSSProperties = { position: 'absolute', top, fontFamily: FONT, opacity: o, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 12, whiteSpace: 'nowrap' }
  if (anchor === 'left') style.left = Math.max(SAFE.left, Math.min(at[0], SAFE.right - 470))
  else style.right = Math.max(1080 - SAFE.right, Math.min(1080 - at[0], 1080 - SAFE.left - 470))
  return (
    <div style={style}>
      {anchor === 'left' && <div style={{ width: 22, height: 1.5, background: color, opacity: 0.7 }} />}
      <div style={{ fontSize: 32, fontWeight: 540, fontStretch: '80%', color }}>{text}</div>
      {anchor === 'right' && <div style={{ width: 22, height: 1.5, background: color, opacity: 0.7 }} />}
    </div>
  )
}

/** Table 3: real GR-1, 13 tasks; two groups (a tenth of the demos, all demos) on one 0-100% scale. */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start) / 0.25), clamp01((span.end - t) / 0.25))
  if (o <= 0) return null
  const expect = [TABLE3.gr00t10, TABLE3.dp10, TABLE3.gr00tFull, TABLE3.dpFull]
  chart.rows.forEach((r, i) => {
    if (Math.abs(r.value - expect[i]) > 1e-9) throw new Error('storyboard chart rows no longer match Table 3 in geometry.ts')
  })
  const X0 = SAFE.left
  const X1 = SAFE.right
  const grow = [ramp(t, ev.bar1.start, ev.bar1.end, easeOut), ramp(t, ev.bar2.start, ev.bar2.end, easeOut), ramp(t, ev.grp2.start, ev.grp2.end, easeOut), ramp(t, ev.grp2.start + 0.12, ev.grp2.end + 0.12, easeOut)]
  const axes = ramp(t, span.start + 0.05, span.start + 0.55, easeOut)
  const g1 = ramp(t, ev.grp1.start, ev.grp1.end)
  const g2 = ramp(t, ev.grp2.start - 0.25, ev.grp2.start + 0.25)
  const note = ramp(t, ev.note.start, ev.note.end)
  const ROWS = [652, 768, 952, 1068]
  const BAR = 40
  const desc: React.CSSProperties = { fontFamily: FONT, fontSize: 28, fontWeight: 460, fontStretch: '85%', fill: palette.muted }
  const group: React.CSSProperties = { fontFamily: FONT, fontSize: 30, fontWeight: 560, fontStretch: '85%', fill: palette.ink }
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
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
        <text x={X0} y={STAGE.top + 70} style={{ fontFamily: FONT, fontSize: 40, fontWeight: 560, fontStretch: '85%', fill: palette.ink }}>
          {chart.head}
        </text>
        <text x={X0} y={STAGE.top + 116} style={desc}>
          {chart.sub}
        </text>
        <text x={X0} y={580} style={group} opacity={g1}>
          Post-trained on a tenth of the demos
        </text>
        <text x={X0} y={880} style={group} opacity={g2}>
          On all the demos
        </text>
        {chart.rows.map((r, i) => {
          const y = ROWS[i]
          const g = grow[i]
          const full = i >= 2
          // the all-demos group is drawn in quieter, opaque tones (it is context, not the narrated result)
          const color = r.highlight ? (full ? '#A86A3E' : palette.flow) : full ? '#3E475C' : '#56627D'
          const shown = clamp01((g - 0.5) / 0.5)
          const k = 1
          const vis = full ? g2 : g1
          return (
            <g key={i} opacity={axes * vis}>
              <text x={X0} y={y - 16} style={{ fontFamily: FONT, fontSize: 30, fontWeight: r.highlight ? 560 : 500, fontStretch: '80%', fill: r.highlight ? palette.ink : palette.muted }} opacity={full ? 0.85 : 1}>
                {r.label}
              </text>
              <text x={X1} y={y - 16} textAnchor="end" style={{ fontFamily: FONT, fontSize: 34, fontWeight: 620, fill: palette.ink, fontVariantNumeric: 'tabular-nums' }} opacity={shown * (full ? 0.85 : 1)}>
                {r.display}
              </text>
              {/* the 0-100% track, with quarter ticks */}
              <line x1={X0} x2={X1} y1={y + BAR / 2} y2={y + BAR / 2} stroke={palette.hairline} strokeWidth={2} />
              {[0, 1, 2, 3, 4].map((q) => (
                <line key={q} x1={X0 + ((X1 - X0) * q) / 4} x2={X0 + ((X1 - X0) * q) / 4} y1={y + BAR / 2 - (q % 2 === 0 ? 9 : 5)} y2={y + BAR / 2 + (q % 2 === 0 ? 9 : 5)} stroke={palette.muted} strokeWidth={1.2} opacity={0.6} />
              ))}
              <rect x={X0} y={y} width={(X1 - X0) * r.value * g} height={BAR} fill={color} opacity={k} filter={r.highlight && !full ? 'url(#gglow)' : undefined} />
            </g>
          )
        })}
        {[0, 0.5, 1].map((q) => (
          <text key={q} x={X0 + (X1 - X0) * q} y={ROWS[3] + BAR + 34} textAnchor={q === 0 ? 'start' : q === 1 ? 'end' : 'middle'} style={{ ...desc, fontSize: 25 }} opacity={axes * g2 * 0.85}>
            {q === 0 ? '0' : q === 0.5 ? '50%' : '100%'}
          </text>
        ))}
        <text x={X0} y={1196} style={{ ...desc, fontSize: 27 }} opacity={note}>
          Different models, not an ablation: the gap is
        </text>
        <text x={X0} y={1232} style={{ ...desc, fontSize: 27 }} opacity={note}>
          pretraining and architecture together.
        </text>
      </svg>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 66, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    The action was between the frames.
  </div>
)

export default Reel
