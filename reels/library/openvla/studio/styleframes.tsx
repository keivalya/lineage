/**
 * Three styleframes for the OpenVLA reel, each a different visual language for one idea: a low-rank
 * update in every layer, vision included (ART.md asks for three before animating).
 *   A  Exploded tower  weight planes stacked over the robot; two thin strips per plane, their
 *                      product a smooth swell across it
 *   B  Weave           one layer, frontal, as cloth: frozen threads, two thin strips at the margins,
 *                      their product warping the weave
 *   C  Signal flow     light rising from the camera through seven layer gates to the action tokens;
 *                      each gate bends it a little
 * Rendered as stills through the reel composition: --props='{"styleframe":"A"}' (B, C).
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { mix, palette } from '@lineage/palette'
import { FlatStage, GlowLine, Segments, packPolylines, rgbScale } from '@lineage/three'
import React, { useMemo } from 'react'
import { HOME, PLANES, RANK, type V3, rng } from './geometry'
import { ADAPTED, Robot, Strips, Tag, Tokens, Tower, World } from './world'

const HEADER = { title: 'OpenVLA', credit: 'Kim, Pertsch, Karamcheti et al., 2024' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]

// ----- A: exploded tower ----------------------------------------------------------------------------
export const StyleA: React.FC = () => (
  <Frame header={HEADER} honesty={illustration} cues={cueAt('Every layer, even vision:')} duration={99}>
    <FlatStage bloom={1.0}>
      <World>
        <Robot light={1} threads={1} />
        <Tower state={() => ADAPTED} t={0} />
        <Strips state={() => ADAPTED} />
        <Tokens on={1} />
      </World>
    </FlatStage>
    <Tag text="Vision encoder" at={[-PLANES[0].half, PLANES[0].y + 0.33, -PLANES[0].half]} opacity={1} align="right" dx={-10} />
    <Tag text="Language model" at={[-PLANES[5].half, PLANES[5].y, -PLANES[5].half]} opacity={1} align="right" dx={-10} />
  </Frame>
)

// ----- shared profiles for B and C -----------------------------------------------------------------
function profile(seed: number) {
  const r = rng(seed)
  const terms = Array.from({ length: 3 }, (_, m) => ({ f: 0.6 + m * 0.7 + r.range(0, 0.4), p: r.range(0, Math.PI * 2), c: r.range(0.5, 1) / (m + 1) }))
  const norm = terms.reduce((a, t) => a + t.c, 0)
  return (x: number) => terms.reduce((a, t) => a + t.c * Math.sin(Math.PI * t.f * (x + 1) + t.p), 0) / norm
}
const B = [profile(11), profile(12)]
const A = [profile(21), profile(22)]
const dW = (u: number, v: number) => (B[0](v) * A[0](u) + B[1](v) * A[1](u)) / 2

// ----- B: weave ---------------------------------------------------------------------------------------
const W0 = { x0: -2.6, x1: 3.0, y0: -2.3, y1: 3.3 }
function weave() {
  const lines: V3[][] = []
  const amp: number[] = []
  const n = 54
  const m = 120
  const at = (u: number, v: number): V3 => {
    const d = dW(u, v)
    const x = W0.x0 + ((u + 1) / 2) * (W0.x1 - W0.x0) + 0.1 * d
    const y = W0.y0 + ((v + 1) / 2) * (W0.y1 - W0.y0) + 0.16 * d
    return [x, y, 0]
  }
  for (let i = 0; i <= n; i++) {
    const v = -1 + (2 * i) / n
    lines.push(Array.from({ length: m + 1 }, (_, s) => at(-1 + (2 * s) / m, v)))
    lines.push(Array.from({ length: m + 1 }, (_, s) => at(v, -1 + (2 * s) / m)))
    amp.push(0, 1)
  }
  return lines
}
const uvOf = (p: V3): [number, number] => [-1 + (2 * (p[0] - W0.x0)) / (W0.x1 - W0.x0), -1 + (2 * (p[1] - W0.y0)) / (W0.y1 - W0.y0)]

export const StyleB: React.FC = () => {
  const lines = useMemo(weave, [])
  const { positions, colors } = useMemo(
    () =>
      packPolylines(lines, (li, u) => {
        const p = lines[li][Math.round(u * (lines[li].length - 1))]
        const [uu, vv] = uvOf(p)
        const d = Math.abs(dW(uu, vv))
        return [0, 1, 2].map((k) => rgbScale(mix(palette.field, palette.field, 0), 0.1)[k] + rgbScale(mix(palette.ember, '#FFD9A8', d), 0.5 * d * d)[k]) as [number, number, number]
      }),
    [lines],
  )
  const strip = (which: 'B' | 'A', r: number): V3[] => {
    const n = 80
    return Array.from({ length: n + 1 }, (_, s) => {
      const x = -1 + (2 * s) / n
      if (which === 'B') return [W0.x0 - 0.3 - 0.22 * r + 0.16 * B[r](x), W0.y0 + ((x + 1) / 2) * (W0.y1 - W0.y0), 0]
      return [W0.x0 + ((x + 1) / 2) * (W0.x1 - W0.x0), W0.y1 + 0.3 + 0.22 * r + 0.16 * A[r](x), 0]
    })
  }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('their product covers the whole layer.')} duration={99}>
      <FlatStage bloom={1.0}>
        <Segments positions={positions} colors={colors} />
        {[0, 1].map((r) => <GlowLine key={`b${r}`} points={strip('B', r)} color={palette.ember} width={2.4} />)}
        {[0, 1].map((r) => <GlowLine key={`a${r}`} points={strip('A', r)} color={palette.ember} width={2.4} />)}
      </FlatStage>
      <div style={{ position: 'absolute', left: 120, top: 1180, fontSize: 30, fontWeight: 520, fontStretch: '80%', color: palette.muted }}>Layer weights, frozen</div>
      <div style={{ position: 'absolute', right: 120, top: 1172, fontSize: 40, fontWeight: 560, color: palette.ink, letterSpacing: '0.02em' }}>
        W + <span style={{ color: palette.ember }}>B A</span>
      </div>
    </Frame>
  )
}

// ----- C: signal flow ---------------------------------------------------------------------------------
const GATES = [-1.9, -1.1, -0.25, 0.6, 1.45, 2.3, 3.15]
function flow() {
  const r = rng(5)
  const lines: V3[][] = []
  const tint: number[] = []
  const tokensX = Array.from({ length: 7 }, (_, i) => -2.1 + (4.2 * i) / 6)
  for (let n = 0; n < 900; n++) {
    let x = r.range(-1.25, 1.25)
    const target = tokensX[Math.floor(r.next() * 7)]
    const pts: V3[] = []
    let bend = 0
    for (let s = 0; s <= 160; s++) {
      const y = -2.75 + (6.85 * s) / 160
      for (let g = 0; g < GATES.length; g++) {
        if (Math.abs(y - GATES[g]) < 6.85 / 320) {
          const u = Math.max(-1, Math.min(1, x / 2.6))
          const d = 0.5 * (B[g % 2](u) * A[(g + 1) % 2]((g / 3) - 1))
          x += d * 0.35
          bend += Math.abs(d)
        }
      }
      const pull = Math.max(0, (y - 2.5) / 1.4)
      x += (target - x) * 0.06 * pull + (y > -0.6 ? (x * 0.006) : 0)
      pts.push([x, y, 0])
    }
    lines.push(pts)
    tint.push(Math.min(1, bend))
  }
  return { lines, tint }
}

export const StyleC: React.FC = () => {
  const { lines, tint } = useMemo(flow, [])
  const { positions, colors } = useMemo(
    () =>
      packPolylines(lines, (li, u) => {
        const c = mix(palette.field, palette.ember, Math.min(1, u * 1.4) * tint[li])
        return rgbScale(c, 0.05 + 0.07 * u)
      }),
    [lines, tint],
  )
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Every layer, even vision:')} duration={99}>
      <FlatStage bloom={1.1}>
        <Segments positions={positions} colors={colors} />
        {GATES.map((y, g) => (
          <group key={g}>
            <GlowLine points={[[-3.1, y, 0], [3.1, y, 0]]} color={g < 2 ? palette.field : '#B9C7FF'} width={1.2} opacity={0.4} />
            <GlowLine points={[[-3.25, y - 0.08, 0], [-3.25, y + 0.08, 0]]} color={palette.ember} width={3} />
            <GlowLine points={[[3.25, y - 0.08, 0], [3.25, y + 0.08, 0]]} color={palette.ember} width={3} />
          </group>
        ))}
        {Array.from({ length: 7 }, (_, i) => {
          const c = -2.1 + (4.2 * i) / 6
          return <GlowLine key={i} points={[[c - 0.13, 4.25, 0], [c + 0.13, 4.25, 0], [c + 0.13, 4.51, 0], [c - 0.13, 4.51, 0], [c - 0.13, 4.25, 0]]} color={palette.tokens} width={2} />
        })}
        <GlowLine points={[[-1.4, -3.2, 0], [1.4, -3.2, 0], [1.4, -2.85, 0], [-1.4, -2.85, 0], [-1.4, -3.2, 0]]} color={palette.muted} width={1.6} />
      </FlatStage>
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { A: StyleA, B: StyleB, C: StyleC }
export { HOME, RANK }
