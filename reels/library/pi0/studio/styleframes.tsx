/**
 * Three styleframes for the π0 reel (ART.md asks for three before animating), each a different
 * visual language for the same idea, an action expert that carries noise into a chunk of motion:
 *   A  Motion score   the whole system as one vertical score: the language model and the expert
 *                     above, the chunk's fourteen lanes mid-flow (noise, straight threads, beads,
 *                     emerging curves), the arms that the curves drive below
 *   B  Flow volume    flow time τ drawn as depth: every action value's path from noise to motion is
 *                     a straight thread, so each lane becomes a ruled surface, noise at the back,
 *                     the chunk at the front, the ten Euler states as its cross-sections
 *   C  Twin stacks    the transformer close up: eighteen plates of the language model, cached and
 *                     lit, and the half-width expert beside it, its pulse climbing while its tokens
 *                     read the language model at every layer; the fan carries the step to the band
 * Rendered from the scratch entry reels/studio/out/pi0/entry.tsx (stills pi0-style-a|b|c).
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import React from 'react'
import { CameraRig, DynPoints, DynSegments, Glow, type GlowSpec, mixc, Pts, Segs } from './gl'
import { AMP, BAND, DIMS, EXPERT, flowStates, H, HOME, jointsAt, LANE_H, laneY, lerp, plateY, type Pose, projector, slotX, STACK, STEPS, type V3, VLM } from './geometry'
import { COL, REST, screenFade, WorldStage, type WorldState } from './world'

const HEADER = { title: 'π0', credit: 'Black et al., RSS 2025' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]
const shadow = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`
export const STATES = flowStates(2410)

export const POSES = {
  open: { pos: [0, 10, 19], target: [0, 1.2, -0.5], fov: 29 } as Pose,
  towers: { pos: [2.6, 5.4, 5.4], target: [-0.1, 2.9, -1.7], fov: 44 } as Pose,
}

const Tag: React.FC<{ at: [number, number]; text: string; color?: string; align?: 'left' | 'right' }> = ({ at, text, color = palette.ink, align = 'left' }) => (
  <div style={{ position: 'absolute', left: align === 'left' ? Math.max(SAFE.left, Math.min(at[0], SAFE.right - 380)) : undefined, right: align === 'right' ? Math.max(1080 - SAFE.right, 1080 - at[0]) : undefined, top: Math.max(380, Math.min(1240, at[1] - 20)), fontFamily: FONT, fontSize: 32, fontWeight: 560, fontStretch: '80%', color, textShadow: shadow, whiteSpace: 'nowrap' }}>{text}</div>
)

// ---------------------------------------------------------------------------------------------
// A: motion score
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const pose = POSES.open
  const s: WorldState = { ...REST, t: 0, arms: HOME, vlmLit: 0.7, pulse: 0.55, threads: 1, read: 0.8, actTokens: 0.6, fan: 0.8, fanPulse: 0.7, flow: { states: STATES, k: 7.15 }, trails: 1 }
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('In ten flow steps, they become one second of motion.')} duration={99}>
      <WorldStage state={s} pose={pose} />
      <Tag at={proj([EXPERT.x1 + 0.08, plateY(9), STACK.z])} text="Flow step 7 of 10" color={palette.flow} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: flow volume, τ as depth
// ---------------------------------------------------------------------------------------------
export const StyleB: React.FC = () => {
  const pose: Pose = { pos: [8.6, 4.2, 3.4], target: [0, 1.7, -2.75], fov: 33 }
  const segs = new Segs(screenFade(pose))
  const pts = new Pts(screenFade(pose))
  const glows: GlowSpec[] = []
  const depth = 3.2 // τ = 0 at the back (z = BAND.z - depth), τ = 1 at the front (z = BAND.z)
  const zOf = (k: number) => BAND.z - depth + (depth * k) / STEPS
  const P = (i: number, d: number, v: number, k: number): V3 => [slotX(i), laneY(d) + v * LANE_H * AMP * 0.5, zOf(k)]
  for (let d = 0; d < DIMS; d++) {
    // cross-sections: the ten Euler states of this lane
    for (let k = 0; k <= STEPS; k++) {
      const c = mixc(COL.noise, COL.flow, (k / STEPS) ** 1.3)
      const line = Array.from({ length: H }, (_, i) => P(i, d, STATES[k][i][d], k))
      segs.line(line, () => (k === STEPS ? 0.75 : k === 0 ? 0.22 : 0.07), () => c)
    }
    // straight threads along τ: each action value's own path
    for (let i = 0; i < H; i++) {
      const pathPts = Array.from({ length: STEPS + 1 }, (_, k) => P(i, d, STATES[k][i][d], k))
      segs.line(pathPts, (u) => 0.05 + 0.08 * u, (u) => mixc(COL.noise, COL.flow, u))
      pts.add(pathPts[STEPS], 0.035, mixc(COL.flow, COL.ink, 0.3), 0.9)
      pts.add(pathPts[0], 0.022, COL.noise, 0.5)
    }
  }
  // τ axis hairlines at the band's two ends
  for (const x of [BAND.x0 - 0.15, BAND.x1 + 0.1]) segs.add([x, BAND.y0 - 0.1, zOf(0)], [x, BAND.y0 - 0.1, zOf(STEPS)], COL.muted, 0.35)
  glows.push({ at: [0, (BAND.y0 + BAND.y1) / 2, BAND.z], k: 0.08, w: 5, color: COL.flow })
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('In ten flow steps, they become one second of motion.')} duration={99}>
      <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={1.1}>
        <CameraRig pose={pose} />
        <DynSegments buf={segs} />
        <DynPoints buf={pts} fov={pose.fov} />
        {glows.map((g, i) => (
          <Glow key={i} {...g} />
        ))}
      </DeepStage>
      <Tag at={proj([BAND.x1 + 0.2, BAND.y1 + 0.55, zOf(0)])} text="Noise, τ = 0" color={palette.noise} align="right" />
      <Tag at={proj([BAND.x0, BAND.y0 - 0.25, zOf(STEPS)])} text="One second of motion, τ = 1" color={palette.flow} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: twin stacks
// ---------------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  const pose = POSES.towers
  const s: WorldState = { ...REST, t: 0, arms: jointsAt(0.3), vlmLit: 1, pulse: 0.62, threads: 1.6, read: 1, actTokens: 1, fan: 1, fanPulse: 0.4, flow: { states: STATES, k: 8 }, trails: 0.6, body: 0.4 }
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('π0 adds an action expert, beside the language model.')} duration={99}>
      <WorldStage state={s} pose={pose} bloom={1.2} />
      <Tag at={proj([lerp(VLM.x0, VLM.x1, 0.05), plateY(17) + 0.3, STACK.z])} text="Vision-language model, 3B" />
      <Tag at={proj([EXPERT.x0, plateY(17) + 0.3, STACK.z])} text="Action expert, 300M" color={palette.flow} />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC }
