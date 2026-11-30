/**
 * Diffusion Policy, composed in Remotion. Visual language: lines of force and lines of possibility.
 *   hook         two demonstrations as fine light around the block
 *   problem      their light migrates to the mean, which drives into the block
 *   core         noise flows along the learned score field; the field splits along the mean;
 *                a 16-step sequence refines onto one path, then new noise onto the other
 *   evidence     the drawing leaves; Table V
 *   implication  a distribution of sampled sequences blooms, then thins back to the opening frame
 * Every time comes from out/props.json (measured narration); geometry and the sampler are geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { Chart, type ChartSpec, Label } from '@lineage/overlays'
import { mix, palette } from '@lineage/palette'
import { FlatStage, GlowLine, Silhouette, rgbScale } from '@lineage/three'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React, { useLayoutEffect, useMemo, useRef } from 'react'
import { Audio, staticFile } from 'remotion'
import * as THREE from 'three'
import { DEMO_L, DEMO_R, GOAL, MEAN, START, STEM_FRONT, type V2, insideT, modeOf, rng, sample, score, smooth, tOutline, toWorld } from './geometry'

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

const STEPS = 48

/** First seed at or after `from` whose run lands in `mode` (0 left, 1 right). Deterministic. */
function seedFor(mode: number, from: number): number {
  for (let s = from; s < from + 500; s++) if (modeOf(sample(s, STEPS)[STEPS]) === mode) return s
  throw new Error(`no seed lands in mode ${mode}`)
}
type P3 = [number, number, number]

// ----- precomputed geometry (deterministic) ------------------------------------------------------
function buildStreamlines() {
  const r = rng(11)
  const lines: P3[][] = []
  const seeds: P3[] = []
  const cols = 56
  const rows = 74
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let p: V2 = [-3.6 + (7.2 * (i + r.next())) / cols, -4.3 + (8.6 * (j + r.next())) / rows]
      if (insideT(p, 0.05)) continue
      const edge = Math.max(Math.abs(p[0]) / 3.6, Math.abs(p[1] - 0.0) / 4.3)
      if (edge > 0.97 && r.next() < 0.6) continue // thin the border so the field has a soft edge
      seeds.push(toWorld(p, 0.1))
      const line: P3[] = [toWorld(p, 0.1)]
      for (let k = 0; k < 34; k++) {
        const sigma = 1.25 - (0.9 * k) / 34 // the noise level falls as denoising proceeds
        const s = score(p, sigma)
        const next: V2 = [p[0] + 0.07 * sigma * sigma * s[0], p[1] + 0.07 * sigma * sigma * s[1]]
        if (insideT(next, 0.02)) break
        p = next
        line.push(toWorld(p, 0.1))
      }
      lines.push(line)
    }
  }
  return { lines, seeds }
}

function buildFiligree() {
  const curves: P3[][] = []
  const weights: number[] = []
  for (let s = 0; s < 200; s++) {
    const states = sample(1000 + s, STEPS, 0.07)
    for (const [k, w] of [[STEPS, 1], [40, 0.45], [34, 0.2]] as const) {
      curves.push(smooth([START, ...states[k]], 80).map((p) => toWorld(p, 0.2)))
      weights.push(w)
    }
  }
  return { curves, weights }
}

// ----- dynamic line field: one geometry, colours rewritten each frame -----------------------------
const LineField: React.FC<{ lines: P3[][]; color: (li: number, u: number, k: number) => [number, number, number] }> = ({ lines, color }) => {
  const { geometry, index } = useMemo(() => {
    let n = 0
    for (const l of lines) n += Math.max(0, l.length - 1)
    const pos = new Float32Array(n * 6)
    const index: [number, number, number][] = [] // (line, segment, segment count)
    let o = 0
    lines.forEach((l, li) => {
      for (let i = 0; i < l.length - 1; i++) {
        pos.set(l[i], o)
        pos.set(l[i + 1], o + 3)
        index.push([li, i, l.length - 1])
        o += 6
      }
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 6), 3))
    return { geometry: g, index }
  }, [lines])
  const ref = useRef<THREE.LineSegments>(null)
  useLayoutEffect(() => {
    const attr = geometry.getAttribute('color') as THREE.BufferAttribute
    const arr = attr.array as Float32Array
    for (let s = 0; s < index.length; s++) {
      const [li, i, n] = index[s]
      const c0 = color(li, i / n, i)
      const c1 = color(li, (i + 1) / n, i + 1)
      arr[s * 6] = c0[0]; arr[s * 6 + 1] = c0[1]; arr[s * 6 + 2] = c0[2]
      arr[s * 6 + 3] = c1[0]; arr[s * 6 + 4] = c1[1]; arr[s * 6 + 5] = c1[2]
    }
    attr.needsUpdate = true
  })
  return (
    <lineSegments ref={ref} geometry={geometry}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </lineSegments>
  )
}

const Dot: React.FC<{ at: P3; r: number; color: string; opacity?: number }> = ({ at, r, color, opacity = 1 }) => (
  <mesh position={at}>
    <circleGeometry args={[r, 24]} />
    <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} />
  </mesh>
)

const ring = (c: V2, r: number, n = 72): P3[] => Array.from({ length: n + 1 }, (_, i) => toWorld([c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)], 0.6))
const along = (path: V2[], u: number): V2 => {
  const f = clamp01(u) * (path.length - 1)
  const i = Math.min(path.length - 2, Math.floor(f))
  const w = f - i
  return [path[i][0] + (path[i + 1][0] - path[i][0]) * w, path[i][1] + (path[i + 1][1] - path[i][1]) * w]
}
const lerpPath = (a: V2[], b: V2[], u: number): V2[] => a.map((p, i) => [p[0] + (b[i][0] - p[0]) * u, p[1] + (b[i][1] - p[1]) * u])

// ----- the reel -----------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  const { events: ev, timing } = props
  const live = useTime()
  const t = props.poster ? (ev.bloom.end + ev.loop.start) / 2 : live
  const field = useMemo(buildStreamlines, [])
  const fil = useMemo(buildFiligree, [])
  const runs = useMemo(() => [sample(seedFor(0, 0), STEPS), sample(seedFor(1, 100), STEPS)], [])
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!

  // Phase weights.
  const avg = ramp(t, ev.average.start, ev.average.end)
  const fieldOn = ramp(t, ev.noise.start, ev.noise.end) * (1 - ramp(t, ev.chart.start, ev.chart.start + 0.5))
  const grow = ramp(t, ev.field.start, ev.field.end, easeOut)
  const stage = 1 - ramp(t, ev.chart.start, ev.chart.start + 0.5) + ramp(t, ev.bloom.start - 0.1, ev.bloom.start + 0.5)
  const bloom = ramp(t, ev.bloom.start, ev.bloom.end, easeOut) * (1 - ramp(t, ev.loop.start, ev.loop.end, easeInOut))
  const inCore = t >= scene('core').start && t < ev.chart.start
  const demoGlow = (1 - 0.75 * ramp(t, ev.noise.start, ev.field.start)) * (t < ev.chart.start ? 1 : 0) + (t >= ev.bloom.start ? ramp(t, ev.loop.start, ev.loop.end) : 0)

  // Streamline colours: grown fraction, noise -> field -> gold along each line.
  const fieldColor = (_: number, u: number) => {
    if (fieldOn <= 0) return [0, 0, 0] as [number, number, number]
    const shown = u <= grow ? 1 : 0
    const c = u < 0.55 ? mix(palette.noise, palette.field, u / 0.55) : mix(palette.field, palette.diffusion, (u - 0.55) / 0.45)
    return rgbScale(c, shown * fieldOn * (0.03 + 0.4 * u ** 1.8) * (inCore ? 1 : 0.6))
  }
  const filColor = (li: number, u: number) => {
    if (bloom <= 0) return [0, 0, 0] as [number, number, number]
    const reach = u <= bloom * 1.15 ? 1 : 0
    return rgbScale(mix('#FFE7B0', palette.diffusion, u), 0.08 * fil.weights[li] * reach * bloom)
  }

  // Averaging: both demos slide to their mean, then a particle drives along it into the block.
  const demoL = lerpPath(DEMO_L, MEAN, avg * (t < scene('core').start ? 1 : 0))
  const demoR = lerpPath(DEMO_R, MEAN, avg * (t < scene('core').start ? 1 : 0))
  const meanToBlock = MEAN.filter(([, y]) => y < STEM_FRONT - 0.04)
  const hitU = ramp(t, ev.collide.start - 0.7, ev.collide.start, (x) => x * x)
  const hitAt = along(meanToBlock, hitU)
  const flash = Math.max(0, 1 - Math.abs(t - ev.collide.start) / 0.35) * (t >= ev.collide.start ? 1 : 0)

  // Denoising runs.
  const runState = (k: number, span: Span) => {
    const f = clamp01((t - span.start) / Math.max(0.01, span.end - span.start)) * STEPS
    const i = Math.min(STEPS - 1, Math.floor(f))
    const w = f - i
    return runs[k][i].map((p, j) => [p[0] + (runs[k][i + 1][j][0] - p[0]) * w, p[1] + (runs[k][i + 1][j][1] - p[1]) * w] as V2)
  }
  const showRun = (span: Span) => t >= span.start - 0.2 && t < ev.chart.start
  const committed = (k: number) => (k === 0 ? t >= ev.commitA.start : t >= ev.commitB.start) && t < ev.chart.start
  const pathOf = (k: number) => smooth([START, ...runs[k][STEPS]], 90).map((p) => toWorld(p, 0.7))
  const noiseLevel = (span: Span) => 1 - clamp01((t - span.start) / Math.max(0.01, span.end - span.start))

  const ghosts = ramp(t, ev.ghosts.start, ev.ghosts.end, easeInOut)
  const ghostOpacity = t < ev.ghosts.end + 0.3 ? 1 - clamp01((t - ev.ghosts.end) / 0.3) : 0
  const labels = props.labels

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stage) }}>
        <FlatStage bloom={1.05}>
          <LineField lines={field.lines} color={fieldColor} />
          <LineField lines={fil.curves} color={filColor} />
          <Silhouette outline={tOutline()} color={palette.ground} transform={(p) => toWorld(p)} z={0.8} />
          <GlowLine points={tOutline().concat([tOutline()[0]]).map((p) => toWorld(p, 0.9))} color={palette.object} width={2 + 4 * flash} opacity={0.85 + 0.15 * flash} />
          {demoGlow > 0.01 && <GlowLine points={demoL.map((p) => toWorld(p, 0.7))} color={avg > 0.02 && t < scene('core').start ? palette.regression : palette.field} width={3} opacity={clamp01(demoGlow)} />}
          {demoGlow > 0.01 && <GlowLine points={demoR.map((p) => toWorld(p, 0.7))} color={avg > 0.02 && t < scene('core').start ? palette.regression : palette.field} width={3} opacity={clamp01(demoGlow)} />}
          {t >= ev.average.end && t < ev.bloom.start && <GlowLine points={meanToBlock.map((p) => toWorld(p, 0.75))} color={palette.regression} width={3.5} dashed dash={0.16} gap={0.12} opacity={inCore ? 0.7 : 1} />}
          {t >= ev.collide.start - 0.7 && t < scene('core').start && <Dot at={toWorld(hitAt, 0.95)} r={0.16} color={palette.ink} />}
          {flash > 0 && <GlowLine points={ring([0, STEM_FRONT - 0.04], 0.15 + 0.5 * (1 - flash))} color={palette.object} width={2} opacity={flash} />}
          {ghostOpacity > 0 && [DEMO_L, DEMO_R].map((path, i) => <Dot key={i} at={toWorld(along(path, ghosts), 0.95)} r={0.12} color={palette.field} opacity={ghostOpacity} />)}
          {[0, 1].map((k) => {
            const span = k === 0 ? { start: ev.runA.start, end: ev.commitA.start } : { start: ev.runB.start, end: ev.commitB.start }
            if (!showRun(span) || committed(k)) return null
            const st = runState(k, span)
            const lvl = noiseLevel(span)
            const c = mix(palette.noise, palette.diffusion, (1 - lvl) ** 1.5)
            const hexc = `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`
            return (
              <group key={k}>
                <GlowLine points={[START, ...st].map((p) => toWorld(p, 0.85))} color={hexc} width={1.5 + 2 * (1 - lvl)} opacity={0.35 + 0.6 * (1 - lvl)} />
                {st.map((p, j) => <Dot key={j} at={toWorld(p, 0.9)} r={0.07} color={hexc} />)}
              </group>
            )
          })}
          {[0, 1].map((k) => committed(k) && <GlowLine key={`c${k}`} points={pathOf(k)} color={palette.diffusion} width={3.5} />)}
          <GlowLine points={ring(START, 0.2)} color={palette.ink} width={2.5} />
          <GlowLine points={ring(GOAL, 0.3)} color={palette.ink} width={2} opacity={0.8} dashed dash={0.09} gap={0.08} />
        </FlatStage>
      </div>
      {/* Explanatory labels, at most one at a time. */}
      {labels.problem?.[0] && <Label text={labels.problem[0]} span={{ start: ev.average.start + 0.4, end: scene('problem').end }} t={t} swatch={{ color: palette.regression, dashed: true }} />}
      {labels.core?.[0] && <Label text={labels.core[0]} span={{ start: ev.field.start, end: ev.runA.start - 0.05 }} t={t} />}
      {labels.core?.[2] && <Label text={labels.core[2]} span={{ start: ev.runA.start, end: ev.commitA.start + 0.3 }} t={t} progress={clamp01((t - ev.runA.start) / (ev.commitA.start - ev.runA.start))} />}
      {labels.core?.[3] && <Label text={labels.core[3]} span={{ start: ev.runB.start, end: ev.chart.start }} t={t} />}
      {/* Camera inset: what the policy sees. */}
      <Inset span={{ start: ev.inset.start, end: ev.chart.start }} t={t} />
      {props.chart && <Chart spec={props.chart} span={ev.chart} bars={ev.bars} t={t} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

const Inset: React.FC<{ span: Span; t: number }> = ({ span, t }) => {
  const o = Math.min(clamp01((t - span.start) / 0.4), clamp01((span.end - t) / 0.3))
  if (o <= 0) return null
  const pts = tOutline().map(([x, y]) => `${50 + x * 13},${70 - (y - 1.05) * 13}`).join(' ')
  return (
    <div style={{ position: 'absolute', right: 120, top: 360, width: 150, height: 180, opacity: o, background: '#0B1020', borderRadius: 10 }}>
      <svg width={150} height={180} viewBox="0 0 100 120">
        <polygon points={pts} fill={palette.object} opacity={0.9} transform="translate(0,-8)" />
        <circle cx={50} cy={16} r={4} fill="none" stroke={palette.ink} strokeDasharray="2 2" strokeWidth={1} />
        <circle cx={50} cy={105} r={3.2} fill={palette.ink} />
        {[[4, 4, 1, 1], [96, 4, -1, 1], [4, 116, 1, -1], [96, 116, -1, -1]].map(([x, y, sx, sy], i) => (
          <path key={i} d={`M ${x + 12 * sx} ${y} L ${x} ${y} L ${x} ${y + 12 * sy}`} stroke={palette.muted} strokeWidth={2} fill="none" />
        ))}
      </svg>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1330, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    One goal.
    <br />A distribution of answers.
  </div>
)

export default Reel
