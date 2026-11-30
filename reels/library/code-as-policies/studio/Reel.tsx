/**
 * Code as Policies, composed in Remotion. Visual language: threads of light from code to world.
 * A code token that does something sends a fine string-art bundle down to what it means on the
 * table: get_pos (field cyan) to the block it finds, the written 0.1 (accent) to the offset,
 * put_first_on_second (ember) to the tool that carries the block.
 *   hook         the task already done, its two lines above it; rewind; how far is a bit? (ghost fan)
 *   problem      the sentence becomes a plan in words; two steps find a trained skill, one does not
 *   core         one of the prompt's examples; the model writes two lines; each part acts on the table;
 *                the camera tilts to compare the written 0.1 with the example's 0.3 on one ruler
 *   evidence     the drawing leaves; Table III
 *   implication  the threads re-form into the opening frame
 * Every time comes from out/props.json (measured narration); world and code are geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { FONT } from '@lineage/fonts'
import { Chart, type ChartSpec, Label } from '@lineage/overlays'
import { mix, palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React, { useMemo } from 'react'
import { Audio, staticFile } from 'remotion'
import { ANSWER, BLOCK, COMMENT, EXAMPLE, FAN, INSTRUCTION, OBJECTS, PLAN, PROMPT, START, TARGET, type V3, carryPath, cubeEdges, dense, lerp, lerp3, lerpCam, orbit, projector, rng } from './geometry'
import { COL, type Layers, arrow, at, block, bowl, crosshair, dashedSquare, grid, k3, layers, threads } from './draw'
import { Lines, Sprites } from './gl'
import { STYLEFRAMES } from './styleframes'
import { ACCENT, CODE, Code, type Placed, ROLE, Tag, find, measure, place, useFontsReady } from './type'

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

// ----- layout (pixels) ---------------------------------------------------------------------------
const X0 = 120
const PROMPT_Y = 432
const COMMENT_Y = 574
const ANSWER_Y = 628
const LEAD = 54
const SENTENCE_Y = 560
const PLAN_Y = 500
const PLAN_LEAD = 64
const SLOT_X = 850
const WORLD_CLIP: [number, number] = [1288, 1316] // the world fades out before the caption band (1346)

const mixCss = (a: string, b: string, u: number) => {
  const c = mix(a, b, u)
  return `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`
}
const win = (t: number, s: Span, fin = 0.3, fout = 0.3) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))
const DIM_Y = START[1] - 0.056 // the offset's dimension line runs just in front of the block row
const EX_Y = START[1] - 0.122 // the example's dimension line, one row nearer
const CODE_EDGE = ANSWER_Y + 2 * LEAD + 12 // threads leave from under the code block, below their token
const ARC = carryPath(START, TARGET, 0.11)
const APEX = ARC[30]

// ----- camera ------------------------------------------------------------------------------------
const camOpen = (az: number) => orbit(50, az, 1.45, [0, 0.03, 0], 1580, [540, 1085])
const CAM_PLAN = orbit(70, 0, 1.45, [-0.045, 0.0, 0], 1600, [540, 1060])

const Reel: React.FC<Props> = (props) => {
  const ready = useFontsReady()
  const live = useTime()
  const { events: ev, timing } = props
  const placed = useMemo(() => {
    if (!ready) return null
    const prompt = place(PROMPT, X0, PROMPT_Y, 40, { size: 28, weight: 430, stretch: 84 })
    const comment = place([COMMENT], X0, COMMENT_Y, LEAD, CODE)
    const answer = place(ANSWER, X0, ANSWER_Y, LEAD, CODE)
    const planW = PLAN.map((s) => measure(s, { size: 40, weight: 480, stretch: 90 }))
    return { prompt, comment, answer, planW }
  }, [ready])
  if (props.styleframe && STYLEFRAMES[props.styleframe]) {
    const S = STYLEFRAMES[props.styleframe]
    return <S />
  }
  const t = props.poster ? ev.compare.end - 0.2 : live
  const frame = (children: React.ReactNode) => (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {children}
    </Frame>
  )
  if (!placed) return frame(null)

  const T = Math.round(timing.duration * 30) / 30 // rendered length: periodic motion closes the loop
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const labels = props.labels ?? {}
  const core = scene('core')

  // ---- global envelopes ----
  // the drawing is gone before the reported-result tag and the chart appear, and returns only after the chart has gone
  const stage = clamp01(1 - ramp(t, ev.chart.start - 0.28, ev.chart.start) + ramp(t, ev.back.start, ev.back.end))
  const done = (s: Span, d = 0.5) => ramp(t, s.start, s.start + d, easeOut)
  // the policy's lines and threads: present at both ends of the reel, rebuilt in the core
  const opening = 1 - ramp(t, ev.dissolve.start, ev.dissolve.end) // 1 at frame 0, gone after the dissolve
  const inLoop = t >= ev.back.start
  const growG = inLoop ? ramp(t, ev.relight.start, ev.relight.start + 0.55, easeOut) : t >= core.start ? done(ev.perceive, 0.6) : opening
  const growN = inLoop ? ramp(t, ev.relight.start + 0.3, ev.relight.start + 0.85, easeOut) : t >= core.start ? done(ev.offset, 0.55) : opening
  const growU = inLoop ? ramp(t, ev.relight.start + 0.6, ev.relight.start + 1.15, easeOut) : t >= core.start ? done(ev.carry, 0.5) : opening
  const kG = t < core.start ? opening : 1
  const kN = kG
  const kU = kG

  // ---- camera: a slow periodic sway, and a tilt toward plan view while the numbers are compared ----
  const az = 1.6 * Math.sin((2 * Math.PI * t) / T)
  const tilt = ramp(t, ev.compare.start - 0.1, ev.compare.start + 0.8) * (1 - ramp(t, ev.carry.start + 0.15, ev.carry.end - 0.1))
  const cam = lerpCam(camOpen(az), CAM_PLAN, tilt)
  const P = projector(cam)
  const L: Layers = layers()

  // ---- block position ----
  let blockAt: V3 = [TARGET[0], TARGET[1], 0]
  let toolTip: V3 | null = null
  let toolK = 0
  const arcAt = (u: number): V3 => {
    const f = clamp01(u) * (ARC.length - 1)
    const i = Math.min(ARC.length - 2, Math.floor(f))
    return lerp3(ARC[i], ARC[i + 1], f - i)
  }
  if (t < core.start) {
    // rewind along the arc, back into its outline
    const u = ramp(t, ev.rewind.start, ev.rewind.end, easeInOut)
    const p = arcAt(1 - u)
    blockAt = [p[0], p[1], p[2] - BLOCK]
  } else if (t < ev.carry.start) {
    blockAt = [START[0], START[1], 0]
  } else if (t < ev.chart.start) {
    const c = clamp01((t - ev.carry.start) / Math.max(0.01, ev.carry.end - ev.carry.start))
    const H = 0.33
    if (c < 0.22) {
      const d = easeInOut(c / 0.22)
      toolTip = [START[0], START[1], lerp(H, BLOCK, d)]
      blockAt = [START[0], START[1], 0]
    } else if (c < 0.82) {
      const p = arcAt(easeInOut((c - 0.22) / 0.6))
      toolTip = p
      blockAt = [p[0], p[1], p[2] - BLOCK]
    } else {
      blockAt = [TARGET[0], TARGET[1], 0]
      toolTip = [TARGET[0], TARGET[1], BLOCK]
    }
    const after = Math.max(0, t - ev.carry.end)
    if (after > 0) toolTip = [TARGET[0], TARGET[1], lerp(BLOCK, H, easeInOut(clamp01(after / 0.55)))]
    toolK = ramp(t, ev.carry.start - 0.1, ev.carry.start + 0.25) * (1 - ramp(t, ev.carry.end + 0.15, ev.carry.end + 0.55))
  }

  // ---- the table and its objects ----
  grid(L, P, 1)
  OBJECTS.slice(1).forEach((o) => {
    const c = o.hue === 'red' ? COL.red : COL.blue
    if (o.kind === 'bowl') bowl(L, P, o.at, c, 0.72, 2, o.name)
    else block(L, P, o.at, c, 0.68, 0, 2, o.name)
  })

  // ghost destinations: every distance 'a bit' could mean
  const fanIn = (i: number) => ramp(t, ev.fan.start + 0.1 * i, ev.fan.start + 0.1 * i + 0.3)
  const collapse = ramp(t, ev.offset.start + 0.1, ev.offset.end, easeInOut)
  const fanLevel = t < ev.plan.start ? 1 : t < core.start ? lerp(1, 0.45, ramp(t, ev.plan.start, ev.plan.end)) : 0.45
  const flick = rng(7)
  const phases = FAN.map(() => flick.next() * 6.28)
  FAN.forEach((d, i) => {
    if (t < ev.fan.start || t >= ev.chart.start) return
    const x = lerp(START[0] + d, TARGET[0], collapse)
    const shimmer = 0.7 + 0.3 * Math.sin(5 * t + phases[i])
    const k = fanIn(i) * fanLevel * shimmer * (1 - collapse) * 0.5 * (1 - i / (FAN.length + 3))
    if (k > 0.005) cubeEdges([x, START[1]], BLOCK).forEach((e, ei) => L.segs.poly(dense(e, 0.006).map((p) => at(P, p, 0.9)), () => k3(COL.noise, k * (ei === 1 ? 1 : 0.55))))
  })
  // the target the code computed, until the block lands on it
  const tgtK = collapse * (1 - ramp(t, ev.place.start, ev.place.end)) * (t < ev.chart.start ? 1 : 0)
  dashedSquare(L, P, TARGET, COL.accent, 0.9 * tgtK, 0.006, BLOCK, 1)

  // where the block was
  const startOutline = t < core.start ? opening : t < ev.carry.start ? 0 : ramp(t, ev.carry.start + 0.4, ev.carry.end)
  dashedSquare(L, P, START, COL.ink, 0.45 * startOutline * (t < ev.chart.start || inLoop ? 1 : 0))

  // the carry arc: drawn behind the tool, faint once the block has landed
  const arcK = t < core.start ? 0.5 * opening : inLoop ? 0.5 * growU : t >= ev.carry.start ? 1 : 0
  if (arcK > 0.01) {
    const drawn = t >= ev.carry.start && t < ev.chart.start ? clamp01((t - ev.carry.start - 0.22 * (ev.carry.end - ev.carry.start)) / (0.6 * (ev.carry.end - ev.carry.start))) : 1
    const settled = t >= ev.carry.start && t < ev.chart.start ? lerp(1, 0.5, ramp(t, ev.place.start, ev.place.end + 0.6)) : 1
    const n = Math.max(2, Math.round(ARC.length * drawn))
    L.segs.poly(ARC.slice(0, n).map((p) => at(P, p, 8)), (u) => k3(COL.ember, arcK * settled * 0.9 * Math.sin(Math.PI * (u * (n - 1)) / (ARC.length - 1)) ** 0.4))
  }

  // the red block
  block(L, P, [blockAt[0], blockAt[1]], COL.red, 1, blockAt[2], blockAt[2] > 0.001 ? 7 : 3, 'red')
  if (t >= ev.rewind.start && t < ev.rewind.end) {
    // a faint trail while the task rewinds
    const u = ramp(t, ev.rewind.start, ev.rewind.end, easeInOut)
    const trail: V3[] = []
    for (let s = Math.max(0, u - 0.35); s <= u; s += 0.02) trail.push(arcAt(1 - s))
    L.segs.poly(trail.map((p) => at(P, p, 8)), (v) => k3(COL.red, 0.35 * v))
  }

  // the suction tool of put_first_on_second
  if (toolTip && toolK > 0.01) {
    const ring = Array.from({ length: 41 }, (_, i) => [toolTip![0] + 0.015 * Math.cos((i / 40) * 2 * Math.PI), toolTip![1] + 0.015 * Math.sin((i / 40) * 2 * Math.PI), toolTip![2] + 0.002] as V3)
    L.segs.poly(ring.map((p) => at(P, p, 9.5)), () => k3(COL.ink, 0.85 * toolK))
    const flange = ring.map((p) => [p[0] + (p[0] - toolTip![0]) * 0.6, p[1] + (p[1] - toolTip![1]) * 0.6, toolTip![2] + 0.03] as V3)
    L.segs.poly(flange.map((p) => at(P, p, 9.5)), () => k3(COL.ink, 0.5 * toolK))
    L.segs.poly([[toolTip[0], toolTip[1], toolTip[2] + 0.03], [toolTip[0], toolTip[1], 0.3]].map((p) => at(P, p as V3, 9.5)), (u) => k3(COL.ink, 0.75 * toolK * (1 - u) ** 1.5))
  }

  // what get_pos returns: a crosshair on the block's position
  const crossK = t < core.start ? 0.9 * opening : inLoop ? 0.9 * growG : t < ev.chart.start ? ramp(t, ev.lock.start - 0.15, ev.lock.end) : 0
  const lockFlash = t >= ev.lock.start && t < ev.chart.start ? Math.max(0, 1 - (t - ev.lock.start) / 0.5) : 0
  crosshair(L, P, START, COL.field, crossK * (1 + 0.8 * lockFlash), 0.045 + 0.03 * lockFlash)

  // the written offset as a dimension line, one grid cell
  const dimK = t < core.start ? opening : inLoop ? growN : t < ev.chart.start ? ramp(t, ev.offset.start, ev.offset.start + 0.2) : 0
  const dimU = t < core.start || inLoop ? 1 : ramp(t, ev.offset.start, ev.offset.start + 0.7, easeOut)
  if (dimK > 0.01) {
    arrow(L, P, [START[0], DIM_Y], [TARGET[0], DIM_Y], COL.accent, dimK, dimU)
    for (const x of [START[0], TARGET[0]]) L.segs.poly([[x, DIM_Y - 0.012, 0.002], [x, START[1] - BLOCK / 2 - 0.004, 0.002]].map((p) => at(P, p as V3, 6)), () => k3(COL.accent, 0.55 * dimK))
  }
  // the example's offset, on the same ruler
  const exK = win(t, { start: ev.compare.start, end: ev.carry.start + 0.5 }, 0.45, 0.5)
  if (exK > 0.01) {
    const u = ramp(t, ev.compare.start + 0.15, ev.compare.start + 0.85, easeOut)
    arrow(L, P, [START[0], EX_Y], [START[0] + EXAMPLE[0], EX_Y], COL.muted, 0.85 * exK, u)
    for (const x of [START[0], START[0] + EXAMPLE[0]]) L.segs.poly([[x, EX_Y - 0.012, 0.002], [x, EX_Y + 0.012, 0.002]].map((p) => at(P, p as V3, 6)), () => k3(COL.muted, 0.6 * exK * u))
  }

  // ---- threads from code tokens to the table ----
  const tok = (ps: Placed[], k: string) => find(ps, k)!
  const span = (p: Placed, half = 12, along = 0.5) => {
    const c = p.x + p.w * along
    const h = Math.min(half, p.w / 2 - 4)
    return { x0: c - h, x1: c + h, y: CODE_EDGE }
  }
  const px = (p: V3): [number, number] => {
    const q = P(p)
    return [q[0], q[1]]
  }
  const answerOn = (t < core.start ? opening : 1) * stage
  threads(L, span(tok(placed.answer, 'getpos')), px([START[0], START[1], 0.002]), COL.field, kG * answerOn, growG, 44, 15, 1)
  threads(L, span(tok(placed.answer, 'num'), 8), px([(START[0] + TARGET[0]) / 2, DIM_Y, 0.002]), COL.accent, kN * answerOn * 1.1, growN, 36, 11, 2)
  const uTarget: V3 = toolTip && t < ev.chart.start && t >= ev.carry.start ? lerp3([toolTip[0], toolTip[1], toolTip[2] + 0.12], APEX, ramp(t, ev.carry.end + 0.05, ev.carry.end + 0.6)) : APEX
  threads(L, span(tok(placed.answer, 'put'), 16, 0.82), px(uTarget), COL.ember, kU * answerOn, growU, 52, 18, 3)

  // ---- the problem: a plan in words, and the skills its steps reach for ----
  const planOn = win(t, { start: ev.plan.start, end: ev.prompt.start + 0.35 }, 0.35, 0.4) * stage
  const reach = ramp(t, ev.reach.start, ev.reach.end, easeOut)
  const fray = clamp01((t - ev.fray.start) / 0.9)
  const slotY = (i: number) => PLAN_Y + i * PLAN_LEAD + 27
  if (planOn > 0.01) {
    PLAN.forEach((_, i) => {
      const x0 = X0 + 52 + placed.planW[i] + 22
      const x1 = SLOT_X - 26
      const y = slotY(i)
      const lit = i !== 1
      const u = clamp01(reach * 1.25 - i * 0.12)
      const reachX = lerp(x0, i === 1 ? x1 : x1, u)
      if (lit) {
        L.segs.poly(Array.from({ length: 24 }, (_, j) => [lerp(x0, reachX, j / 23), y, 15] as V3), () => k3(COL.ember, planOn * (0.35 + 0.65 * (u >= 1 ? 1 : 0.4))))
        if (u >= 1) L.pts.add([SLOT_X, y, 16], k3(COL.ember, 1.3 * planOn), 18)
      } else {
        // the middle step reaches an empty slot, wavers, and frays
        const n = 40
        for (let j = 0; j < n; j++) {
          const v = j / (n - 1)
          const xx = lerp(x0, reachX, v)
          const wob = Math.sin(18 * v + 9 * t) * 3 * fray * v
          const drop = fray * v * v * 26
          const gone = fray > 0 && v > 1 - fray * 0.9 ? 1 - clamp01((v - (1 - fray * 0.9)) / 0.08) : 1
          if (j > 0) {
            const vp = (j - 1) / (n - 1)
            const prev: V3 = [lerp(x0, reachX, vp), y + Math.sin(18 * vp + 9 * t) * 3 * fray * vp + fray * vp * vp * 26, 15]
            L.segs.seg(prev, [xx, y + wob + drop, 15], k3(COL.muted, 0.75 * planOn * gone))
          }
        }
        const sparks = rng(19)
        for (let s = 0; s < 26 && fray > 0; s++) {
          const v = 0.55 + 0.45 * sparks.next()
          const xx = lerp(x0, x1, v) + sparks.gauss() * 6
          const yy = y + v * v * 26 * fray + fray * (20 + 60 * sparks.next())
          L.pts.add([xx, yy, 16], k3(COL.muted, 0.7 * planOn * (1 - fray) * (v > 1 - fray ? 1 : 0)), 3)
        }
        // the empty, dashed slot
        const r = 16
        for (let a = 0; a < 24; a += 2) {
          const a0 = (a / 24) * 2 * Math.PI
          const a1 = ((a + 1) / 24) * 2 * Math.PI
          L.segs.seg([SLOT_X + r * Math.cos(a0), y + r * Math.sin(a0), 15], [SLOT_X + r * Math.cos(a1), y + r * Math.sin(a1), 15], k3(COL.muted, 0.8 * planOn * ramp(t, ev.reach.start, ev.reach.start + 0.4)))
        }
      }
    })
  }

  L.segs.clipBelow(...WORLD_CLIP)
  L.pts.clipBelow(...WORLD_CLIP)

  // ---- typography ----
  const writeR = clamp01((t - ev.write.start) / Math.max(0.01, ev.write.end - ev.write.start))
  const totalChars = placed.answer.reduce((a, p) => a + p.tok.t.length, 0)
  const before = (p: Placed) => {
    let n = 0
    for (const q of placed.answer) {
      if (q === p) break
      n += q.tok.t.length
    }
    return n
  }
  const pulse = (s: Span, d = 0.8) => (t >= s.start ? Math.max(0, 1 - (t - s.start) / d) : 0)
  const steady = 0.35
  const glowOf = (key: string | undefined): number => {
    if (!key || !['getpos', 'num', 'put'].includes(key)) return 0
    if (t < core.start) return steady * opening
    if (inLoop) {
      const off = key === 'getpos' ? 0 : key === 'num' ? 0.3 : key === 'put' ? 0.6 : -1
      if (off < 0) return 0
      const s = ev.relight.start + off
      return t < s ? 0 : steady + (1 - steady) * Math.max(0, 1 - (t - s) / 0.7)
    }
    if (key === 'getpos') return t < ev.perceive.start ? 0 : t < ev.offset.start ? 1 : steady
    if (key === 'num') return t < ev.offset.start ? 0 : t < ev.carry.start ? 1 : steady
    if (key === 'put') return t < ev.carry.start ? 0 : t < ev.place.end ? 1 : steady
    return 0
  }
  const firedAt: Record<string, number> = { getpos: ev.perceive.start, num: ev.offset.start, put: ev.carry.start }
  const fired = (key: string) => (t < core.start ? opening : inLoop ? Math.min(1, 3 * (key === 'getpos' ? growG : key === 'num' ? growN : growU)) : ramp(t, firedAt[key], firedAt[key] + 0.25))
  const answerLook = (p: Placed) => {
    const k = p.tok.key
    const reveal = t < core.start || inLoop ? 1 : clamp01((writeR * totalChars - before(p)) / p.tok.t.length)
    const role = ROLE[p.tok.role]
    const color = k && k in firedAt ? mixCss(palette.ink, role, fired(k)) : p.tok.role === 'perception' || p.tok.role === 'control' || p.tok.role === 'number' ? palette.ink : undefined
    return { o: answerOn, glow: glowOf(k), reveal, color }
  }
  const commentO = (t < core.start ? 1 - ramp(t, ev.dissolve.start, ev.dissolve.start + 0.4) : inLoop ? 1 : ramp(t, ev.prompt.start + 0.3, ev.prompt.end + 0.3)) * stage
  const promptO = win(t, { start: ev.prompt.start, end: ev.carry.end + 0.2 }, 0.5, 0.6) * stage
  const sentenceO = win(t, { start: ev.dissolve.start + 0.45, end: ev.plan.start + 0.35 }, 0.45, 0.35) * stage
  const cursor = t >= ev.write.start && t < ev.write.end + 0.4 && Math.floor(t * 3.2) % 2 === 0

  return frame(
    <>
      <div style={{ position: 'absolute', inset: 0, opacity: stage }}>
        <FlatStage bloom={1.0} threshold={0.2}>
          {L.fills}
          <Lines buf={L.segs} cap={70000} />
          <Sprites buf={L.pts} cap={4000} />
        </FlatStage>
      </div>
      {/* the human's sentence (hook) */}
      {sentenceO > 0.01 && (
        <div style={{ position: 'absolute', left: X0, right: 120, top: SENTENCE_Y, fontFamily: FONT, fontSize: 46, fontWeight: 520, fontStretch: '92%', color: palette.ink, opacity: sentenceO, transform: `translateY(${(1 - ramp(t, ev.dissolve.start + 0.45, ev.dissolve.end)) * 10}px)`, textShadow: `0 0 14px ${palette.ground}` }}>
          {INSTRUCTION}
        </div>
      )}
      {/* the plan in words (problem) */}
      {planOn > 0.01 &&
        PLAN.map((s, i) => {
          const o = planOn * ramp(t, ev.plan.start + 0.12 * i, ev.plan.start + 0.12 * i + 0.4)
          const failed = i === 1 ? ramp(t, ev.fray.start, ev.fray.start + 0.4) : 0
          return (
            <React.Fragment key={i}>
              <div style={{ position: 'absolute', left: X0, top: PLAN_Y + i * PLAN_LEAD, fontFamily: FONT, fontSize: 40, fontWeight: 480, fontStretch: '90%', color: palette.muted, opacity: o }}>{i + 1}</div>
              <div style={{ position: 'absolute', left: X0 + 52, top: PLAN_Y + i * PLAN_LEAD, fontFamily: FONT, fontSize: 40, fontWeight: 480, fontStretch: '90%', color: failed > 0 ? palette.muted : palette.ink, opacity: o * (1 - 0.35 * failed), whiteSpace: 'pre' }}>{s}</div>
              {i !== 1 && <Tag text={i === 0 ? 'pick-up skill' : 'place skill'} x={SLOT_X + 24} y={slotY(i) - 17} color={palette.ember} o={o * clamp01(reach * 1.25 - i * 0.12 - 0.85) / 0.15} />}
            </React.Fragment>
          )
        })}
      {/* the prompt, the instruction as a comment, the written answer */}
      <Code placed={placed.prompt} look={(p) => ({ o: promptO * (p.tok.key === 'ex' ? 0.5 + 0.5 * exK : 0.5), glow: p.tok.key === 'ex' ? 0.6 * exK : 0, color: p.tok.key === 'ex' ? mixCss(palette.muted, palette.ink, exK) : palette.muted })} />
      <Code placed={placed.comment} look={() => ({ o: 0.92 * commentO, color: palette.ink })} />
      <Code placed={placed.answer} look={answerLook} />
      {cursor && <Cursor placed={placed.answer} reveal={writeR * totalChars} />}
      {/* fired tokens are underlined in their colour; their threads leave from under the code */}
      {(['getpos', 'num', 'put'] as const).map((k) => {
        const p = find(placed.answer, k)!
        const o = fired(k) * answerOn * Math.min(1, 3 * (k === 'getpos' ? growG : k === 'num' ? growN : growU))
        if (o <= 0.01) return null
        const c = ROLE[p.tok.role]
        return <div key={k} style={{ position: 'absolute', left: p.x + 2, top: p.y + p.s.size * 1.16, width: p.w - 4, height: 3, background: c, opacity: o, boxShadow: `0 0 10px ${c}` }} />
      })}
      {/* tags on the drawing */}
      <Tag text="red block" x={px([START[0], START[1], 0])[0] - 150} y={px([START[0], START[1], 0])[1] - 20} color={palette.object} o={win(t, { start: ev.lock.start - 0.1, end: ev.offset.end }, 0.25, 0.4) * stage} />
      <Tag text="0.1" x={px([(START[0] + TARGET[0]) / 2, DIM_Y, 0])[0]} y={px([0, DIM_Y, 0])[1] + 6} color={ACCENT} align="center" size={30} weight={600} o={dimK * stage * (t < core.start ? opening : inLoop ? growN : ramp(t, ev.offset.start + 0.4, ev.offset.start + 0.8))} />
      <Tag text="0.3" x={px([START[0] + EXAMPLE[0] / 2, EX_Y, 0])[0]} y={px([0, EX_Y, 0])[1] + 6} color={palette.muted} align="center" size={30} weight={560} o={exK * stage * ramp(t, ev.compare.start + 0.5, ev.compare.start + 0.9)} />
      {/* labels, one at a time */}
      {labels.problem?.[0] && <Label text={labels.problem[0]} span={{ start: ev.plan.start + 0.1, end: ev.fray.start }} t={t} />}
      {labels.problem?.[1] && <Label text={labels.problem[1]} span={{ start: ev.fray.start + 0.05, end: core.start + 0.1 }} t={t} />}
      {labels.core?.[0] && <Label text={labels.core[0]} span={{ start: ev.prompt.start + 0.3, end: ev.write.start }} t={t} />}
      {labels.core?.[1] && <Label text={labels.core[1]} span={{ start: ev.write.start + 0.05, end: ev.perceive.start }} t={t} progress={writeR} accent={ACCENT} />}
      {labels.core?.[2] && <Label text={labels.core[2]} span={{ start: ev.perceive.start + 0.05, end: ev.offset.start }} t={t} swatch={{ color: palette.field }} />}
      {labels.core?.[3] && <Label text={labels.core[3]} span={{ start: ev.compare.start + 0.3, end: ev.carry.start }} t={t} />}
      {labels.core?.[4] && <Label text={labels.core[4]} span={{ start: ev.carry.start + 0.05, end: core.end }} t={t} swatch={{ color: palette.ember }} />}
      {props.chart && (
        <div style={{ position: 'absolute', inset: 0, transform: 'translateY(-120px)' }}>
          <Chart spec={props.chart} span={ev.chart} bars={ev.bars} t={t} accent={ACCENT} />
          <ChartNote t={t} span={ev.chart} />
        </div>
      )}
      {props.poster && <PosterTitle />}
    </>,
  )
}

/** A thin caret after the last typed character. */
const Cursor: React.FC<{ placed: Placed[]; reveal: number }> = ({ placed, reveal }) => {
  let n = 0
  for (const p of placed) {
    const len = p.tok.t.length
    if (reveal <= n + len) {
      const part = Math.max(0, Math.floor(reveal - n))
      const x = p.x + measure(p.tok.t.slice(0, part), p.s)
      return <div style={{ position: 'absolute', left: x + 2, top: p.y + 6, width: 3, height: p.s.size * 1.05, background: ACCENT, opacity: 0.9 }} />
    }
    n += len
  }
  const last = placed[placed.length - 1]
  return <div style={{ position: 'absolute', left: last.x + last.w + 2, top: last.y + 6, width: 3, height: last.s.size * 1.05, background: ACCENT, opacity: 0.9 }} />
}

const ChartNote: React.FC<{ t: number; span: Span }> = ({ t, span }) => {
  const o = Math.min(clamp01((t - span.start - 0.9) / 0.4), clamp01((span.end - t) / 0.35))
  if (o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: 120, right: 120, top: 1262, fontFamily: FONT, fontSize: 25, lineHeight: 1.35, fontWeight: 440, color: palette.muted, opacity: o }}>
      Unseen: not in the prompt or the training data. 50 trials per task. On seen tasks, CLIPort reached 79%.
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    A bit to the right,
    <br />
    written as code.
  </div>
)

export default Reel
