/**
 * SuSIE, composed in Remotion. Visual language: a corridor of time (styleframe A). Pictures stand
 * in depth, one subgoal interval apart; the present is drawn in solid lines, imagined pictures in
 * dots that condense from noise, and an ember thread runs from the real gripper to its imagined twin.
 *   hook         the present and, one step up the corridor, a dotted picture of a moment that has
 *                not happened yet: the gripper already down around the pepper
 *   problem      the dotted picture dissolves; far up the corridor, a solid picture of the finished
 *                task; the gripper heads for it, closes off-centre and the pepper slips away
 *   core         a field of tiny frames (the editor's pretraining) lights far behind; strips of robot
 *                and human video stream to the slot ahead; the present is handed to the editor, the
 *                words feed in, noise condenses into the next picture; the thread tightens and the
 *                gripper reaches it; the picture slides into the present; again, faster, twice
 *   evidence     the drawing leaves; Table 3, real robot, Scene B with Scenes A and C beneath
 *   implication  a new attempt: the first picture is imagined again; the opening frame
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
import { mixPose, type Pose, projector, type V3 } from './gl'
import { FINISHED, HOLD, heldPepper, lerpScene, onPane, type Pane, PEPPER0, type Scene, START, SUBGOALS, TABLE3 } from './geometry'
import { STYLES } from './styleframes'
import { EMPTY, type Ghost, gripAt, lerpPane, paneAt, type Strip, WorldStage, type WorldState } from './world'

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
/** The opening and closing frame: nearly frontal, the corridor rising up and to the right. */
const OPEN: Pose = { pos: [0, 0, 31], target: [0.1, -0.35, 0], fov: 30 }
/** Pulled back to hold the finished-task picture far up the corridor. */
const BACK: Pose = { pos: [0.6, 0.6, 35], target: [0.6, 0.2, 0], fov: 30 }
/** Risen a little, so the pretraining field opens up behind the corridor. */
const FIELD: Pose = { pos: [-0.6, 0.9, 33.5], target: [0.4, 0.1, -3], fov: 31 }
/** The finished-task picture: far up the corridor (drawn about two subgoal intervals on). */
const FAR_PANE: Pane = { ...paneAt(0), c: [2.9, 6.5, -22] }

const bump = (t: number, at: number, rise: number, fall: number) => (t < at ? clamp01(1 - (at - t) / rise) ** 2 : Math.exp(-(t - at) / fall))
const win = (t: number, s: Span, fin = 0.25, fout = 0.25) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))

/** Robot and human video strips (drawn): where each starts in the field, and its timing within the event. */
const STRIPS = Array.from({ length: 10 }, (_, i) => ({
  from: [-8 + (i % 5) * 3.9 + (i > 4 ? 1.8 : 0), 3.8 + (i % 3) * 2.2 + (i > 4 ? 1.1 : 0), -24 - (i % 4) * 1.5] as V3,
  lag: (i * 0.37) % 1,
  hand: i % 2 === 1,
}))

/** A fumble: the gripper comes down a little off-centre, closes on the pepper's edge, the pepper slips. */
/** Where the quoted instruction sits on screen, at the depth of the next picture: the words' filaments start there. */
const WORDS_AT: V3 = [-1.7, 6.0, -12]
const FUMBLE_G: V3 = [0.034, 0.02, 0.034]
const SLIPPED: V3 = [0.072, 0, 0.054]

type Cycle = { from: Scene; to: Scene; edit: Span; reach: Span; arrive: Span; held: 'none' | 'grab' | 'carry-release' }

const Reel: React.FC<Props> = (props) => {
  const live = useTime()
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.reach1.start + 1.2 : live
  const T = Math.round(timing.duration * 30) / 30
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const cue = (sc: string, i: number) => timing.cues.filter((c) => c.scene === sc)[i]
  const probStart = scene('problem').start
  const coreStart = scene('core').start
  const chartStart = ev.chart.start
  const impl = scene('implication').start
  const labels = props.labels

  const P0 = paneAt(0)
  const P1 = paneAt(1)
  const PF = FAR_PANE

  // ---- camera ----
  let pose: Pose = OPEN
  if (t >= probStart && t < coreStart) pose = mixPose(OPEN, BACK, ramp(t, ev.far.start, ev.far.end + 0.3, easeInOut))
  else if (t >= coreStart && t < chartStart) {
    const toField = ramp(t, ev.editor.start, ev.editor.end, easeInOut)
    const toOpen = ramp(t, ev.videos.end - 0.4, ev.edit1.start + 0.9, easeInOut)
    pose = mixPose(mixPose(BACK, FIELD, toField), OPEN, toOpen)
  }
  const w = (2 * Math.PI * t) / T // periodic drift: the loop is seamless in motion too
  pose = { ...pose, pos: [pose.pos[0] + 0.35 * Math.sin(w), pose.pos[1] + 0.2 * Math.sin(2 * w), pose.pos[2]] }

  // ---- state ----
  const s: WorldState = { ...EMPTY, t, T, ghosts: [], solids: [], strips: [] }
  const phase = (12 * t) / T
  const stageOn = t < impl ? 1 - ramp(t, chartStart - 0.42, chartStart - 0.04) : ramp(t, ev.back.start, ev.back.end)
  const opening = (k = 1): void => {
    s.present = { scene: START, pane: P0, k }
    s.ghosts.push({ scene: SUBGOALS[0], key: 'g0', pane: P1, denoise: 1, k })
    s.thread = { a: gripAt(START, P0), b: gripAt(SUBGOALS[0], P1), k, phase, reveal: 1, taut: 0.4 }
  }

  if (t < probStart) {
    // hook: the opening frame; the dotted picture lights on 'hasn't happened yet'
    opening()
    s.ghosts[0].shimmer = win(t, ev.ghost, 0.2, 0.5)
    s.ghosts[0].k = 1 + 0.35 * win(t, ev.ghost, 0.2, 0.6)
  } else if (t < coreStart) {
    // problem: the near picture dissolves; the finished-task photo far ahead; the fumble
    const dissolve = ramp(t, ev.far.start, ev.far.start + 0.7)
    const gk = 1 - ramp(t, ev.far.start + 0.45, ev.far.start + 0.9)
    if (gk > 0) s.ghosts.push({ scene: SUBGOALS[0], key: 'g0', pane: P1, denoise: 1 - dissolve, k: gk })
    const fk = ramp(t, ev.far.start + 0.35, ev.far.end + 0.2)
    s.solids.push({ scene: FINISHED, pane: PF, k: 0.85 * fk, border: 1.2 })
    const go = ramp(t, ev.reach.start, ev.reach.end, easeInOut)
    const g: V3 = [START.g[0] + (FUMBLE_G[0] - START.g[0]) * go, START.g[1] + (FUMBLE_G[1] - START.g[1]) * go + 0.05 * Math.sin(Math.PI * go), START.g[2] + (FUMBLE_G[2] - START.g[2]) * go]
    const close = ramp(t, ev.fumble.start, ev.fumble.start + 0.25)
    const slip = ramp(t, ev.fumble.start + 0.08, ev.fumble.start + 0.45, easeOut)
    const rock = t > ev.fumble.start ? 0.42 * Math.exp(-(t - ev.fumble.start) / 0.35) * Math.sin((t - ev.fumble.start) * 16) : 0
    const pepper: V3 = [PEPPER0[0] + (SLIPPED[0] - PEPPER0[0]) * slip, 0, PEPPER0[2] + (SLIPPED[2] - PEPPER0[2]) * slip]
    const now: Scene = { g, open: 1 - 0.85 * close, pepper, tilt: -0.25 * slip + rock }
    s.present = { scene: now, pane: P0, k: 1 }
    const flick = t > ev.fumble.start ? 0.35 + 0.65 * (1 - ramp(t, ev.fumble.start, ev.fumble.end)) * Math.abs(Math.sin(t * 31)) : 1
    s.thread = { a: gripAt(now, P0), b: gripAt(FINISHED, PF), k: ramp(t, ev.far.start + 0.5, ev.far.end + 0.3) * flick, phase, reveal: ramp(t, ev.far.start + 0.5, ev.far.end + 0.4, easeOut), taut: 0 }
  } else if (t < chartStart) {
    // core
    const fk = 1 - ramp(t, ev.editor.start, ev.editor.start + 0.6)
    if (fk > 0) s.solids.push({ scene: FINISHED, pane: PF, k: 0.85 * fk, border: 1.2 })
    s.field = ramp(t, ev.editor.start + 0.25, ev.editor.end) * (1 - ramp(t, ev.edit1.start + 0.1, ev.edit1.start + 0.9))
    // a fresh attempt: the fumbled scene gives way to the start of the task while the camera moves
    const reset = ramp(t, ev.editor.start + 0.2, ev.editor.start + 1.0)
    // video strips
    for (let i = 0; i < STRIPS.length; i++) {
      const st = STRIPS[i]
      const span = ev.videos.end - ev.videos.start
      const u = (t - ev.videos.start - st.lag * span * 0.45) / (span * 0.75)
      const strip: Strip = { u, from: st.from, to: onPane(P1, [0, 0]), hand: st.hand, seed: i }
      if (u > 0 && u < 1) s.strips.push(strip)
    }
    const cycles: Cycle[] = [
      { from: START, to: SUBGOALS[0], edit: ev.edit1, reach: ev.reach1, arrive: ev.arrive1, held: 'none' },
      { from: SUBGOALS[0], to: SUBGOALS[1], edit: ev.edit2, reach: ev.reach2, arrive: ev.arrive2, held: 'grab' },
      { from: SUBGOALS[1], to: SUBGOALS[2], edit: ev.edit3, reach: ev.reach3, arrive: ev.arrive3, held: 'carry-release' },
    ]
    // the present before the first cycle
    let present: Scene = START
    const fumbled: Scene = { g: FUMBLE_G, open: 0.15, pepper: SLIPPED, tilt: -0.25 }
    s.present = { scene: reset < 0.5 ? fumbled : START, pane: P0, k: Math.abs(1 - 2 * reset) * 0.7 + 0.3 }
    for (let ci = 0; ci < cycles.length; ci++) {
      const c = cycles[ci]
      if (t < c.edit.start) break
      const key = `g${ci}`
      const fast = ci > 0
      // the present is handed to the editor: a faint copy slides one step up the corridor
      const lift = ramp(t, c.edit.start, c.edit.start + (fast ? 0.18 : 0.55), easeInOut)
      const den = ramp(t, c.edit.start + (fast ? 0.08 : 0.35), c.edit.end, fast ? easeOut : (x) => x)
      const condK = (1 - ramp(t, c.edit.end - (fast ? 0.1 : 0.4), c.edit.end + 0.1)) * (t < c.arrive.start ? 1 : 0)
      if (condK > 0.01) s.conditioning = { scene: c.from, pane: lerpPane(P0, P1, lift), k: 0.55 * condK * (fast ? 0.7 : 1) }
      if (!fast) s.words = { anchor: WORDS_AT, to: P1, u: ramp(t, c.edit.start + 0.1, c.edit.start + 0.9), k: 1 - ramp(t, c.edit.start + 1.0, c.edit.start + 1.4) }
      // reaching: the present moves toward the imagined picture
      const go = ramp(t, c.reach.start, c.reach.end, easeInOut)
      if (c.held === 'none') present = lerpScene(c.from, c.to, go)
      else if (c.held === 'grab') {
        const close = clamp01(go / 0.3)
        const move = clamp01((go - 0.3) / 0.7)
        const g = lerpScene(c.from, c.to, move).g
        present = { g, open: 1 - (1 - HOLD) * close, pepper: move > 0 ? heldPepper(g) : c.from.pepper, tilt: 0 }
      } else {
        const move = clamp01(go / 0.8)
        const rel = clamp01((go - 0.8) / 0.2)
        const g = lerpScene(c.from, c.to, move).g
        present = { g, open: HOLD + (1 - HOLD) * rel, pepper: rel < 1 ? heldPepper(g) : c.to.pepper, tilt: 0 }
        if (rel > 0) present.pepper = [g[0], heldPepper(g)[1] + (c.to.pepper[1] - heldPepper(g)[1]) * rel, g[2]]
      }
      // arrival: the imagined picture slides forward into the present and turns solid
      const slide = ramp(t, c.arrive.start, c.arrive.end, easeInOut)
      const gone = t >= c.arrive.end
      if (!gone) {
        const ghost: Ghost = { scene: c.to, key, pane: lerpPane(P1, P0, slide), denoise: den, k: 1 - 0.55 * slide, front: slide > 0 }
        s.ghosts.push(ghost)
        const tk = ramp(t, c.edit.end - (fast ? 0.1 : 0.3), c.edit.end + 0.05) * (1 - slide)
        s.thread = { a: gripAt(present, P0), b: gripAt(c.to, lerpPane(P1, P0, slide)), k: tk, phase, reveal: ramp(t, c.edit.end - 0.3, c.edit.end + (fast ? 0.1 : 0.4), easeOut), taut: ramp(t, c.reach.start - 0.2, c.reach.start + 0.3) }
      }
      s.present = { scene: present, pane: P0, k: 1 + 0.6 * bump(t, c.arrive.end, 0.08, 0.3) * (t > c.arrive.start ? 1 : 0) }
    }
  } else if (t >= impl) {
    // implication: a new attempt; the first picture is imagined again and the frame lands on frame 0
    s.present = { scene: START, pane: P0, k: 1 }
    const lift = ramp(t, ev.edit0.start, ev.edit0.start + 0.5, easeInOut)
    const den = ramp(t, ev.edit0.start + 0.3, ev.edit0.end - 0.15, (x) => x)
    const condK = 1 - ramp(t, ev.edit0.end - 0.5, ev.edit0.end)
    if (condK > 0.01 && t >= ev.edit0.start) s.conditioning = { scene: START, pane: lerpPane(P0, P1, lift), k: 0.55 * condK }
    if (t >= ev.edit0.start) s.ghosts.push({ scene: SUBGOALS[0], key: 'g0', pane: P1, denoise: den, k: 1 })
    s.thread = { a: gripAt(START, P0), b: gripAt(SUBGOALS[0], P1), k: ramp(t, ev.edit0.end - 0.45, ev.edit0.end), phase, reveal: ramp(t, ev.edit0.end - 0.45, ev.edit0.end, easeOut), taut: 0.4 }
  }

  const proj = projector(pose)
  const px = (v: V3) => proj(v)
  const quoteSpan = { start: 0, end: coreStart - 0.1 }
  const quoteEnd = { start: ev.back.start + 0.2, end: T + 1 }

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {stageOn > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stageOn) }}>
          <WorldStage state={s} pose={pose} />
        </div>
      )}
      {/* explanatory labels: at most one at the top and one in the scene */}
      <TopLabel t={t} span={quoteSpan} text={labels.hook?.[0]} quote />
      <TopLabel t={t} span={quoteEnd} text={labels.implication?.[0]} quote />
      <SceneLabel t={t} span={{ start: ev.far.end - 0.1, end: coreStart + 0.3 }} at={px(onPane(PF, [-1.0, -1.08]))} text={labels.problem?.[0]} color={palette.muted} below anchorRight />
      <TopLabel t={t} span={{ start: ev.editor.start + 0.35, end: ev.edit1.start + 0.1 }} text={labels.core?.[0]} />
      <TopLabel t={t} span={{ start: ev.edit1.start + 0.15, end: ev.edit1.start + 1.15 }} text={labels.hook?.[0]} quote />
      <TopLabel t={t} span={{ start: ev.edit1.start + 1.3, end: ev.reach1.start + 0.9 }} text={labels.core?.[1]} color={palette.noise} swatch="dots" />
      <SceneLabel t={t} span={{ start: ev.reach1.start + 0.4, end: ev.arrive1.end }} at={px(onPane(P0, [-1.0, -1.1]))} text={labels.core?.[2]} color={palette.ember} below />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

// ----- overlays --------------------------------------------------------------------------------------------
const SHADOW = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(s.start <= 0 ? 1 : clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))

const TopLabel: React.FC<{ t: number; span: Span; text?: string; quote?: boolean; color?: string; swatch?: 'dots' }> = ({ t, span, text, quote, color = palette.ink, swatch }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: span.start <= 0 ? undefined : `translateY(${(1 - o) * 8}px)`, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 14 }}>
      {swatch && <span style={{ width: 40, height: 0, borderTop: `5px dotted ${color}`, display: 'inline-block' }} />}
      <div style={{ fontSize: quote ? 40 : 36, fontWeight: quote ? 500 : 540, fontStretch: quote ? '90%' : '80%', color, letterSpacing: '0.005em' }}>{text}</div>
    </div>
  )
}

const SceneLabel: React.FC<{ t: number; span: Span; at: [number, number]; text?: string; color: string; below?: boolean; anchorRight?: boolean; offset?: number }> = ({ t, span, at, text, color, below, anchorRight, offset = 0 }) => {
  const o = fade(t, span, 0.25, 0.2)
  if (!text || o <= 0) return null
  const width = 480
  const left = anchorRight ? Math.max(SAFE.left, Math.min(at[0], SAFE.right - width)) : Math.max(SAFE.left, Math.min(at[0], SAFE.right - width))
  const top = Math.min(1262, below ? at[1] + 14 + offset : at[1] - 52)
  return (
    <div style={{ position: 'absolute', left, top, width, fontFamily: FONT, opacity: o, textShadow: SHADOW, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 22, height: 1.5, background: color, opacity: 0.85, flex: 'none' }} />
      <div style={{ fontSize: 32, fontWeight: 560, fontStretch: '80%', color, whiteSpace: 'nowrap' }}>{text}</div>
    </div>
  )
}

/** Table 3, real robot: Scene B in full, Scenes A and C beneath; one protocol, one scale. */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start - 0.1) / 0.35), clamp01((span.end - t) / 0.25))
  if (o <= 0) return null
  const [bp, bs, ap, as, cp, cs] = chart.rows
  const same = (a: number, b: number) => Math.abs(a - b) < 1e-9
  if (!same(bp.value, TABLE3.B.photo) || !same(bs.value, TABLE3.B.susie) || !same(ap.value, TABLE3.A.photo) || !same(as.value, TABLE3.A.susie) || !same(cp.value, TABLE3.C.photo) || !same(cs.value, TABLE3.C.susie))
    throw new Error('storyboard chart rows no longer match Table 3 in geometry.ts')
  const X0 = SAFE.left
  const X1 = SAFE.right - 40
  const x = (v: number) => X0 + (X1 - X0) * v
  const axes = ramp(t, span.start + 0.2, span.start + 0.8, easeOut)
  const gP = ramp(t, ev.barP.start, ev.barP.start + 0.8, easeOut)
  const gS = ramp(t, ev.barS.start, ev.barS.start + 0.9, easeOut)
  const gO = ramp(t, ev.others.start, ev.others.end, easeOut)
  const desc: React.CSSProperties = { fontFamily: FONT, fontSize: 28, fontWeight: 460, fontStretch: '85%', fill: palette.muted }
  const rowLabel: React.CSSProperties = { fontFamily: FONT, fontSize: 32, fontWeight: 520, fontStretch: '80%' }
  const num: React.CSSProperties = { fontFamily: FONT, fontSize: 52, fontWeight: 640, fill: palette.ink }
  const count: React.CSSProperties = { fontFamily: FONT, fontSize: 30, fontWeight: 480, fontStretch: '85%', fill: palette.muted }
  const accent = palette.diffusion
  const slate = '#56627D'
  const YP = 600
  const YS = 760
  const BAR = 50
  const AX = 870
  const small = (y: number, label: string, p: number, sv: number, pd: string, sd: string) => (
    <g opacity={gO}>
      <text x={X0} y={y} style={{ ...rowLabel, fontSize: 28, fill: palette.muted }}>
        {label}
      </text>
      <rect x={X0} y={y + 12} width={(x(p) - X0) * gO} height={14} fill={slate} />
      <rect x={X0} y={y + 46} width={(x(sv) - X0) * gO} height={14} fill={accent} opacity={0.75} />
      <text x={x(p) + 14} y={y + 26} style={{ ...count, fontSize: 24 }}>
        {pd} photo
      </text>
      <text x={x(sv) + 14} y={y + 60} style={{ ...count, fontSize: 24, fill: palette.ink }}>
        {sd} SuSIE
      </text>
    </g>
  )
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="sglow" filterUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <feGaussianBlur stdDeviation="8" result="b" />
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
        {/* Scene B: the photo of the finished task, then imagined pictures */}
        <text x={X0} y={YP - 20} style={{ ...rowLabel, fill: palette.muted }} opacity={axes}>
          {bp.label}
        </text>
        <rect x={X0} y={YP} width={Math.max(3, (x(bp.value) - X0) * gP)} height={BAR} fill={slate} opacity={axes} />
        <text x={x(bp.value) + 22} y={YP + 40} style={num} opacity={clamp01((gP - 0.6) / 0.4)}>
          {bp.display}
        </text>
        <text x={x(bp.value) + 120} y={YP + 38} style={count} opacity={clamp01((gP - 0.6) / 0.4)}>
          1 of 20
        </text>
        <g opacity={clamp01(gS * 4)}>
          <text x={X0} y={YS - 20} style={{ ...rowLabel, fill: palette.ink }}>
            {bs.label}
          </text>
          <rect x={X0} y={YS} width={(x(bs.value) - X0) * gS} height={BAR} fill={accent} filter="url(#sglow)" opacity={0.95} />
          <text x={x(bs.value) + 22} y={YS + 40} style={num} opacity={clamp01((gS - 0.6) / 0.4)}>
            {bs.display}
          </text>
          <text x={x(bs.value) + 150} y={YS + 38} style={count} opacity={clamp01((gS - 0.6) / 0.4)}>
            10 of 20
          </text>
        </g>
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
        {/* the other two real scenes, same comparison, smaller */}
        <text x={X0} y={AX + 120} style={{ ...desc, fill: palette.muted }} opacity={gO}>
          Same comparison, the other two real scenes
        </text>
        {small(AX + 175, 'Scene A, seen setting', ap.value, as.value, ap.display, as.display)}
        {small(AX + 290, 'Scene C, unseen table texture', cp.value, cs.value, cp.display, cs.display)}
        <text x={X0} y={AX + 400} style={{ ...desc, fontSize: 25 }} opacity={gO}>
          Photo policy: same design, trained to reach final goals.
        </text>
      </svg>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    One picture ahead.
  </div>
)

export default Reel
