/**
 * RT-2, composed in Remotion. Visual language: three layers stacked down the frame, joined by light.
 *   the web's concepts   a luminous particle cloud (white); a 3 is something it knows
 *   the action line      eight integers in the token colour, the horizon between knowledge and motion
 *   the physical world   a fine-line tabletop: cards X 3 Y, a can, a generic arm (robot data is ember)
 * Beats:
 *   hook         the task already done, its last action written above it; rewind; no 3 in its robot data
 *   problem      the camera rises into the cloud, whose particles condense into a 3; its answer is words,
 *                which fall on the gripper and break
 *   core         three 256-bin combs through the gripper: one step is measured and snaps to bins; the
 *                numbers gather into the action line; threads tie each to its integer token in the cloud;
 *                a web question and the robot's question feed the same cloud, which answers both
 *   evidence     the drawing leaves; Table 5
 *   implication  the can is carried along an arc like those in its robot data; the cloud's 3 pours onto
 *                the card; set down, release: 1 128 128 128 128 128 128 198, the opening frame
 * Every time comes from out/props.json (measured narration); geometry and tokens are geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { FONT, loadFonts } from '@lineage/fonts'
import { Chart, type ChartSpec, Label } from '@lineage/overlays'
import { hex, mix, palette } from '@lineage/palette'
import { FlatStage, GlowLine } from '@lineage/three'
import { clamp01, easeIn, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React, { useEffect, useMemo, useState } from 'react'
import { Audio, continueRender, delayRender, staticFile } from 'remotion'
import {
  CAN_H, CAN_R, CARDS, CARD_SIDE, CARD_Z, CLOSED, CLOUD_C, FIELDS, GRIP_Y, N_BINS, POS_RANGE, type Rgb, type V2, type V3,
  ROBOT_AXES, add, armJoints, binCenter, catmull, toRobot, buildCloud, buildPlan, demoArcs, fingerGap, integerFilament, lerp, lerp3, projector, rng, sampleGlyph, spin, toPx,
} from './geometry'
import { camAt, keyed, num } from './camera'
import { STEP_NAMES, playhead, stateAt } from './task'
import { Fill, Lines, PtBuf, SegBuf, Sprites, hull } from './gl'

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
type Glyphs = { three: V2[]; X: V2[]; Y: V2[] }
type P3 = [number, number, number]

// ----- layout (pixels) ---------------------------------------------------------------------------
const TOKEN_Y = 690 // centre of the action line's numerals
const slotX = (i: number) => 120 + 52.5 + 105 * i
const WORDS = ['put', 'it', 'by', 'the', '3']
const WEB_Q = 'Q: What number is on this card?'
const ROBOT_Q = 'Q: What action should the robot take to move coke can near 3? A:'

// ----- colours -----------------------------------------------------------------------------------
const C = {
  token: hex(palette.tokens),
  web: hex(palette.ink),
  robot: hex(palette.ember),
  object: hex(palette.object),
  grid: mix(palette.hairline, palette.muted, 0.55),
  ink: hex(palette.ink),
  muted: hex(palette.muted),
}
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const add2 = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]]

const win = (t: number, s: Span, fin = 0.3, fout = 0.3) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))

// ----- glyphs from Roboto Flex (after the font loads) ---------------------------------------------
function useGlyphs(): Glyphs | null {
  const [g, setG] = useState<Glyphs | null>(null)
  const [handle] = useState(() => delayRender('Sampling Roboto Flex glyphs'))
  useEffect(() => {
    const build = () => setG({ three: sampleGlyph('3', 1100, 3), X: sampleGlyph('X', 420, 5), Y: sampleGlyph('Y', 420, 7) })
    document.fonts
      .load("600 200px 'Roboto Flex'", '3XY')
      .then(build, build)
      .finally(() => continueRender(handle))
  }, [handle])
  return g
}

// ----- static scene --------------------------------------------------------------------------------
function buildScene(gl: Glyphs) {
  const plan = buildPlan()
  const cloud = buildCloud()
  const filament = integerFilament()
  const arcs = demoArcs()
  const r = rng(53)
  const G_HOME: V3 = add(CLOUD_C, [0.7, 0.35, 1.5])
  const G_FORM: V3 = add(CLOUD_C, [0, 0.25, 2.6])
  const G_H = 2.4
  const home: V3[] = gl.three.map(() => [G_HOME[0] + r.gauss() * 0.75, G_HOME[1] + r.gauss() * 0.4, G_HOME[2] + r.gauss() * 0.55])
  const formed: V3[] = gl.three.map(([x, y]) => [G_FORM[0] + x * G_H, G_FORM[1] + y * G_H, G_FORM[2] + r.gauss() * 0.03])
  const cardH = CARD_SIDE * 0.5
  const onCard = (cx: number, [x, y]: V2): V3 => [cx + x * cardH, 0.006, CARD_Z - y * cardH]
  const cardGlyphs = CARDS.map((c) => (c.glyph === '3' ? gl.three.slice(0, 420) : c.glyph === 'X' ? gl.X : gl.Y).map((p) => onCard(c.x, p)))
  const landing: V3[] = gl.three.map((p) => onCard(0, p))
  const delay = gl.three.map(([, y]) => 0.28 * clamp01(0.5 - y) + 0.08 * r.next()) // the bottom of the 3 leaves first
  const sparkle = gl.three.map(() => 0.6 + 0.4 * r.next())
  // grid on the table, as subdivided lines so each vertex can fade with distance
  const grid: V3[][] = []
  for (let x = -3.2; x <= 3.21; x += 0.4) grid.push(Array.from({ length: 25 }, (_, i) => [x, 0, -2.4 + (4.8 * i) / 24] as V3))
  for (let z = -2.4; z <= 2.41; z += 0.4) grid.push(Array.from({ length: 33 }, (_, i) => [-3.2 + (6.4 * i) / 32, 0, z] as V3))
  // stream particles (training): phase, speed and jitter per particle
  const stream = Array.from({ length: 700 }, (_, i) => ({ web: i % 2 === 0, phase: r.next(), speed: 0.45 + 0.35 * r.next(), jx: r.gauss(), jy: r.gauss(), size: 2 + 2.5 * r.next() }))
  const words = WORDS.map(() => ({ vx: r.gauss() * 1.6, vy: 1.2 + r.next() * 1.4, rot: r.gauss() * 40 }))
  return { plan, cloud, filament, arcs, home, formed, cardGlyphs, landing, delay, sparkle, grid, stream, words }
}
type Scene = ReturnType<typeof buildScene>

// ----- the reel -----------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  loadFonts()
  const glyphs = useGlyphs()
  const sc = useMemo(() => (glyphs ? buildScene(glyphs) : null), [glyphs])
  const live = useTime()
  const { events: ev, timing } = props
  const t = props.poster ? ev.vocab.end - 0.25 : live
  const frame = (children: React.ReactNode) => (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {children}
    </Frame>
  )
  if (!sc) return frame(null)

  const T = Math.round(timing.duration * 30) / 30 // the rendered length, so periodic motion closes the loop exactly
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const labels = props.labels ?? {}

  // ---- global envelopes ----
  const stageOn = (1 - ramp(t, ev.chart.start, ev.chart.start + 0.45)) + ramp(t, ev.back.start, ev.back.end)
  const cam = camAt(t, ev, T)
  const { project, f } = projector(cam)
  const P = (p: V3): P3 => {
    const s = project(p)
    return [s[0], s[1], Math.max(-40, Math.min(40, 20 - s[2]))]
  }
  const px = (p: V3): V2 => {
    const s = project(p)
    return toPx(s[0], s[1])
  }
  const spinA = 0.2 * Math.sin((2 * Math.PI * t) / T) // periodic, like the camera sway
  const cloudLevel = keyed(
    t,
    [
      [0, 0.42], [ev.dissolve.start, 0.42], [ev.dissolve.end, 0.5], [ev.rise.start, 0.5], [ev.rise.end, 1], [ev.bounce.end, 0.95], [ev.s1.start, 0.45],
      [ev.vocab.start, 0.5], [ev.vocab.start + 0.6, 0.85], [ev.train.start + 0.4, 1.1], [ev.answer.end, 0.9], [ev.chart.start, 0.9], [ev.back.start, 0.45],
      [ev.aim.start, 0.5], [ev.aim.start + 0.35, 0.95], [ev.s9.end, 0.55], [ev.loop.end, 0.42],
    ],
    num,
  )
  // a soft mask that keeps the cloud out of the header
  const topMask = (y: number) => clamp01((6.6 - y) / 1.6)

  // ---- the drawn task ----
  const { s, rewinding } = playhead(t, ev)
  const encoding = t >= ev.s1.start && t < ev.snap.end // step 1 drawn as the measured (continuous) move
  let st = stateAt(sc, s, rewinding)
  if (encoding) {
    const step = sc.plan.steps[0]
    const u = easeInOut(clamp01((t - ev.s1.start) / (ev.s1.end - ev.s1.start)))
    const snapU = ramp(t, ev.snap.start, ev.snap.start + 0.12)
    st = { ...st, tip: lerp3(lerp3(step.from, add(step.from, step.raw), u), step.to, snapU) }
  }

  const segs = new SegBuf()
  const pts = new PtBuf()
  const glows: React.ReactNode[] = []
  const fills: React.ReactNode[] = []
  const glow = (key: string, p: V3[], color: string, width: number, opacity: number, dashed = false) => {
    if (opacity <= 0.01 || p.length < 2) return
    glows.push(<GlowLine key={key} points={p.map(P)} color={color} width={width} opacity={clamp01(opacity)} dashed={dashed} dash={0.09} gap={0.07} />)
  }

  // ---- table grid ----
  for (const line of sc.grid) {
    const q = line.map(P)
    segs.poly(q, (_, i) => {
      const p = line[i]
      const r = Math.hypot(p[0] * 0.8, (p[2] + 0.2) * 1.1)
      return k3(C.grid, 0.2 * clamp01(1 - r / 3.4) ** 1.6)
    })
  }

  // ---- cards ----
  const aimU = clamp01((t - ev.aim.start) / (ev.aim.end - ev.aim.start))
  const landFlash = t >= ev.aim.start ? Math.max(0, 1 - Math.abs(t - (ev.aim.end - 0.05)) / 0.5) : 0
  CARDS.forEach((c, ci) => {
    const h = CARD_SIDE / 2
    const sq: V3[] = [[c.x - h, 0.004, CARD_Z - h], [c.x + h, 0.004, CARD_Z - h], [c.x + h, 0.004, CARD_Z + h], [c.x - h, 0.004, CARD_Z + h], [c.x - h, 0.004, CARD_Z - h]]
    for (let e = 0; e < 4; e++) {
      const a = sq[e]
      const b = sq[e + 1]
      const sub = Array.from({ length: 9 }, (_, i) => lerp3(a, b, i / 8))
      segs.poly(sub.map(P), () => k3(C.ink, 0.38))
    }
    const boost = c.glyph === '3' ? 1 + 1.6 * landFlash : 1
    for (const p of sc.cardGlyphs[ci]) pts.add(P(p), k3(C.ink, 0.5 * boost), 2.4)
  })

  // ---- the can ----
  {
    const n = 28
    const ring = (y: number) => Array.from({ length: n + 1 }, (_, i) => [st.can[0] + CAN_R * Math.cos((2 * Math.PI * i) / n), st.can[1] + y, st.can[2] + CAN_R * Math.sin((2 * Math.PI * i) / n)] as V3)
    const top = ring(CAN_H)
    const bot = ring(0)
    const all2 = [...top, ...bot].map((p) => P(p))
    const outline = hull(all2.map((q) => [q[0], q[1]] as [number, number]))
    const zc = P([st.can[0], st.can[1] + CAN_H / 2, st.can[2]])[2]
    fills.push(<Fill key="can" outline={outline} z={zc + 0.01} color="#0A0D17" />)
    const o = clamp01(stageOn)
    glow('can-top', top, palette.object, 2.2, 0.95 * o)
    glow('can-bot', bot.filter((p) => p[2] >= st.can[2] - 0.02), palette.object, 2.2, 0.8 * o)
    for (const side of [-1, 1]) glow(`can-side${side}`, [[st.can[0] + side * CAN_R, st.can[1], st.can[2]], [st.can[0] + side * CAN_R, st.can[1] + CAN_H, st.can[2]]], palette.object, 2.2, 0.9 * o)
    for (let i = 1; i < 6; i++) {
      const a = Math.PI * (0.15 + 0.7 * (i / 6))
      const x = st.can[0] - CAN_R * Math.cos(a)
      const z = st.can[2] + CAN_R * Math.sin(a)
      segs.seg(P([x, st.can[1] + 0.02, z]), P([x, st.can[1] + CAN_H - 0.02, z]), k3(C.object, 0.16))
    }
    // light the can casts on the table
    const pool = Array.from({ length: 41 }, (_, i) => [st.can[0] + CAN_R * 1.7 * Math.cos((2 * Math.PI * i) / 40), 0.002, st.can[2] + CAN_R * 1.7 * Math.sin((2 * Math.PI * i) / 40)] as V3)
    const lift = clamp01(1 - st.can[1] / 0.6)
    segs.poly(pool.map(P), () => k3(C.object, 0.22 * lift))
  }

  // ---- the arm and gripper ----
  {
    const j = armJoints(st.tip)
    const o = clamp01(stageOn)
    /** A link drawn as a capsule: a dark body that hides what is behind it, and a fine luminous edge. */
    const capsule = (key: string, a: V3, b: V3, width: number, color: string, op: number, lw = 2) => {
      const qa = P(a)
      const qb = P(b)
      const ra = (width / 2) * (f / (20 - qa[2]))
      const rb = (width / 2) * (f / (20 - qb[2]))
      const ring2 = (q: P3, r: number) => Array.from({ length: 18 }, (_, i) => [q[0] + r * Math.cos((2 * Math.PI * i) / 18), q[1] + r * Math.sin((2 * Math.PI * i) / 18)] as [number, number])
      const outline = hull([...ring2(qa, ra), ...ring2(qb, rb)])
      const z = Math.min(qa[2], qb[2])
      fills.push(<Fill key={`f-${key}`} outline={outline} z={z} color="#0A0D17" />)
      glows.push(<GlowLine key={`g-${key}`} points={[...outline, outline[0]].map(([x, y]) => [x, y, z + 0.02] as P3)} color={color} width={lw} opacity={clamp01(op)} />)
    }
    const joint = (key: string, p: V3, r: number, op: number) => {
      const q = P(p)
      const rr = r * (f / (20 - q[2]))
      for (const k of [1, 0.4]) {
        const circ = Array.from({ length: 25 }, (_, i) => [q[0] + rr * k * Math.cos((2 * Math.PI * i) / 24), q[1] + rr * k * Math.sin((2 * Math.PI * i) / 24), q[2] + 0.06] as P3)
        glows.push(<GlowLine key={`j-${key}${k}`} points={circ} color={palette.muted} width={1.6} opacity={op * (k === 1 ? 1 : 0.7)} />)
      }
    }
    const disc = Array.from({ length: 41 }, (_, i) => [j.base[0] + 0.34 * Math.cos((2 * Math.PI * i) / 40), 0.003, j.base[2] + 0.34 * Math.sin((2 * Math.PI * i) / 40)] as V3)
    glow('arm-disc', disc, palette.muted, 1.6, 0.7 * o)
    capsule('pedestal', j.base, j.shoulder, 0.3, palette.muted, 0.85 * o)
    capsule('upper', j.shoulder, j.elbow, 0.17, palette.muted, 0.9 * o)
    capsule('fore', j.elbow, j.wrist, 0.14, palette.muted, 0.9 * o)
    joint('shoulder', j.shoulder, 0.13, 0.9 * o)
    joint('elbow', j.elbow, 0.11, 0.9 * o)
    capsule('wrist', j.wrist, j.palm, 0.12, palette.ink, 0.95 * o, 2.2)
    joint('wrist', j.wrist, 0.085, 0.9 * o)
    const gap = fingerGap(st.grip) / 2
    capsule('palm', [st.tip[0] - gap - 0.02, j.palm[1], st.tip[2]], [st.tip[0] + gap + 0.02, j.palm[1], st.tip[2]], 0.06, palette.ink, 0.95 * o, 2.2)
    for (const sgn of [-1, 1]) {
      const x = st.tip[0] + sgn * gap
      capsule(`finger${sgn}`, [x, j.palm[1], st.tip[2]], [x, st.tip[1] - 0.05, st.tip[2]], 0.045, palette.ink, 0.95 * o, 2.2)
    }
    // where the fingertips are over the table
    const hgt = st.tip[1]
    const shadow = Array.from({ length: 33 }, (_, i) => [st.tip[0] + 0.12 * Math.cos((2 * Math.PI * i) / 32), 0.003, st.tip[2] + 0.12 * Math.sin((2 * Math.PI * i) / 32)] as V3)
    segs.poly(shadow.map(P), () => k3(C.ink, 0.18 * clamp01(1 - hgt / 1.4)))
  }

  // ---- robot data: demonstrated arcs (ember) ----
  const arcsOn = Math.max(win(t, { start: ev.ring.start - 0.4, end: scene('hook').end + 0.2 }, 0.6, 0.4) * 0.8, win(t, { start: ev.carry.start - 0.2, end: ev.loop.end }, 0.5, 0.9))
  if (arcsOn > 0.01) {
    sc.arcs.forEach((arc, ai) => {
      const grow = clamp01((t - (t < ev.carry.start ? ev.ring.start - 0.4 : ev.carry.start - 0.2) - (ai % 16) * 0.035) / 0.6)
      const m = Math.max(2, Math.floor(arc.length * grow))
      segs.poly(arc.slice(0, m).map(P), (_, i) => k3(C.robot, 0.3 * arcsOn * Math.sin((Math.PI * i) / (arc.length - 1)) ** 1.6))
    })
  }
  // the carry, drawn as a trail behind the can
  const carryOn = win(t, { start: ev.carry.start, end: ev.loop.end }, 0.2, 0.9)
  if (carryOn > 0.01 && s > 4) {
    const trail: V3[] = []
    for (let x = 4; x <= Math.min(8, s); x += 0.05) trail.push(stateAt(sc, x, false).tip)
    trail.push(st.tip)
    glow('carry', trail, palette.ember, 3, carryOn)
  }

  // ---- ring around the 3 ----
  const ringHook = win(t, { start: ev.ring.start, end: scene('problem').start + 0.6 }, 0.1, 0.5)
  const ringAim = win(t, { start: ev.aim.start + 0.55, end: ev.loop.end }, 0.1, 0.8)
  const ringOn = Math.max(ringHook, ringAim)
  if (ringOn > 0.01) {
    const draw = t < ev.aim.start ? ramp(t, ev.ring.start, ev.ring.end, easeOut) : ramp(t, ev.aim.start + 0.55, ev.aim.end + 0.2, easeOut)
    const n = Math.max(2, Math.round(72 * draw))
    const pts3 = Array.from({ length: n + 1 }, (_, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / 72
      return [0.72 * Math.cos(a), 0.01, CARD_Z + 0.72 * Math.sin(a)] as V3
    })
    glow('ring', pts3, palette.ink, 2.4, ringOn, true)
  }

  // ---- combs: three 256-bin axes through the fingertips ----
  const combCore = win(t, { start: ev.axes.start, end: ev.type.start + 0.5 }, 0.5, 0.45)
  const combEnd = win(t, { start: ev.s9.start - 0.1, end: ev.loop.start + 0.7 }, 0.3, 0.6) * 0.75
  const combOn = Math.max(combCore, combEnd) * clamp01(stageOn)
  const COMB_DROP = 0.13 // the rulers run just under the fingertips, so the gripper never hides a marker
  const combAnchor: V3 = add(t < ev.chart.start ? sc.plan.steps[0].from : sc.plan.states[8].tip, [0, -COMB_DROP, 0])
  const combDraw = t < ev.chart.start ? ramp(t, ev.axes.start, ev.axes.end, easeOut) : 1
  const delta: V3 = t < ev.chart.start ? toRobot([st.tip[0] - combAnchor[0], st.tip[1] - COMB_DROP - combAnchor[1], st.tip[2] - combAnchor[2]]) : [0, 0, 0]
  const snapped = t >= ev.snap.start && t < ev.chart.start
  const tokensStep = t < ev.chart.start ? sc.plan.steps[0].tokens : sc.plan.steps[8].tokens
  const combLabels: { text: string; at: V2; o: number; size: number; color: string }[] = []
  const flyFrom: (V2 | null)[] = [null, null, null, null, null, null, null, null] // where slots 1-3 start their flight
  if (combOn > 0.01 || (t >= ev.snap.start && t < ev.type.end)) {
    const axes: { e: V3; tick: V3 }[] = [
      { e: ROBOT_AXES[0], tick: [0, 1, 0] },
      { e: ROBOT_AXES[1], tick: [1, 0, 0] },
      { e: ROBOT_AXES[2], tick: [1, 0, 0] },
    ]
    axes.forEach(({ e, tick }, ai) => {
      const R = POS_RANGE[ai]
      const at = (v: number): V3 => add(combAnchor, [e[0] * v, e[1] * v, e[2] * v])
      const vis = (v: number) => at(v)[1] >= 0.005 // the table hides what is below it
      const reach = combDraw
      for (let b = 0; b <= N_BINS; b++) {
        const v = -R + (2 * R * b) / N_BINS
        if (Math.abs(v) > R * reach + 1e-9 || !vis(v)) continue
        const major = b % 32 === 0
        const centre = b === 128
        const len = centre ? 0.11 : major ? 0.065 : 0.028
        const base = at(v)
        const tip = add(base, [tick[0] * len, tick[1] * len, tick[2] * len])
        segs.seg(P(base), P(tip), k3(C.token, combOn * (centre ? 0.9 : major ? 0.6 : 0.3)))
      }
      const lo = Math.max(-R * reach, ai === 2 ? -combAnchor[1] + 0.005 : -R)
      segs.seg(P(at(lo)), P(at(R * reach)), k3(C.token, 0.35 * combOn))
      // marker: the measured move, then its bin
      const d = delta[ai]
      const bin = tokensStep[1 + ai]
      const bc = binCenter(bin, -R, R)
      const mv = snapped ? bc : d
      const m0 = at(mv)
      pts.add(P(m0), k3(C.token, 1.4 * combOn), ai === 0 ? 9 : 7)
      const mt = add(m0, [tick[0] * 0.16, tick[1] * 0.16, tick[2] * 0.16])
      const mb = add(m0, [-tick[0] * 0.05, -tick[1] * 0.05, -tick[2] * 0.05])
      segs.seg(P(mb), P(mt), k3(C.token, 1.6 * combOn))
      if (snapped) {
        const flash = Math.max(0.35, 1 - (t - ev.snap.start) / 0.5)
        const e0 = at(-R + (2 * R * bin) / N_BINS)
        const e1 = at(-R + (2 * R * (bin + 1)) / N_BINS)
        for (const q of [e0, e1]) segs.seg(P(q), P(add(q, [tick[0] * 0.2, tick[1] * 0.2, tick[2] * 0.2])), k3(C.web, flash * combOn))
        const lab = add(m0, ai === 0 ? [0, -0.27, 0] : ai === 1 ? [-0.5, -0.3, 0] : [-0.5, 0.16, 0])
        const at2 = px(lab)
        flyFrom[1 + ai] = at2
        combLabels.push({ text: String(bin), at: at2, o: combOn * ramp(t, ev.snap.start, ev.snap.start + 0.15) * flyAway(t, ev, 1 + ai), size: ai === 0 ? 50 : 38, color: palette.tokens })
      }
      // axis names at the positive ends
      const endAt = px(add(at(R * reach), ai === 0 ? [0.12, 0.12, 0] : ai === 1 ? [0.16, 0.06, 0] : [0.14, 0.04, 0]))
      combLabels.push({ text: FIELDS[1 + ai], at: endAt, o: combOn * 0.85 * combDraw, size: 24, color: palette.muted })
    })
  }

  // ---- the cloud ----
  const cl = clamp01(stageOn) * cloudLevel
  const formP = ramp(t, ev.glyph.start, ev.glyph.end, easeInOut) * (1 - ramp(t, ev.bounce.end, ev.s1.start + 0.3))
  const travelOn = t >= ev.aim.start ? 1 - ramp(t, ev.loop.start, ev.loop.end) : 0
  if (cl > 0.005) {
    const { pos, col, size, bright, glow: neb } = sc.cloud
    for (const g of neb) {
      const q = P(spin(g.p, spinA))
      const depth = 20 - q[2]
      pts.add([q[0], q[1], q[2] - 0.5], k3(g.c, g.b * cl * topMask(q[1])), Math.min(64, g.s * (22 / depth)))
    }
    for (let i = 0; i < pos.length; i++) {
      const q = P(spin(pos[i], spinA))
      const depth = 20 - q[2]
      const k = bright[i] * cl * topMask(q[1]) * clamp01(1.25 - (depth - 18) / 22)
      if (k < 0.004) continue
      pts.add(q, k3(col[i], k), size[i] * (22 / depth))
    }
    // the resident cluster that becomes a 3 (problem); it stays home while its copy travels (implication)
    const resident = 1 - (t >= ev.aim.start ? travelOn : 0)
    for (let i = 0; i < sc.home.length; i++) {
      const p = lerp3(spin(sc.home[i], spinA), sc.formed[i], formP)
      const q = P(p)
      const k = (0.3 + 0.75 * formP) * sc.sparkle[i] * cl * resident * topMask(q[1])
      if (k > 0.004) pts.add(q, k3(C.web, k), 2.2 + 1.2 * formP)
    }
  }
  // the copy that pours onto the card
  if (travelOn > 0.005 && stageOn > 0.5) {
    for (let i = 0; i < sc.home.length; i++) {
      const formU = easeInOut(clamp01(aimU / 0.32))
      const pourU = easeInOut(clamp01((aimU - 0.36 - sc.delay[i]) / (0.64 - 0.36)))
      const a = lerp3(spin(sc.home[i], spinA), sc.formed[i], formU)
      const p = lerp3(a, sc.landing[i], pourU)
      const fade = pourU >= 1 ? Math.max(0, 1 - (t - ev.aim.end) / 0.6) : 1
      const k = (0.45 + 1.0 * formU) * sc.sparkle[i] * fade * travelOn * (1 + 0.5 * Math.sin(Math.PI * pourU))
      if (k > 0.004) pts.add(P(p), k3(C.web, k), 3.0 - 1.0 * pourU)
    }
  }

  // ---- integer tokens inside the cloud, and the threads that tie the line to them ----
  const vocabOn = win(t, { start: ev.vocab.start, end: ev.train.start + 0.6 }, 0.35, 0.6) * clamp01(stageOn)
  const filamentLabels: { text: string; at: V2; o: number }[] = []
  const lineTokens = sc.plan.steps[0].tokens
  if (vocabOn > 0.01) {
    const fil = sc.filament.map((p) => spin(p, spinA))
    const fq = fil.map(P)
    segs.poly(fq, () => k3(C.token, 0.22 * vocabOn))
    fq.forEach((q, i) => pts.add(q, k3(C.token, 0.5 * vocabOn), i % 32 === 0 ? 4.5 : 2.6))
    for (const v of [0, 128, 255]) filamentLabels.push({ text: String(v), at: px(add(fil[v], [0, -0.3, 0])), o: vocabOn * 0.9 })
    lineTokens.forEach((v, i) => {
      const grow = easeOut(clamp01((t - ev.vocab.start - 0.07 * i) / 0.7))
      const a = [(slotX(i) - 540) / 120, (960 - (TOKEN_Y - 40)) / 120, 30] as P3
      const b = fq[v]
      const n = 24
      const line: P3[] = []
      for (let k = 0; k <= Math.round(n * grow); k++) {
        const u = k / n
        const bend = Math.sin(Math.PI * u) * 0.35
        line.push([lerp(a[0], b[0], u) + bend * (i - 3.5) * 0.06, lerp(a[1], b[1], u) + bend * 0.3, 30])
      }
      segs.poly(line, (u) => k3(mix(palette.tokens, palette.ink, u), 0.85 * vocabOn))
      if (grow >= 1) pts.add([b[0], b[1], 30], k3(C.token, 1.8 * vocabOn), 10)
    })
  }

  // ---- training: web and robot examples stream into the one cloud ----
  const trainOn = win(t, { start: ev.train.start, end: ev.answer.start + 0.3 }, 0.4, 0.4) * clamp01(stageOn)
  const cloudScreen = P(spin(CLOUD_C, spinA))
  if (trainOn > 0.01) {
    const webFrom: V2 = [(100 - 540) / 120, (960 - 562) / 120] // just left of the web question
    const robotFrom: V2 = [(1000 - 540) / 120, (960 - 640) / 120] // just right of the robot's question and answer
    for (const p of sc.stream) {
      const u = (((p.phase + p.speed * (t - ev.train.start)) % 1) + 1) % 1
      const from = p.web ? webFrom : robotFrom
      const ctrl: V2 = p.web ? [-4.3, 4.6] : [4.3, 4.2]
      const x = (1 - u) * (1 - u) * from[0] + 2 * u * (1 - u) * ctrl[0] + u * u * cloudScreen[0] + p.jx * 0.12 * (1 - u)
      const y = (1 - u) * (1 - u) * from[1] + 2 * u * (1 - u) * ctrl[1] + u * u * cloudScreen[1] + p.jy * 0.12 * (1 - u)
      const k = trainOn * Math.sin(Math.PI * u) ** 0.7 * 1.5
      pts.add([x, y, 30], k3(p.web ? C.web : C.robot, k), p.size * 1.2)
    }
    // where both streams meet: one model
    pts.add([cloudScreen[0], cloudScreen[1], 30], k3(C.web, 0.6 * trainOn), 60)
    pts.add([cloudScreen[0], cloudScreen[1], 30], k3(C.web, 1.2 * trainOn), 18)
  }
  // answers: a burst of light falls from the cloud onto both answers
  const answerOn = clamp01(stageOn) * (t >= ev.answer.start && t < ev.answer.start + 0.9 ? 1 : 0)
  if (answerOn > 0) {
    const targets: [V2, Rgb][] = [
      [[(620 - 540) / 120, (960 - 560) / 120], C.web],
      [[0, (960 - TOKEN_Y) / 120], C.token],
    ]
    for (let i = 0; i < 160; i++) {
      const tg = targets[i % 2]
      const p = sc.stream[i]
      const u = clamp01((t - ev.answer.start - p.phase * 0.35) / 0.45)
      if (u <= 0 || u >= 1) continue
      const e = easeIn(u)
      const spread = i % 2 === 1 ? (p.jx * 3.2) : p.jx * 0.5
      const x = lerp(cloudScreen[0] + p.jx * 0.8, tg[0][0] + spread, e)
      const y = lerp(cloudScreen[1] + p.jy * 0.3, tg[0][1], e)
      pts.add([x, y, 30], k3(tg[1], 0.9 * Math.sin(Math.PI * u)), p.size)
    }
  }

  // ---- keep the world clear of the caption band (it starts at 1346 px) ----
  {
    const cut = (960 - 1312) / 120
    const band = 44 / 120
    const fade = (y: number) => clamp01((y - cut) / band)
    for (let i = 0; i < segs.pos.length; i += 3) {
      const k = fade(segs.pos[i + 1])
      if (k < 1) {
        segs.col[i] *= k
        segs.col[i + 1] *= k
        segs.col[i + 2] *= k
      }
    }
    for (let i = 0; i < pts.pos.length; i += 3) {
      const k = fade(pts.pos[i + 1])
      if (k < 1) {
        pts.col[i] *= k
        pts.col[i + 1] *= k
        pts.col[i + 2] *= k
      }
    }
  }

  // ---- HTML overlays ----
  const line = lineAt(t, ev, sc, flyFrom)
  const fieldsOnRaw = Math.max(ramp(t, ev.type.start + 0.3, ev.type.end + 0.2) * (1 - ramp(t, ev.chart.start, ev.chart.start + 0.4)), ramp(t, ev.back.start, ev.back.end) * (1 - ramp(t, ev.loop.start, ev.loop.start + 0.8)))
  const fieldsOn = fieldsOnRaw
  const qaOn = win(t, { start: ev.train.start, end: scene('core').end }, 0.35, 0.3)
  const webA = ramp(t, ev.train.start + 0.4, ev.train.start + 0.7) * (1 - ramp(t, ev.train.end - 0.2, ev.train.end)) + ramp(t, ev.answer.start + 0.3, ev.answer.start + 0.5)
  const pulse = t >= ev.answer.start + 0.3 ? Math.max(0, 1 - (t - ev.answer.start - 0.3) / 0.6) : 0
  const wordsOn = t >= ev.words.start && t < ev.bounce.end + 0.2
  
  return frame(
    <>
      <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stageOn) }}>
        <FlatStage bloom={1.1} threshold={0.2}>
          <Lines buf={segs} cap={40000} />
          <Sprites buf={pts} cap={16000} />
          {fills}
          {glows}
        </FlatStage>
      </div>
      {/* the action line: eight integers */}
      <ActionLine line={line} t={t} stage={clamp01(stageOn)} fields={fieldsOn} />
      {/* numbers read off the combs at the snap */}
      {combLabels.map((l, i) => (
        <Numeral key={`cl${i}`} text={l.text} x={l.at[0]} y={l.at[1]} size={l.size} opacity={l.o} color={l.color} glowing={l.color === palette.tokens} />
      ))}
      {/* integers inside the cloud */}
      {filamentLabels.map((l, i) => (
        <div key={`fl${i}`} style={{ position: 'absolute', left: l.at[0] - 40, top: l.at[1] - 16, width: 80, textAlign: 'center', fontFamily: FONT, fontSize: 24, fontWeight: 520, fontStretch: '85%', color: palette.tokens, opacity: l.o, textShadow: `0 0 10px ${palette.ground}` }}>
          {l.text}
        </div>
      ))}
      {/* the web model's answer: words, falling on the gripper */}
      {wordsOn && <Words t={t} ev={ev} sc={sc} from={add2(px(add(CLOUD_C, [0, 0.25 - 1.2, 2.6])), [0, 34])} to={px([st.tip[0] - fingerGap(st.grip) / 2 - 0.06, st.tip[1] + 0.12, st.tip[2]])} />}
      {/* a web question and the robot's question, answered by one model */}
      {qaOn > 0.01 && (
        <div style={{ position: 'absolute', left: 120, right: 110, top: 540, fontFamily: FONT, opacity: qaOn * clamp01(stageOn), textShadow: `0 0 14px ${palette.ground}, 0 0 4px ${palette.ground}`, whiteSpace: 'nowrap' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 22, height: 46 }}>
            <span style={{ fontSize: 31, fontWeight: 460, fontStretch: '85%', color: palette.muted }}>{WEB_Q}</span>
            <span style={{ fontSize: 38, fontWeight: 580, color: palette.ink, opacity: clamp01(webA), textShadow: `0 0 ${14 + 30 * pulse}px rgba(238,241,247,${0.35 + 0.6 * pulse}), 0 0 4px ${palette.ground}` }}>A: 3</span>
          </div>
          <div style={{ marginTop: 18, fontSize: 30, fontWeight: 460, fontStretch: '76%', letterSpacing: '-0.002em', color: palette.muted }}>{ROBOT_Q}</div>
        </div>
      )}
      {/* labels, at most one at a time */}
      {labels.hook?.[0] && <Label text={labels.hook[0]} span={{ start: ev.ring.start, end: scene('hook').end }} t={t} swatch={{ color: palette.ember }} />}
      {labels.problem?.[0] && <Label text={labels.problem[0]} span={{ start: ev.glyph.start + 0.1, end: ev.words.start + 0.1 }} t={t} />}
      {labels.problem?.[1] && <Label text={labels.problem[1]} span={{ start: ev.words.start + 0.35, end: scene('core').start }} t={t} />}
      {labels.core?.[0] && <Label text={labels.core[0]} span={{ start: ev.axes.start + 0.1, end: ev.type.start }} t={t} accent={palette.tokens} />}
      {labels.core?.[1] && <Label text={labels.core[1]} span={{ start: ev.type.start + 0.05, end: ev.vocab.start + 0.25 }} t={t} />}
      {labels.core?.[2] && <Label text={labels.core[2]} span={{ start: ev.vocab.start + 0.3, end: ev.train.start }} t={t} />}
      {labels.core?.[3] && <Label text={labels.core[3]} span={{ start: ev.train.start + 0.05, end: scene('core').end }} t={t} />}
      {labels.implication?.[0] && <Label text={labels.implication[0]} span={{ start: ev.carry.start, end: ev.carry.end }} t={t} swatch={{ color: palette.ember }} />}
      {labels.implication?.[1] && <Label text={labels.implication[1]} span={{ start: ev.carry.end + 0.05, end: ev.loop.start + 0.5 }} t={t} swatch={{ color: palette.ink }} />}
      {props.chart && (
        <div style={{ position: 'absolute', inset: 0, transform: 'translateY(-150px)' }}>
          <Chart spec={props.chart} span={ev.chart} bars={ev.bars} t={t} accent={palette.tokens} />
          <ChartNote t={t} span={ev.chart} />
        </div>
      )}
      {props.poster && <PosterTitle />}
    </>,
  )
}

// ----- the action line ----------------------------------------------------------------------------
type Line = { tokens: number[]; prev: number[] | null; since: number; on: number; reveal: (i: number) => number; fly: (i: number) => { from: V2; u: number } | null }

/** What the line shows at time t: the latest action, the one before it, and how it arrived. */
function lineAt(t: number, ev: Record<string, Span>, sc: Scene, flyFrom: (V2 | null)[]): Line {
  const tok = (k: number) => sc.plan.steps[k - 1].tokens
  const none = () => 1
  const noFly = () => null
  if (t < ev.snap.end) {
    const on = 1 - ramp(t, ev.dissolve.start, ev.dissolve.end)
    return { tokens: tok(9), prev: null, since: 0, on, reveal: none, fly: noFly }
  }
  if (t < ev.chart.end) {
    if (t < ev.s2.start) {
      const fly = (i: number) => {
        const from = flyFrom[i]
        if (!from || i < 1 || i > 3) return null
        const u = clamp01((t - keyAt(ev, i) + 0.12) / 0.42)
        return u >= 1 ? null : { from, u }
      }
      const reveal = (i: number) => (i >= 1 && i <= 3 ? (t >= keyAt(ev, i) - 0.12 ? 1 : 0) : clamp01((t - keyAt(ev, i)) / 0.16))
      return { tokens: tok(1), prev: null, since: 0, on: 1, reveal, fly }
    }
    const k = t >= ev.s4.start ? 4 : t >= ev.s3.start ? 3 : 2
    return { tokens: tok(k), prev: tok(k - 1), since: ev[STEP_NAMES[k - 1]].start, on: 1, reveal: none, fly: noFly }
  }
  let k = 4
  for (let j = 5; j <= 9; j++) if (t >= ev[STEP_NAMES[j - 1]].start) k = j
  return { tokens: tok(k), prev: k > 4 ? tok(k - 1) : null, since: k > 4 ? ev[STEP_NAMES[k - 1]].start : 0, on: 1, reveal: none, fly: noFly }
}

const keyAt = (ev: Record<string, Span>, i: number) => ev.type.start + 0.12 * i
/** Slot i's number leaves its comb when its key sounds. */
function flyAway(t: number, ev: Record<string, Span>, i: number): number {
  return t < keyAt(ev, i) - 0.12 ? 1 : 0
}

const Numeral: React.FC<{ text: string; x: number; y: number; size: number; opacity: number; color?: string; glowing?: boolean }> = ({ text, x, y, size, opacity, color = palette.tokens, glowing = true }) =>
  opacity <= 0.01 ? null : (
    <div style={{ position: 'absolute', left: x - 70, top: y - size * 0.62, width: 140, textAlign: 'center', fontFamily: FONT, fontSize: size, fontWeight: glowing ? 560 : 460, fontStretch: '85%', fontVariantNumeric: 'tabular-nums', color, opacity, textShadow: glowing ? `0 0 16px ${color}88, 0 0 3px ${palette.ground}` : `0 0 10px ${palette.ground}` }}>{text}</div>
  )

const ActionLine: React.FC<{ line: Line; t: number; stage: number; fields: number }> = ({ line, t, stage, fields }) => {
  const o = line.on * stage
  if (o <= 0.01) return null
  return (
    <>
      {line.tokens.map((v, i) => {
        const rev = line.reveal(i)
        const changing = line.prev && line.prev[i] !== v
        const u = changing ? clamp01((t - line.since - 0.025 * i) / 0.16) : 1
        const rise = (1 - line.on) * 40 // the hook's dissolve lifts the line toward the cloud
        return (
          <React.Fragment key={i}>
            {changing && u < 1 && <Numeral text={String(line.prev![i])} x={slotX(i)} y={TOKEN_Y - 12 * u - rise} size={54} opacity={o * (1 - u)} />}
            {(() => {
              const fl = line.fly(i)
              if (fl) {
                const e = easeInOut(fl.u)
                return <Numeral text={String(v)} x={lerp(fl.from[0], slotX(i), e)} y={lerp(fl.from[1], TOKEN_Y, e) - Math.sin(Math.PI * e) * 40} size={lerp(i === 1 ? 50 : 38, 54, e)} opacity={o} />
              }
              return <Numeral text={String(v)} x={slotX(i)} y={TOKEN_Y + 12 * (1 - Math.min(u, rev)) - rise} size={54} opacity={o * u * rev} />
            })()}
            {fields > 0.01 && (
              <div style={{ position: 'absolute', left: slotX(i) - 53, top: TOKEN_Y + 30, width: 106, textAlign: 'center', fontFamily: FONT, fontSize: 23, fontWeight: 470, fontStretch: '80%', color: palette.muted, opacity: fields * stage * rev }}>
                {FIELDS[i]}
              </div>
            )}
          </React.Fragment>
        )
      })}
    </>
  )
}

const Words: React.FC<{ t: number; ev: Record<string, Span>; sc: Scene; from: V2; to: V2 }> = ({ t, ev, sc, from, to }) => {
  const span = ev.words
  const dur = span.end - span.start
  const widths = WORDS.map((w) => 30 + w.length * 22)
  const total = widths.reduce((a, b) => a + b, 0)
  let x0 = from[0] - total / 2
  return (
    <>
      {WORDS.map((wd, i) => {
        const cx = x0 + widths[i] / 2
        x0 += widths[i]
        const appear = clamp01((t - span.start - 0.09 * i) / 0.2)
        const fall = easeIn(clamp01((t - span.start - 0.42 * dur - 0.04 * i) / (0.58 * dur - 0.16)))
        const tx = lerp(cx, to[0] - (from[0] + total / 2 - cx), fall) // the row's right end lands at the gripper
        const ty = lerp(from[1], to[1], fall)
        const b = Math.max(0, t - ev.bounce.start)
        const w = sc.words[i]
        const x = tx + (b > 0 ? w.vx * 160 * b : 0)
        const y = ty + (b > 0 ? -w.vy * 120 * b + 900 * b * b : 0)
        const o = appear * (1 - clamp01(b / 0.55))
        if (o <= 0.01) return null
        return (
          <div key={i} style={{ position: 'absolute', left: x - 60, top: y - 26, width: 120, textAlign: 'center', fontFamily: FONT, fontSize: 44, fontWeight: 500, color: palette.ink, opacity: o, transform: `rotate(${b > 0 ? w.rot * b * 2 : 0}deg)`, textShadow: `0 0 14px ${palette.ground}` }}>
            {wd}
          </div>
        )
      })}
    </>
  )
}

const ChartNote: React.FC<{ t: number; span: Span }> = ({ t, span }) => {
  const o = Math.min(clamp01((t - span.start - 0.6) / 0.4), clamp01((span.end - t) / 0.35))
  if (o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, top: 1418, fontFamily: FONT, fontSize: 24, fontWeight: 440, color: palette.muted, opacity: o }}>
      10 instructions, 5 runs each, same conditions
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Motion,
    <br />
    written as words.
  </div>
)

export default Reel
