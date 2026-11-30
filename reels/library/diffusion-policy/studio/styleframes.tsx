/**
 * Three styleframes for the Diffusion Policy reel, each a different visual language for the same
 * mathematics (ART.md asks for three before animating):
 *   A  Score field   the denoising direction as thousands of fine streamlines splitting into two modes
 *   B  Energy terrain  the demos carve two channels into a glowing wireframe plateau
 *   C  Filigree      hundreds of sampled trajectories, braided into two bundles around the block
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { palette, mix } from '@lineage/palette'
import { DeepStage, FlatStage, GlowLine, Segments, Silhouette, packPolylines, rgbScale } from '@lineage/three'
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { DEMO_L, DEMO_R, GOAL, MEAN, START, STEM_FRONT, type V2, density, insideT, modeOf, rng, sample, score, smooth, tOutline, toWorld } from './geometry'

const HEADER = { title: 'Diffusion Policy', credit: 'Chi et al., RSS 2023' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]

const ring = (c: V2, r: number, n = 64): [number, number, number][] => Array.from({ length: n + 1 }, (_, i) => toWorld([c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)], 0.6))
const worldXY = (p: V2) => toWorld(p)

// ---------------------------------------------------------------------------------------------
// A: score field
// ---------------------------------------------------------------------------------------------
function streamlines() {
  const r = rng(11)
  const lines: [number, number, number][][] = []
  const cols = 58
  const rows = 70
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      let p: V2 = [-3.4 + (6.8 * (i + r.next())) / cols, -4.1 + (8.2 * (j + r.next())) / rows]
      if (insideT(p, 0.05)) continue
      const line: [number, number, number][] = [toWorld(p)]
      const steps = 34
      for (let k = 0; k < steps; k++) {
        const sigma = 1.25 - (0.9 * k) / steps // annealed: the noise level falls as denoising proceeds
        const s = score(p, sigma)
        const next: V2 = [p[0] + 0.07 * sigma * sigma * s[0], p[1] + 0.07 * sigma * sigma * s[1]]
        if (insideT(next, 0.02)) break
        p = next
        line.push(toWorld(p))
      }
      if (line.length > 3) lines.push(line)
    }
  }
  return lines
}

function arrows() {
  const out: [number, number, number][][] = []
  const mags: number[] = []
  for (let i = 0; i < 9; i++) {
    for (let j = 0; j < 13; j++) {
      const p: V2 = [-2.9 + (5.8 * i) / 8, -3.3 + (6.6 * j) / 12]
      if (insideT(p, 0.15)) continue
      const s = score(p, 0.85)
      const m = Math.hypot(s[0], s[1])
      const len = Math.min(0.32, 0.06 + 0.11 * m)
      const d: V2 = [s[0] / (m || 1), s[1] / (m || 1)]
      const tip: V2 = [p[0] + d[0] * len, p[1] + d[1] * len]
      const back = (a: number): V2 => [tip[0] - 0.09 * (d[0] * Math.cos(a) - d[1] * Math.sin(a)), tip[1] - 0.09 * (d[0] * Math.sin(a) + d[1] * Math.cos(a))]
      out.push([toWorld(p, 0.3), toWorld(tip, 0.3)], [toWorld(back(0.5), 0.3), toWorld(tip, 0.3)], [toWorld(back(-0.5), 0.3), toWorld(tip, 0.3)])
      mags.push(m, m, m)
    }
  }
  return { out, mags }
}

export const StyleA: React.FC = () => {
  const lines = useMemo(streamlines, [])
  const field = useMemo(() => packPolylines(lines, (_, u) => rgbScale(u < 0.55 ? mix(palette.noise, palette.field, u / 0.55) : mix(palette.field, palette.diffusion, (u - 0.55) / 0.45), 0.035 + 0.42 * u ** 1.8)), [lines])
  const arr = useMemo(() => {
    const { out, mags } = arrows()
    const max = Math.max(...mags)
    return packPolylines(out, (li) => rgbScale(mix(palette.field, palette.ember, mags[li] / max), 0.55))
  }, [])
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('The field splits. No sample lands on the average.')} duration={99}>
      <FlatStage bloom={1.05}>
        <Segments {...field} />
        <Segments {...arr} />
        <Silhouette outline={tOutline()} color={palette.ground} transform={worldXY} z={0.8} />
        <GlowLine points={tOutline().concat([tOutline()[0]]).map((p) => toWorld(p, 0.9))} color={palette.object} width={2} opacity={0.9} />
        <GlowLine points={MEAN.filter(([, y]) => y < STEM_FRONT - 0.05).map((p) => toWorld(p, 0.9))} color={palette.regression} width={3} dashed dash={0.16} gap={0.12} />
        <GlowLine points={ring(START, 0.2)} color={palette.ink} width={2.5} />
        <GlowLine points={ring(GOAL, 0.3)} color={palette.ink} width={2} opacity={0.8} dashed dash={0.09} gap={0.08} />
      </FlatStage>
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: energy terrain
// ---------------------------------------------------------------------------------------------
const DEPTH = 1.35
const terrainZ = (p: V2) => -DEPTH * density(p, 0.5)
const T3 = ([x, y]: V2, z: number): [number, number, number] => [x, y, z]

function terrainLines() {
  const lines: [number, number, number][][] = []
  for (let i = 0; i <= 48; i++) {
    const x = -4 + (8 * i) / 48
    lines.push(Array.from({ length: 140 }, (_, k) => { const y = -5 + (11 * k) / 139; return T3([x, y], terrainZ([x, y])) }))
  }
  for (let j = 0; j <= 70; j++) {
    const y = -5 + (11 * j) / 70
    lines.push(Array.from({ length: 110 }, (_, k) => { const x = -4 + (8 * k) / 109; return T3([x, y], terrainZ([x, y])) }))
  }
  return lines
}

function rolling(): { lines: [number, number, number][][]; modes: number[] } {
  const lines: [number, number, number][][] = []
  const modes: number[] = []
  for (let s = 0; s < 26; s++) {
    const states = sample(300 + s)
    const final = states[states.length - 1]
    const m = modeOf(final)
    for (const idx of [5, 9, 13]) {
      const track = states.map((st) => st[idx]).filter((_, k) => k % 2 === 0)
      lines.push(track.map((p) => T3(p, terrainZ(p) + 0.05)))
      modes.push(m)
    }
  }
  return { lines, modes }
}

export const StyleB: React.FC = () => {
  const grid = useMemo(() => packPolylines(terrainLines(), (li, u) => rgbScale(mix(palette.field, palette.field, u), 0.32)), [])
  const roll = useMemo(() => {
    const { lines } = rolling()
    return packPolylines(lines, (_, u) => rgbScale(mix(palette.noise, palette.ember, u), 0.15 + 0.75 * u))
  }, [])
  const block = useMemo(() => {
    const shape = new THREE.Shape(tOutline().map((p) => new THREE.Vector2(p[0], p[1])))
    return new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false })
  }, [])
  const edges = useMemo(() => new THREE.EdgesGeometry(block), [block])
  const avg = MEAN.filter(([, y]) => y < STEM_FRONT - 0.04).map((p) => T3(p, terrainZ(p) + 0.04))
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Where the demos went, the ground falls away.')} duration={99}>
      <DeepStage position={[0, -9.8, 6.4]} target={[0, 0.6, -0.6]} fov={36} bloom={1.1}>
        <fog attach="fog" args={[palette.ground, 9, 19]} />
        <Segments {...grid} />
        <Segments {...roll} />
        <mesh geometry={block}>
          <meshBasicMaterial color={palette.ground} toneMapped={false} />
        </mesh>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={palette.object} toneMapped={false} />
        </lineSegments>
        <GlowLine points={avg} color={palette.regression} width={3} dashed dash={0.16} gap={0.12} />
        <GlowLine points={DEMO_L.map((p) => T3(p, terrainZ(p) + 0.03))} color={palette.diffusion} width={2.2} opacity={0.9} />
        <GlowLine points={DEMO_R.map((p) => T3(p, terrainZ(p) + 0.03))} color={palette.diffusion} width={2.2} opacity={0.9} />
      </DeepStage>
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: filigree
// ---------------------------------------------------------------------------------------------
function filigree() {
  const curves: [number, number, number][][] = []
  const weights: number[] = []
  for (let s = 0; s < 220; s++) {
    const states = sample(1000 + s, 48, 0.07)
    for (const [k, w] of [[48, 1], [40, 0.45], [34, 0.22]] as const) {
      const seq = smooth([START, ...states[k]], 90)
      curves.push(seq.map((p) => toWorld(p, 0.2)))
      weights.push(w)
    }
  }
  return { curves, weights }
}

function noiseRings() {
  const lines: [number, number, number][][] = []
  for (let i = 1; i <= 26; i++) lines.push(ring(START, 0.18 * i ** 1.25, 160))
  return lines
}

export const StyleC: React.FC = () => {
  const fil = useMemo(() => {
    const { curves, weights } = filigree()
    return packPolylines(curves, (li, u) => rgbScale(mix('#FFE7B0', palette.diffusion, u), 0.075 * weights[li]))
  }, [])
  const rings = useMemo(() => packPolylines(noiseRings(), (li) => rgbScale(mix(palette.diffusion, palette.ember, li / 26), 0.05)), [])
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Not one answer. A distribution of answers.')} duration={99}>
      <FlatStage bloom={0.85} threshold={0.12}>
        <Segments {...rings} />
        <Segments {...fil} />
        <Silhouette outline={tOutline()} color={palette.ground} transform={worldXY} z={0.8} />
        <GlowLine points={tOutline().concat([tOutline()[0]]).map((p) => toWorld(p, 0.9))} color={palette.object} width={1.5} opacity={0.75} />
        <GlowLine points={ring(START, 0.16)} color={palette.ink} width={2.5} />
        <GlowLine points={ring(GOAL, 0.26)} color={palette.ink} width={1.8} opacity={0.7} dashed dash={0.08} gap={0.07} />
      </FlatStage>
    </Frame>
  )
}
