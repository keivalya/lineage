/**
 * ACT, composed in Remotion. Visual language: decisions as light.
 *   hook         a peg at the start of a corridor of demonstrations; it decides one step at a time
 *   problem      a spray of single-step rollouts: small errors compound and leave the demonstrations
 *   core         one decision launches a chunk of 100 actions; four decisions reach the hole, and the
 *                bundle of chunked rollouts stays tight. Then a chunk at every step: the overlapping
 *                chunks run ahead of the peg and their weighted average is the calm executed path
 *   evidence     the drawing leaves; Fig. 8a as columns
 *   implication  every chunk of the run blooms as string art, then rewinds into the peg: the opening frame
 * Every time comes from out/props.json (measured narration); geometry and the toy rollouts are geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { type ChartSpec, Label } from '@lineage/overlays'
import { mix, palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import * as THREE from 'three'
import { CHUNK, ENSEMBLE, SEAT, START, STEPS, type V3, chunkPoints, chunked, demos, ensemble, exitStep, lerp3, pickChunked, pickSingle, singleStep, width } from './geometry'
import { Columns, Counter, Lens } from './hud'
import { Block, Dots, Grid, LineField, Peg, Ribbon, Ring, Rig, type Rgb } from './parts'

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

const C = {
  demo: palette.field,
  single: palette.ink,
  drift: palette.ember,
  chunk: palette.regression, // ACT's action family on the site: regression
  calm: '#C8F7E6',
  object: palette.object,
}
const FAN = 64
const BUNDLE = 64

// ----- precomputed world (deterministic, built once) ----------------------------------------------
type Line = { pts: V3[]; steps: number[] }
function decimate(points: V3[], first: number, every = 2): Line {
  const pts: V3[] = []
  const steps: number[] = []
  for (let m = 0; m < points.length; m += every) {
    pts.push(points[m])
    steps.push(first + m)
  }
  if ((points.length - 1) % every !== 0) {
    pts.push(points[points.length - 1])
    steps.push(first + points.length - 1)
  }
  return { pts, steps }
}

function build() {
  const demoLines = demos(72).map((l) => decimate(l, 0))
  const single = singleStep(pickSingle())
  const exit = exitStep(single.dev)
  const contact = single.contact ?? STEPS
  const offOf = (dev: [number, number], i: number) => clamp01((Math.hypot(dev[0], dev[1]) / Math.max(0.12, width(i)) - 0.8) / 0.9)
  const singleColors = new Float32Array((STEPS + 1) * 3)
  single.dev.forEach((d, i) => singleColors.set(mix(C.single, C.drift, offOf(d, i)), i * 3))
  const fan: (Line & { contact: number; dev: number[] })[] = []
  for (let s = 1000; fan.length < FAN; s++) {
    const r = singleStep(s)
    const l = decimate(r.path, 0)
    fan.push({ ...l, contact: r.contact ?? STEPS, dev: l.steps.map((k) => Math.hypot(r.dev[k][0], r.dev[k][1]) / Math.max(0.12, width(k))) })
  }
  const chunk = chunked(pickChunked())
  const chunkSegs = [0, 1, 2, 3].map((j) => chunk.path.slice(j * CHUNK, j * CHUNK + CHUNK + 1))
  const bundle: Line[] = []
  for (let s = 2000; bundle.length < BUNDLE; s++) bundle.push(decimate(chunked(s).path, 0))
  const ens = ensemble(7)
  const live = ens.chunks.filter((c) => c.i % 2 === 0 && c.i < STEPS).map((c) => ({ i: c.i, ...decimate(chunkPoints(c), c.i) }))
  const first = chunkPoints(ens.chunks[0])
  const full = ens.chunks.filter((c) => c.i < STEPS).map((c) => ({ i: c.i, ...decimate(chunkPoints(c), c.i) }))
  return { demoLines, single, exit, contact, singleColors, fan, chunk, chunkSegs, bundle, ens, live, full, first }
}
let cache: ReturnType<typeof build> | null = null
const world = () => (cache ??= build())

const pathAt = (path: V3[], f: number): V3 => {
  const x = Math.max(0, Math.min(path.length - 1, f))
  const i = Math.min(path.length - 2, Math.floor(x))
  return lerp3(path[i], path[i + 1], x - i)
}
const scaleRgb = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const BLACK: Rgb = [0, 0, 0]
const rgb = (hex: string) => mix(hex, hex, 0)

// ----- camera ------------------------------------------------------------------------------------------
type Pose = { az: number; el: number; dist: number; tx: number; ty: number }
const K0: Pose = { az: -0.36, el: 0.3, dist: 21.5, tx: 0.3, ty: 2.15 }
function poseAt(t: number, keys: [number, Pose][]): { pos: V3; target: V3 } {
  let p = keys[0][1]
  for (let k = 0; k < keys.length - 1; k++) {
    const [t0, a] = keys[k]
    const [t1, b] = keys[k + 1]
    if (t >= t0 && t <= t1) {
      const u = easeInOut(clamp01((t - t0) / Math.max(1e-3, t1 - t0)))
      p = { az: a.az + (b.az - a.az) * u, el: a.el + (b.el - a.el) * u, dist: a.dist + (b.dist - a.dist) * u, tx: a.tx + (b.tx - a.tx) * u, ty: a.ty + (b.ty - a.ty) * u }
      break
    }
    if (t > t1) p = b
  }
  const target: V3 = [p.tx, p.ty, 0]
  return { pos: [p.tx + p.dist * Math.sin(p.az) * Math.cos(p.el), p.ty + p.dist * Math.sin(p.el), p.dist * Math.cos(p.az) * Math.cos(p.el)], target }
}

/** Screen position (px) of a world point under the stage camera (same fov, view offset as the Rig). */
const projector = new THREE.PerspectiveCamera(32, 1080 / 1920, 0.1, 400)
function project(p: V3, cam: { pos: V3; target: V3 }, lift: number): [number, number] {
  projector.position.set(cam.pos[0], cam.pos[1], cam.pos[2])
  projector.up.set(0, 1, 0)
  projector.lookAt(cam.target[0], cam.target[1], cam.target[2])
  projector.setViewOffset(1080, 1920, 0, lift, 1080, 1920)
  projector.updateProjectionMatrix()
  projector.updateMatrixWorld()
  const v = new THREE.Vector3(p[0], p[1], p[2]).project(projector)
  return [((v.x + 1) / 2) * 1080, ((1 - v.y) / 2) * 1920]
}
const LIFT = 92

// ----- the reel ------------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  const E = props.events
  const live = useTime()
  const t = props.poster ? E.bloom.end - 0.15 : live
  const W = world()
  const L = props.labels
  const scene = (id: string) => props.timing.scenes.find((s) => s.id === id)!

  // ---- single-step run: steps 0..exit before `drift`, exit..contact before `miss` ----
  const singleIdx = (() => {
    if (t <= E.step.start) return 0
    if (t <= E.drift.start) return (W.exit * (t - E.step.start)) / (E.drift.start - E.step.start)
    if (t <= E.miss.start) return W.exit + ((W.contact - W.exit) * (t - E.drift.start)) / (E.miss.start - E.drift.start)
    return Math.min(STEPS, W.contact + ((STEPS - W.contact) * (t - E.miss.start)) / 0.35)
  })()

  // ---- chunked run: four decisions, the peg executes each chunk after it appears ----
  const cs = [E.c1, E.c2, E.c3, E.c4]
  const burst = cs.map((c) => easeOut(clamp01((t - c.start) / 0.32)))
  const travel: Span[] = [
    { start: E.c1.start + 0.55, end: E.c2.start },
    { start: E.c2.start + 0.14, end: E.c3.start },
    { start: E.c3.start + 0.14, end: E.c4.start },
    { start: E.c4.start + 0.14, end: E.seat1.start },
  ]
  const chunkIdx = travel.reduce((acc, s, j) => (t >= s.start ? j * CHUNK + CHUNK * clamp01((t - s.start) / (s.end - s.start)) : acc), 0)
  const fired = cs.filter((c) => t >= c.start).length
  const lastFired = fired - 1
  const reveal = lastFired < 0 ? -1 : lastFired * CHUNK + CHUNK * burst[lastFired]

  // ---- ensemble run ----
  const ensIdx = STEPS * clamp01((t - E.ens.start) / (E.ens.end - E.ens.start))
  const birth = (i: number) => E.ens.start + (i / STEPS) * (E.ens.end - E.ens.start)

  // ---- loop: the peg rewinds along the executed path ----
  const loopU = easeInOut(clamp01((t - E.loop.start) / (E.loop.end - E.loop.start)))
  const loopIdx = STEPS * (1 - loopU)
  const homeU = easeInOut(clamp01((t - E.home.start) / (E.home.end - E.home.start)))

  // ---- where the peg is ----
  const r1 = easeInOut(clamp01((t - E.rewind1.start) / (E.rewind1.end - E.rewind1.start)))
  const r2 = easeInOut(clamp01((t - E.rewind2.start) / (E.rewind2.end - E.rewind2.start)))
  let peg: V3 = START
  let count = 0
  if (t < E.rewind1.start) {
    peg = pathAt(W.single.path, singleIdx)
    count = Math.floor(singleIdx)
  } else if (t < E.rewind1.end) {
    peg = pathAt(W.single.path, W.contact * (1 - r1))
    count = Math.round(STEPS * (1 - r1))
  } else if (t < E.rewind2.start) {
    peg = pathAt(W.chunk.path, chunkIdx)
    count = fired
  } else if (t < E.rewind2.end) {
    peg = pathAt(W.chunk.path, STEPS * (1 - r2))
    count = Math.round(4 * (1 - r2))
  } else if (t < E.back.start) {
    peg = pathAt(W.ens.path, ensIdx)
    count = Math.floor(ensIdx)
  } else if (t < E.loop.start) {
    peg = SEAT
    count = STEPS
  } else if (t < E.loop.end) {
    peg = pathAt(W.ens.path, loopIdx)
    count = Math.round(loopIdx)
  }

  // ---- phase weights ----
  // the drawing is fully gone before the reported result fades in (Columns starts at chart.start + 0.25)
  const stage = 1 - ramp(t, E.chart.start - 0.15, E.chart.start + 0.2) + ramp(t, E.back.start, E.back.end)
  const demoGain = 1 - 0.4 * ramp(t, E.rewind1.start, E.rewind1.end) - 0.3 * ramp(t, E.rewind2.start, E.rewind2.end) + 0.3 * ramp(t, E.back.start, E.back.end) + 0.4 * ramp(t, E.loop.start, E.loop.end)
  const away2 = 1 - ramp(t, E.rewind2.start, E.rewind2.end)
  const fanGain = ramp(t, E.step.start + 2.2, E.step.start + 3.2) * (1 - 0.6 * ramp(t, E.rewind1.start, E.rewind1.end)) * away2
  const ghost = 1 - 0.72 * ramp(t, E.rewind1.start, E.rewind1.end)
  const missFlash = t >= E.miss.start ? Math.max(0, 1 - (t - E.miss.start) / 0.6) : 0
  const seatFlash = [E.seat1, E.seat2].reduce((a, s) => Math.max(a, t >= s.start ? Math.max(0, 1 - (t - s.start) / 0.7) : 0), 0)
  const bundleGain = ramp(t, E.c1.start, E.c1.start + 0.3) * away2
  const inEns = t >= E.rewind2.end && t < E.chart.start
  const bloomFront = 1.3 * STEPS * ramp(t, E.bloom.start, E.bloom.start + 1.25, easeOut)
  const bloomGain = ramp(t, E.bloom.start, E.bloom.start + 0.5) * (t >= E.back.start ? 1 : 0)
  const pop = cs.reduce((a, c) => Math.max(a, t >= c.start ? Math.max(0, 1 - (t - c.start) / 0.35) : 0), 0) * (t < E.rewind2.start ? 1 : 0)

  // ---- colour functions (premultiplied, additive) ----
  const demoRgb = rgb(C.demo)
  const demoColor = (li: number, p: number): Rgb => {
    const k = W.demoLines[li].steps[p]
    return scaleRgb(demoRgb, 0.075 * demoGain * (0.35 + 0.65 * Math.min(1, width(k) / 0.2)))
  }
  const driftRgb = rgb(C.drift)
  const fanColor = (li: number, p: number): Rgb => {
    const f = W.fan[li]
    if (fanGain <= 0 || f.steps[p] > singleIdx) return BLACK
    const heat = clamp01((f.dev[p] - 0.6) / 2.5)
    const high = 1 - clamp01((f.pts[p][1] - 4.35) / 0.5) // keep the spray below the header
    return scaleRgb(driftRgb, fanGain * high * (0.012 + 0.15 * heat))
  }
  const chunkRgb = rgb(C.chunk)
  const bundleColor = (li: number, p: number): Rgb => {
    if (bundleGain <= 0 || W.bundle[li].steps[p] > reveal) return BLACK
    return scaleRgb(chunkRgb, 0.045 * bundleGain)
  }
  const liveColor = (li: number, p: number): Rgb => {
    if (!inEns) return BLACK
    const c = W.live[li]
    if (c.i > ensIdx) return BLACK
    const k = c.steps[p]
    const grow = easeOut(clamp01((t - birth(c.i)) / 0.22))
    if (k - c.i > CHUNK * grow) return BLACK
    const behind = k < ensIdx ? Math.exp(-(ensIdx - k) / 5) : 1
    const oldest = Math.max(0, ensIdx - (CHUNK - 1))
    const w = Math.exp(-ENSEMBLE.m * Math.max(0, c.i - oldest))
    return scaleRgb(chunkRgb, 0.2 * behind * (0.35 + 0.65 * w) * (1 - 0.5 * ((k - c.i) / CHUNK)))
  }
  const fullColor = (li: number, p: number): Rgb => {
    if (bloomGain <= 0) return BLACK
    const c = W.full[li]
    const k = c.steps[p]
    const grown = clamp01((bloomFront - c.i) / 60)
    let reach = CHUNK * grown
    if (t >= E.loop.start) {
      if (c.i > loopIdx) return BLACK
      if (t >= E.home.start) reach = CHUNK * (1 - homeU)
    }
    if (reach < 1 || k - c.i > reach) return BLACK
    return scaleRgb(chunkRgb, 0.09 * bloomGain * (1 - 0.5 * ((k - c.i) / CHUNK)))
  }

  // ---- thick lines ----
  const singleUpto = t < E.rewind1.start ? singleIdx : STEPS
  const singleOpacity = ghost * away2
  const execUpto = inEns ? ensIdx : t >= E.back.start ? (t < E.loop.start ? STEPS : loopIdx) : 0
  const calmOn = (inEns ? 1 : 0) + (t >= E.back.start && t < E.loop.end ? 1 : 0)

  // ---- beads: one per four actions ----
  const BEADS_PER = CHUNK / 4 + 1
  const beadOf = (n: number) => {
    const j = Math.floor(n / BEADS_PER)
    const b = n % BEADS_PER
    const k = j * CHUNK + b * 4
    if (t < cs[j].start || burst[j] < (b * 4) / CHUNK || away2 <= 0) return null
    const consumed = k <= chunkIdx && t < E.rewind2.start
    return { p: W.chunk.path[k], r: 0.03, c: scaleRgb(chunkRgb, (consumed ? 0.35 : 1.1) * away2) }
  }
  const stitchOf = (n: number) => {
    const k = n * 4
    if (k > singleUpto || singleOpacity <= 0.01) return null
    const c: Rgb = [W.singleColors[k * 3], W.singleColors[k * 3 + 1], W.singleColors[k * 3 + 2]]
    return { p: W.single.path[k], r: 0.016, c: scaleRgb(c, 0.9 * singleOpacity) }
  }

  // ---- the bloom: a bead where each chunk was decided (every step), echoing the opening's stitches ----
  const decidedOf = (n: number) => {
    const i = n * 4
    if (bloomGain <= 0 || homeU >= 1) return null
    if (i > bloomFront || (t >= E.loop.start && i > loopIdx)) return null
    return { p: W.ens.path[i], r: 0.02, c: scaleRgb(chunkRgb, 1.1 * bloomGain * (1 - homeU)) }
  }
  // ---- the last plan standing: chunk 0 ahead of the peg as it reaches the start, folding back on `home` ----
  const lastOn = t >= E.loop.start ? clamp01((110 - loopIdx) / 50) : 0
  const lastUpto = CHUNK * (1 - homeU)
  const lastBeadOf = (n: number) => {
    const m = n * 4
    if (lastOn <= 0 || m > lastUpto || lastUpto < 1) return null
    return { p: W.first[m], r: 0.028, c: scaleRgb(chunkRgb, 1.1 * lastOn) }
  }
  // ---- camera ----
  const cam = poseAt(t, [
    [0, K0],
    [E.miss.start, { az: -0.27, el: 0.27, dist: 20.4, tx: 0.55, ty: 2.0 }],
    [E.c1.start, { az: -0.34, el: 0.3, dist: 21.5, tx: 0.3, ty: 2.15 }],
    [E.seat1.start, { az: -0.3, el: 0.31, dist: 21.2, tx: 0.35, ty: 2.15 }],
    [E.seat2.start, { az: -0.44, el: 0.28, dist: 20.9, tx: 0.35, ty: 2.15 }],
    [E.back.start, { az: -0.44, el: 0.28, dist: 20.9, tx: 0.35, ty: 2.15 }],
    [E.bloom.end, { az: -0.5, el: 0.31, dist: 20.0, tx: 0.15, ty: 1.95 }],
    [E.loop.start, { az: -0.5, el: 0.31, dist: 20.0, tx: 0.15, ty: 1.95 }],
    [E.loop.end, K0],
  ])

  // ---- lens: every overlapping chunk's prediction for the current step ----
  const lensOn = Math.min(ramp(t, E.blend.start, E.blend.start + 0.35), 1 - ramp(t, E.chart.start - 0.4, E.chart.start - 0.05))
  const lensStep = Math.min(STEPS, Math.floor(ensIdx))
  const lensDots: { x: number; y: number; w: number }[] = []
  if (lensOn > 0) {
    const oldest = Math.max(0, lensStep - (CHUNK - 1))
    const ex = W.ens.dev[lensStep]
    for (let i = oldest; i <= Math.min(lensStep, STEPS - 1); i += 2) {
      const d = W.ens.chunks[i].dev[lensStep - i]
      lensDots.push({ x: d[0] - ex[0], y: d[1] - ex[1], w: Math.exp(-ENSEMBLE.m * (i - oldest)) })
    }
  }
  const pegPx = lensOn > 0 ? project(peg, cam, LIFT) : null

  // ---- counter tag ----
  const k1 = L.hook?.[1] ?? null
  const k100 = L.core?.[0] ?? null
  const tag = t < E.rewind1.end ? k1 : k100
  const tagOpacity = t < E.rewind1.end ? ramp(t, E.step.start, E.step.start + 0.3) * (1 - ramp(t, E.rewind1.start, E.rewind1.end)) : ramp(t, E.c1.start - 0.2, E.c1.start + 0.1) * (1 - ramp(t, E.loop.start, E.loop.start + 0.8))

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : props.timing.cues} duration={props.timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stage) }}>
        <DeepStage position={cam.pos} target={cam.target} fov={32} bloom={1.1}>
          <Rig pos={cam.pos} target={cam.target} lift={LIFT} />
          <Grid intensity={0.08} color={rgb('#3A5A8C')} />
          <LineField lines={W.demoLines.map((l) => l.pts)} color={demoColor} />
          <LineField lines={W.fan.map((l) => l.pts)} color={fanColor} />
          <LineField lines={W.bundle.map((l) => l.pts)} color={bundleColor} />
          <LineField lines={W.live.map((l) => l.pts)} color={liveColor} />
          <LineField lines={W.full.map((l) => l.pts)} color={fullColor} />
          <Block edge={C.object} glow={Math.max(missFlash, seatFlash * 0.6)} />
          <Ribbon points={W.single.path} colors={W.singleColors} upto={singleUpto} width={2.4} opacity={singleOpacity} />
          {W.chunkSegs.map((seg, j) => (
            <Ribbon key={j} points={seg} color={C.chunk} upto={CHUNK * burst[j]} width={3.2} opacity={away2 * (t >= cs[j].start ? 0.95 : 0)} />
          ))}
          <Dots count={4 * BEADS_PER} get={beadOf} />
          <Dots count={STEPS / 4 + 1} get={stitchOf} />
          <Ribbon points={W.ens.path} color={C.calm} upto={execUpto} width={3.4} opacity={clamp01(calmOn)} />
          <Dots count={STEPS / 4} get={decidedOf} />
          <Ribbon points={W.first} color={C.chunk} upto={lastUpto} width={3} opacity={lastOn} />
          <Dots count={CHUNK / 4 + 1} get={lastBeadOf} />
          {/* decision flashes and marks */}
          {cs.map((c, j) => {
            const u = clamp01((t - c.start) / 0.6)
            const at = W.chunk.path[j * CHUNK]
            return (
              <React.Fragment key={j}>
                <Ring at={at} r={0.08 + 0.55 * easeOut(u)} color={C.chunk} width={2.5} opacity={t >= c.start && u < 1 ? (1 - u) * away2 : 0} />
                <Ring at={at} r={0.075} color={C.chunk} width={2.2} opacity={t >= c.start ? 0.9 * away2 : 0} />
              </React.Fragment>
            )
          })}
          <Ring at={W.single.path[STEPS]} r={0.08 + 0.6 * (1 - missFlash)} color={C.drift} width={2.5} opacity={missFlash} />
          <Ring at={W.single.path[STEPS]} r={0.075} color={C.drift} width={2.2} opacity={t >= E.miss.start ? 0.95 * ghost * away2 : 0} />
          <Ring at={SEAT} r={0.12 + 0.5 * (1 - seatFlash)} color={C.chunk} width={2.5} opacity={seatFlash} />
          <Peg at={peg} color={'#AEB8CA'} grip={'#8F9BB2'} />
        </DeepStage>
      </div>
      <Counter label={L.hook?.[0] ?? 'Decisions'} value={count} tag={tag} tagOpacity={tagOpacity} pop={pop} opacity={clamp01(stage)} left={120} top={1112} accent={C.chunk} />
      {/* Explanatory labels, one at a time. */}
      {L.hook?.[2] && <Label text={L.hook[2]} span={{ start: E.step.start + 0.1, end: scene('problem').start + 0.25 }} t={t} swatch={{ color: C.demo }} />}
      {L.problem?.[0] && <Label text={L.problem[0]} span={{ start: E.drift.start, end: E.rewind1.end }} t={t} swatch={{ color: C.drift }} />}
      {L.core?.[1] && <Label text={L.core[1]} span={{ start: E.c1.start + 0.05, end: E.c3.start }} t={t} swatch={{ color: C.chunk }} />}
      {L.core?.[2] && <Label text={L.core[2]} span={{ start: E.ens.start, end: E.blend.start }} t={t} swatch={{ color: C.chunk }} />}
      {L.core?.[3] && <Label text={L.core[3]} span={{ start: E.blend.start, end: E.chart.start }} t={t} swatch={{ color: C.calm }} />}
      <Lens cx={500} cy={790} r={130} scale={130 / 0.27} dots={lensDots} peg={pegPx} opacity={lensOn} caption={L.core?.[4] ?? null} accent={C.chunk} calm={C.calm} />
      {props.chart && <Columns spec={props.chart} labels={L.evidence ?? []} span={E.chart} bars={E.bars} peak={E.peak} t={t} accent={C.chunk} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1330, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Decide every step.
    <br />
    Never one step at a time.
  </div>
)

export default Reel
