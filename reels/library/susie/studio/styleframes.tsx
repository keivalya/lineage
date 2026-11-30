/**
 * Three styleframes for the SuSIE reel (ART.md asks for three before animating), each a different
 * visual language for the same idea: an image editor imagines the next picture, and a policy that
 * never reads the words drives the arm to it.
 *   A  Corridor of time   pictures stand in depth, one subgoal interval apart: the present in solid
 *                         lines, the imagined picture in dots, a thread from the real gripper to its
 *                         imagined twin; the pretraining field glows far behind
 *   B  Onion skin         one picture, the imagined edit laid over the present in dots, and the edit
 *                         read as a field of small displacement arrows that the policy follows
 *   C  Denoising bloom    the imagined picture caught mid-sampling: every dot trails the path it took
 *                         out of the noise, words fed in from above, the present below as its input
 * Rendered with `npx remotion still ... susie --props='{"styleframe":"a"}'`.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import React from 'react'
import { CameraRig, DynPoints, DynSegments, mixc, type Pose, projector, Pts, Segs, type V3 } from './gl'
import { gripUV, hash, onPane, type Pane, paneAt, START, SUBGOALS, type V2 } from './geometry'
import { border, COL, dotsOf, drawGhost, drawSolid, EMPTY, gripAt, screenFade, WorldStage, type WorldState } from './world'

const HEADER = { title: 'SuSIE', credit: 'Black et al., 2023' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]
const shadow = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`

export const OPEN: Pose = { pos: [0, 0, 31], target: [0.1, -0.35, 0], fov: 30 }

const Top: React.FC<{ text: string; quote?: boolean }> = ({ text, quote }) => (
  <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, fontSize: quote ? 40 : 36, fontWeight: quote ? 500 : 540, fontStretch: quote ? '90%' : '80%', color: palette.ink, textShadow: shadow }}>{text}</div>
)
const At: React.FC<{ at: [number, number]; text: string; color?: string; dx?: number; dy?: number }> = ({ at, text, color = palette.ink, dx = 26, dy = -22 }) => (
  <div style={{ position: 'absolute', left: Math.min(at[0] + dx, SAFE.right - 330), top: at[1] + dy, fontFamily: FONT, fontSize: 32, fontWeight: 560, fontStretch: '80%', color, textShadow: shadow, whiteSpace: 'nowrap' }}>{text}</div>
)

// ---------------------------------------------------------------------------------------------
// A: corridor of time
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const pose = OPEN
  const p0 = paneAt(0)
  const p1 = paneAt(1)
  const s: WorldState = {
    ...EMPTY,
    t: 0,
    T: 30,
    present: { scene: START, pane: p0, k: 1 },
    ghosts: [{ scene: SUBGOALS[0], key: 'g0', pane: p1, denoise: 1, k: 1 }],
    thread: { a: gripAt(START, p0), b: gripAt(SUBGOALS[0], p1), k: 1, phase: 0.3, reveal: 1, taut: 0.4 },
    field: 0.8,
  }
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('This picture hasn’t happened yet.')} duration={99}>
      <WorldStage state={s} pose={pose} />
      <Top text="“put the pepper in the bowl”" quote />
      <At at={proj(onPane(p1, [-1, -1.04]))} text="Imagined, 11 to 14 steps ahead" color={palette.noise} dx={140} dy={10} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: onion skin, the edit as a displacement field
// ---------------------------------------------------------------------------------------------
export const StyleB: React.FC = () => {
  const pose: Pose = { pos: [0, 0, 22], target: [0, 0, 0], fov: 30 }
  const pane: Pane = { c: [0, 0.35, 0], r: [1, 0, 0], u: [0, 1, 0], hs: 2.25 }
  const fade = screenFade(pose)
  const segs = new Segs(fade)
  const pts = new Pts(fade)
  drawSolid(segs, { scene: START, pane, k: 0.85 })
  drawGhost(pts, segs, { scene: SUBGOALS[0], key: 'b0', pane, denoise: 1, k: 0.9 }, 0)
  // displacement arrows: where the edit moves things, strongest around the gripper
  const g0 = gripUV(START)
  const g1 = gripUV(SUBGOALS[0])
  const D: V2 = [g1[0] - g0[0], g1[1] - g0[1]]
  for (let i = 0; i < 26; i++)
    for (let j = 0; j < 26; j++) {
      const uv: V2 = [-0.94 + (1.88 * i) / 25, -0.94 + (1.88 * j) / 25]
      // a soft band along the path from the gripper to its imagined pose
      const along = Math.max(0, Math.min(1, ((uv[0] - g0[0]) * D[0] + (uv[1] - g0[1]) * D[1]) / (D[0] * D[0] + D[1] * D[1])))
      const near: V2 = [g0[0] + D[0] * along, g0[1] + D[1] * along]
      const w = Math.exp(-((uv[0] - near[0]) ** 2 + (uv[1] - near[1]) ** 2) / 0.05)
      if (w < 0.03) continue
      const len = 0.075 * w
      const n = Math.hypot(D[0], D[1])
      const dir: V2 = [D[0] / n, D[1] / n]
      const a = onPane(pane, uv)
      const b = onPane(pane, [uv[0] + dir[0] * len, uv[1] + dir[1] * len])
      const c = mixc(COL.ember, COL.gold, 1 - w)
      segs.add(a, b, c, 0.25 + 0.6 * w)
      const hl: V2 = [uv[0] + dir[0] * len - (dir[0] - dir[1] * 0.6) * 0.022, uv[1] + dir[1] * len - (dir[1] + dir[0] * 0.6) * 0.022]
      const hr: V2 = [uv[0] + dir[0] * len - (dir[0] + dir[1] * 0.6) * 0.022, uv[1] + dir[1] * len - (dir[1] - dir[0] * 0.6) * 0.022]
      segs.add(b, onPane(pane, hl), c, 0.25 + 0.6 * w)
      segs.add(b, onPane(pane, hr), c, 0.25 + 0.6 * w)
    }
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('A policy that never reads words reaches that picture.')} duration={99}>
      <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={1.0}>
        <CameraRig pose={pose} />
        <DynSegments buf={segs} />
        <DynPoints buf={pts} fov={pose.fov} />
      </DeepStage>
      <Top text="Now, and the edit laid over it" />
      <At at={proj(onPane(pane, g1))} text="Imagined gripper" color={palette.noise} dx={40} dy={10} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: denoising bloom
// ---------------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  const pose: Pose = { pos: [0, 0, 27], target: [0, 0, 0], fov: 30 }
  const big: Pane = { c: [0.55, 1.75, -1], r: [1, 0, 0], u: [0, 1, 0], hs: 2.2 }
  const small: Pane = { c: [-1.85, -2.35, 1], r: [1, 0, 0], u: [0, 1, 0], hs: 0.95 }
  const fade = screenFade(pose)
  const segs = new Segs(fade)
  const pts = new Pts(fade)
  drawSolid(segs, { scene: START, pane: small, k: 0.75 })
  const s = 0.62
  drawGhost(pts, segs, { scene: SUBGOALS[0], key: 'c0', pane: big, denoise: s, k: 1 }, 0)
  // trails: the path each dot took out of the noise, step by step
  const dots = dotsOf('c0', SUBGOALS[0])
  for (let i = 0; i < dots.length; i += 2) {
    const d = dots[i]
    let prev: V3 | null = null
    for (let q = 0; q <= 31; q++) {
      const step = Math.floor(((q / 31) * s) * 50) / 50
      const e = 1 - (1 - step) ** 2.2
      const sig = 0.32 * (1 - step) ** 1.6
      const uv: V2 = [d.r0[0] + (d.uv[0] - d.r0[0]) * e + sig * Math.sin(step * 9.4 + 6.283 * hash(d.n, 1)), d.r0[1] + (d.uv[1] - d.r0[1]) * e + sig * Math.cos(step * 7.9 + 6.283 * hash(d.n, 2))]
      const p = onPane(big, uv)
      if (prev) segs.add(prev, p, mixc(COL.noise, COL.ink, q / 31), 0.06 * (q / 31) ** 1.5)
      prev = p
    }
  }
  // the input picture feeds the edit
  const a = onPane(small, [0.9, 0.9])
  const b = onPane(big, [-0.7, -1])
  for (let i = 0; i < 9; i++) segs.dashed([a[0] + i * 0.04, a[1], a[2]], [b[0] + i * 0.18, b[1], b[2]], COL.muted, 0.18)
  border(segs, small, COL.muted, 0.8)
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('to imagine a few steps ahead.')} duration={99}>
      <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={1.05}>
        <CameraRig pose={pose} />
        <DynSegments buf={segs} />
        <DynPoints buf={pts} fov={pose.fov} />
      </DeepStage>
      <Top text="“put the pepper in the bowl”" quote />
      <At at={proj(onPane(small, [1, -0.2]))} text="Input: the present" color={palette.muted} dx={18} dy={-18} />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC }
