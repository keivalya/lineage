/**
 * SayCan, composed in Remotion. Visual language: a woven surface whose height is say times can.
 *   say   warm threads; the language model's score for a skill (does it help?), from the request
 *   can   cool threads; a value function's chance of success from here, from the robot's camera
 *   the surface z = say x can is ruled by straight threads of both; the tallest bead is the choice
 * Beats:
 *   hook         the request already answered: the plan, four plan points on the surface, the robot
 *                holding out the apple; rewind; the square folds into one line, the language model's:
 *                skills ordered by say alone, 'pick up the apple' first
 *   problem      the arm reaches for an apple that is not there; the real one is out of reach; the
 *                words reach the skills, the camera reaches nothing
 *   core         the square unfolds (two questions); say threads from the words; can rays from the
 *                camera and the beads fall to their chance of success; the camera tilts and the
 *                surface rises; 'find an apple' stands tallest
 *   evidence     the drawing leaves; Table 2 in two groups, execution in the footnote
 *   implication  the beads move after each step: pick up, bring it to you, done; the opening frame
 * Every time comes from out/props.json (measured narration); scores and geometry are geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { FONT, loadFonts } from '@lineage/fonts'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React, { useMemo } from 'react'
import { Audio, staticFile } from 'remotion'
import {
  B, CAM_LINE, CAM_TILT, CAM_TOP, D, F, FLOOR, NAMED, P, PLAN, type Pose, type Rgb, STATES, type State, TRACE, type V2,
  clamp01, dimSkills, lerp, lerp2, lerpCam, onSurface, poseAt, projector,
} from './geometry'
import { C, SayCanWorld, type Side, type WorldFrame } from './world'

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

const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const mixRgb = (a: Rgb, b: Rgb, u: number): Rgb => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
const win = (t: number, s: Span, fin = 0.3, fout = 0.3) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))
const frac = (x: number) => x - Math.floor(x)
const REQUEST_PX: V2 = [325, 448]

/**
 * Label side per camera mode and decision state (F, P, B, D), chosen from the projected bead
 * positions so no label covers another bead, label or plan point. 'pick up the apple' keeps its side
 * while it falls, so the viewer can read the key moment.
 */
const SIDES: Record<'line' | 'top' | 'tilt', Side[][]> = {
  line: [['b2', 'bl', 'b', 'b2']],
  top: [['b', 'b2', 'b2', 'b2'], ['r', 'b2', 'l', 'r']],
  tilt: [['l', 'l', 'l', 'r'], ['l', 'bl', 'l', 'r'], ['l', 'r', 'l', 'r'], ['l', 'l', 'l', 'r'], ['l', 'l', 'l', 'r']],
}
const sideOf = (mode: 'line' | 'top' | 'tilt', k: number, i: number): Side => {
  const table = SIDES[mode]
  return (table[k] ?? table[table.length - 1])[i]
}

/** Which decision state the beads are in at time t: [from, to, u]. */
function stateAt(t: number, ev: Record<string, Span>): [number, number, number] {
  const seg = (a: number, b: number, s: Span): [number, number, number] => [a, b, ramp(t, s.start, s.end)]
  if (t < ev.rewind.start) return [4, 4, 0]
  if (t < ev.flatten.start) return seg(4, 1, ev.rewind)
  if (t < ev.can.start + 0.35) return seg(1, 0, ev.flatten)
  if (t < ev.d2.start) return seg(0, 1, { start: ev.can.start + 0.35, end: ev.land.end })
  if (t < ev.d3.start) return seg(1, 2, ev.d2)
  if (t < ev.d4.start) return seg(2, 3, ev.d3)
  return seg(3, 4, ev.d4)
}

/** Plan position of the drawn task (geometry.poseAt): the hook plays it backwards from 4. */
function planAt(t: number, ev: Record<string, Span>): number {
  const lin = (s: Span) => clamp01((t - s.start) / Math.max(0.01, s.end - s.start))
  if (t < ev.rewind.start) return 4
  if (t < ev.rewind.end) return 4 * (1 - easeInOut(lin(ev.rewind)))
  if (t < ev.drive1.start) return 0
  if (t < ev.grasp.start) return lin(ev.drive1)
  if (t < ev.drive3.start) return 1 + lin(ev.grasp)
  if (t < ev.offer.start) return 2 + lin(ev.drive3)
  return 3 + lin(ev.offer)
}

/** How many plan steps are chosen (fractional while one appears or, in the rewind, goes out). */
function stepsAt(t: number, ev: Record<string, Span>): number {
  if (t < ev.rewind.start) return 4
  if (t < ev.win1.start) return 4 * (1 - ramp(t, ev.rewind.start, ev.rewind.end - 0.2, (x) => x))
  const on = (s: Span) => ramp(t, s.start, s.start + 0.3)
  return on(ev.win1) + on(ev.win2) + on(ev.win3) + on(ev.win4)
}

function resolve(t: number, p: Props, T: number, dims: ReturnType<typeof dimSkills>): { world: WorldFrame; steps: number; stage: number; labels: { say: number; can: number; height: number }; sayAt: V2 } {
  const ev = p.events
  // the drawing is gone before the evidence beat (and its 'Reported result' tag) begins, and returns after it
  const stage = 1 - ramp(t, ev.chart.start - 0.45, ev.chart.start) + ramp(t, ev.back.start, ev.back.end)

  // ---- camera and surface ----
  const topness = ramp(t, ev.flatten.start, ev.flatten.end) * (1 - ramp(t, ev.tilt.start, ev.tilt.end))
  const folded = ramp(t, ev.flatten.start, ev.flatten.end) * (1 - ramp(t, ev.plane.start, ev.plane.end, easeOut))
  const base = lerpCam(CAM_TILT, lerpCam(CAM_TOP, CAM_LINE, folded), topness)
  const w = (2 * Math.PI * t) / T
  const cam = { ...base, az: base.az + 1.3 * Math.sin(w) * (1 - topness), elev: base.elev + 0.7 * Math.sin(2 * w) * (1 - topness) }
  const lift = 1 - topness
  const reveal = 1 - folded
  const weave = 1 - ramp(t, ev.flatten.start, ev.flatten.end) + ramp(t, ev.tilt.start, ev.tilt.end)
  const line = ramp(t, ev.flatten.start + 0.3, ev.flatten.end) * (1 - ramp(t, ev.can.start + 0.3, ev.land.end))

  // ---- beads ----
  const [k0, k1, u] = stateAt(t, ev)
  const S0: State = STATES[k0]
  const S1: State = STATES[k1]
  const mode: 'line' | 'top' | 'tilt' = topness < 0.5 ? 'tilt' : folded > 0.5 ? 'line' : 'top'
  const near = u < 0.5 ? k0 : k1
  const moving = Math.sin(Math.PI * u)
  // labels rest while the camera changes mode, and fade only if their side changes
  const camFade = 1 - Math.max(win(t, ev.flatten, 0.2, 0.15), win(t, ev.tilt, 0.15, 0.25), win(t, { start: ev.plane.start, end: ev.plane.start + 1.1 }, 0.15, 0.25))
  const favour = ramp(t, ev.favour.start, ev.favour.end) * (1 - ramp(t, ev.can.start + 0.3, ev.can.start + 0.9))
  const wins = [ev.win1, ev.win2, ev.win3, ev.win4]
  const winners = [F, P, B, D]
  const current = (() => {
    for (let i = 3; i >= 0; i--) if (t >= wins[i].start) return i
    return t < ev.rewind.start ? 3 : -1
  })()
  const winnerBead = current >= 0 ? winners[current] : -1
  const decided = current >= 0 && (current === 3 || t < [ev.d2, ev.d3, ev.d4][current].start) && !(t >= ev.rewind.start && t < ev.win1.start)
  const beads = NAMED.map((s, i) => {
    const sc = lerp2(S0.sc[i], S1.sc[i], u)
    const spent = lerp(S0.spent[i] ? 1 : 0, S1.spent[i] ? 1 : 0, u)
    const isWin = decided && i === winnerBead
    let color: Rgb = k3(C.ink, 0.82)
    if (i === P) color = mixRgb(color, C.say, favour)
    if (isWin) color = C.ink
    color = mixRgb(color, k3(C.muted, 0.7), spent)
    const switching = sideOf(mode, k0, i) !== sideOf(mode, k1, i)
    const labelAlpha = (1 - spent) * (switching ? 1 - 0.95 * moving : 1) * camFade
    return { say: sc[0], can: sc[1], alpha: 1 - 0.45 * spent, color, size: lerp(isWin ? 24 : i === P && favour > 0.5 ? 22 : 17, 11, spent), label: s.name, labelAlpha, side: sideOf(mode, near, i) }
  })
  const dimAt = dims.map((d) => ({ say: lerp(d.say[k0], d.say[k1], u), can: lerp(d.can[k0], d.can[k1], u), alpha: 1 }))

  // ---- selection ring ----
  let ring: WorldFrame['ring'] = null
  for (let i = 0; i < 4; i++) {
    const s = wins[i]
    if (t >= s.start && t < s.start + 1.1) {
      const a = ramp(t, s.start, s.start + 0.28, easeOut)
      const fade = 1 - ramp(t, s.start + 0.7, s.start + 1.1)
      ring = { bead: winners[i], amount: a * fade, flash: Math.max(0, 1 - (t - s.start) / 0.35) }
    }
  }

  // ---- the drawn task ----
  let pose: Pose = poseAt(planAt(t, ev))
  const rest = poseAt(0).target
  const reachPt: V2 = [pose.x + 1.05, FLOOR + 0.8]
  const reachOut = ramp(t, ev.reach.start, ev.reach.end)
  const retract = ramp(t, ev.blind.start + 0.25, ev.blind.start + 1.0)
  if (t >= ev.reach.start && t < ev.blind.start + 1.0) {
    const target = lerp2(lerp2(rest, reachPt, reachOut), rest, retract)
    const grip = 1 - ramp(t, ev.miss.start, ev.miss.start + 0.2) + retract
    pose = { ...pose, target, grip: clamp01(grip) }
  }
  const ghost = ramp(t, ev.miss.start, ev.miss.start + 0.15) * (1 - ramp(t, ev.miss.start + 0.5, ev.blind.start + 0.6))
  const appleRing = ramp(t, ev.ring.start, ev.ring.end) * (1 - ramp(t, ev.land.start, ev.land.end + 0.3)) // why the pick bead falls

  // a faint fan of say threads while the language model answers, pulsing when the words are the point
  const sayAmt = Math.max(0.35 * win(t, { start: ev.favour.start - 0.4, end: ev.plane.start + 0.4 }, 0.4, 0.4), 0.8 * win(t, { start: ev.blind.start, end: ev.blind.end + 0.2 }), win(t, ev.say, 0.3, 0.35))
  const saySpan = t < ev.say.start ? ev.blind : ev.say
  const canAmt = win(t, { start: ev.can.start, end: ev.land.end + 0.25 }, 0.3, 0.4)
  const steps = stepsAt(t, ev)

  const world: WorldFrame = {
    cam,
    lift,
    grid: 1,
    reveal,
    line,
    weave,
    contours: 0.75 * weave,
    frame: 1,
    sayAxis: win(t, ev.say),
    canAxis: win(t, { start: ev.can.start, end: ev.land.end + 0.3 }),
    beads,
    dims: dimAt,
    stems: lift,
    ring,
    trace: { n: steps, alpha: 1 },
    tracePts: TRACE,
    sayRays: { amount: sayAmt, phase: frac((t - saySpan.start) / 0.95) * 1.25 - 0.1 },
    canRays: { amount: canAmt, phase: frac((t - ev.can.start) / 0.95) * 1.25 - 0.1 },
    request: REQUEST_PX,
    pose,
    eye: 0.25 + 0.75 * canAmt - 0.2 * win(t, ev.blind),
    ghost,
    appleRing,
    kitchen: 1,
    alpha: clamp01(stage),
  }
  const labels = {
    say: win(t, { start: ev.favour.start, end: ev.tilt.start + 0.35 }),
    can: win(t, { start: ev.can.start, end: ev.tilt.start + 0.35 }),
    height: win(t, { start: ev.tilt.end - 0.1, end: ev.chart.start + 0.25 }),
  }
  // the say label rides above the left end of the square's top edge (the language model's line)
  const end = projector(cam)(onSurface(0, 1, lift))
  const sayAt: V2 = [Math.max(120, 540 + end[0] * 120), 960 - end[1] * 120 - 58]
  return { world, steps, stage: clamp01(stage), labels, sayAt }
}

// ----- overlays -----------------------------------------------------------------------------------------
const Dialog: React.FC<{ steps: number; alpha: number }> = ({ steps, alpha }) => (
  <div style={{ position: 'absolute', left: 120, top: 388, fontFamily: FONT, opacity: alpha, textShadow: `0 0 12px ${palette.ground}` }}>
    <div style={{ fontSize: 44, fontWeight: 560, letterSpacing: '-0.005em', color: palette.ink }}>“Bring me an apple.”</div>
    <div style={{ marginTop: 12, height: 34, fontSize: 27, fontWeight: 480, fontStretch: '84%', display: 'flex', gap: 24, whiteSpace: 'nowrap' }}>
      {PLAN.map((s, i) => {
        const a = clamp01(steps - i)
        return (
          <span key={s} style={{ color: palette.ink, opacity: a, transform: `translateY(${(1 - a) * 6}px)` }}>
            {i + 1}. {s}
          </span>
        )
      })}
    </div>
  </div>
)

const AxisLabel: React.FC<{ text: string; left: number; top: number; color: string; alpha: number }> = ({ text, left, top, color, alpha }) =>
  alpha > 0.01 ? (
    <div style={{ position: 'absolute', left, top, fontFamily: FONT, fontSize: 30, fontWeight: 520, fontStretch: '82%', color: palette.ink, opacity: alpha, transform: `translateY(${(1 - alpha) * 6}px)`, whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 12, textShadow: `0 0 10px ${palette.ground}, 0 0 3px ${palette.ground}` }}>
      <span style={{ width: 30, height: 3, background: color, display: 'inline-block', boxShadow: `0 0 8px ${color}` }} />
      {text}
    </div>
  ) : null

/** Table 2 in two groups on one 0-100% scale; execution in the footnote. One protocol: planning success. */
const ResultChart: React.FC<{ spec: ChartSpec; span: Span; bars1: Span; bars2: Span; t: number }> = ({ spec, span, bars1, bars2, t }) => {
  const o = Math.min(ramp(t, span.start + 0.1, span.start + 0.5), 1 - ramp(t, span.end - 0.5, span.end - 0.05))
  if (o <= 0) return null
  const groups = [
    { caption: 'All 101 instructions', rows: spec.rows.slice(0, 3), bars: bars1, short: false },
    { caption: 'The 11 that depend on the robot’s state', rows: spec.rows.slice(3, 6), bars: bars2, short: true },
  ]
  const W = 690
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, top: 404, fontFamily: FONT, opacity: o }}>
      <div style={{ fontSize: 44, fontWeight: 560, color: palette.ink, letterSpacing: '-0.005em' }}>{spec.head}</div>
      <div style={{ marginTop: 8, fontSize: 26, color: palette.muted }}>{spec.sub}</div>
      {groups.map((g, gi) => {
        const gOn = ramp(t, g.bars.start - 0.35, g.bars.start)
        return (
          <div key={gi} style={{ marginTop: gi === 0 ? 40 : 34, opacity: gOn }}>
            <div style={{ fontSize: 28, fontWeight: 520, fontStretch: '86%', color: palette.muted }}>{g.caption}</div>
            {g.rows.map((r, i) => {
              const grow = ramp(t, g.bars.start + i * 0.2, g.bars.start + i * 0.2 + 0.8, easeOut)
              const label = g.short ? r.label.split(',')[0] : r.label
              return (
                <div key={i} style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 28, fontWeight: 520, fontStretch: '82%', color: r.highlight ? palette.ink : palette.muted }}>{label}</div>
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 18, height: 40 }}>
                    <div style={{ width: 3, height: 40, background: palette.hairline }} />
                    <div style={{ marginLeft: -18, height: 34, width: Math.max(2, W * r.value * grow), background: r.highlight ? palette.ink : '#56627D', boxShadow: r.highlight ? `0 0 24px rgba(238,241,247,0.35)` : 'none' }} />
                    <div style={{ fontSize: 40, fontWeight: 640, color: palette.ink, opacity: clamp01((grow - 0.55) / 0.45), fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
      <div style={{ marginTop: 30, fontSize: 24, lineHeight: 1.3, color: palette.muted, opacity: ramp(t, bars2.start + 0.4, bars2.start + 0.9), maxWidth: 820 }}>
        Planned is not done: carried out end to end, 74% in the mock kitchen and 60% in a real kitchen.
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1330, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    What helps,
    <br />
    times what’s possible.
  </div>
)

// ----- the reel ---------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  loadFonts()
  const live = useTime()
  const { events: ev, timing } = props
  const t = props.poster ? ev.win1.start + 0.3 : live
  const T = Math.round(timing.duration * 30) / 30 // the rendered length, so the sway closes the loop exactly
  const dims = useMemo(() => dimSkills(), [])
  const r = resolve(t, props, T, dims)
  const labels = props.labels ?? {}
  const sayText = labels.core?.[0] ?? 'Say: does it help?'
  const canText = labels.core?.[1] ?? 'Can: learned by trial and error'
  const heightText = labels.core?.[2] ?? 'Height: say times can'
  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      <SayCanWorld f={r.world} />
      <Dialog steps={r.steps} alpha={r.stage} />
      <AxisLabel text={sayText} left={r.sayAt[0]} top={r.sayAt[1]} color={palette.ember} alpha={r.labels.say * r.stage} />
      <AxisLabel text={canText} left={120} top={1084} color={palette.field} alpha={r.labels.can * r.stage} />
      <AxisLabel text={heightText} left={612} top={606} color={palette.ink} alpha={r.labels.height * r.stage} />
      {props.chart && <ResultChart spec={props.chart} span={ev.chart} bars1={ev.bars1} bars2={ev.bars2} t={t} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

export default Reel
