/**
 * Three styleframes for the PerAct reel (ART.md asks for three before animating), each a different
 * visual language for the same idea, the next best voxel:
 *   A  Luminous lattice   the voxelized scene in shaded cells, a cloud of blue scores and one lit
 *                         cell with crosshairs to the grid's faces: an action as a coordinate
 *   B  Tomography         the grid sliced into exploded horizontal sections; occupancy and score
 *                         per slice; one cell lit, threaded through every slice
 *   C  Attention filigree the 8000 patches and the instruction's words drawn up into a ring of
 *                         latents by thousands of fine lines: the whole scene read at once
 * Rendered with `npx remotion still ... peract --props='{"styleframe":"a"}'`.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import React from 'react'
import { CameraRig, CubeMesh, Cubes, DynPoints, DynSegments, Glow, type GlowSpec, mixc, Pts, Segs } from './gl'
import { CELL, CELLS, cellVox, DETECT1, type Pose, projector, SCORE_CELLS, SCORES, W, WORDS } from './geometry'
import { COL, REST, WORD_ANCHORS, WorldStage, type WorldState } from './world'

const HEADER = { title: 'PerAct', credit: 'Shridhar et al., CoRL 2022' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]
const shadow = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`

export const POSES = {
  open: { pos: [16, 11.5, 36], target: [0.1, -0.75, 0.3], fov: 22 } as Pose,
  work: { pos: [13.5, 8.2, 31], target: [0.15, -0.55, 0.8], fov: 21 } as Pose,
  wide: { pos: [14, 16, 40], target: [0, 0.3, 0], fov: 24 } as Pose,
}

const Top: React.FC<{ text: string }> = ({ text }) => <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, fontSize: 36, fontWeight: 540, fontStretch: '80%', color: palette.ink, textShadow: shadow }}>{text}</div>
const At: React.FC<{ at: [number, number]; text: string; color?: string }> = ({ at, text, color = palette.ink }) => (
  <div style={{ position: 'absolute', left: Math.min(at[0] + 26, SAFE.right - 300), top: at[1] - 22, fontFamily: FONT, fontSize: 32, fontWeight: 560, fontStretch: '80%', color, textShadow: shadow }}>{text}</div>
)

// ---------------------------------------------------------------------------------------------
// A: luminous lattice
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const pose = POSES.work
  const s: WorldState = { ...REST, t: 0, T: 30, cloud: 1, scoreTint: 0.8, grip: { p: [62, 52, 80], open: 1, k: 1 }, path: { pts: [[78, 80, 90], [70, 66, 86], [60, 50, 78], [51, 42, 72], [51, 42, 64]], reveal: 1, k: 1 } }
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('The brightest becomes the next move.')} duration={99}>
      <WorldStage state={s} pose={pose} />
      <Top text="“open the middle drawer”" />
      <At at={proj(W(...DETECT1))} text="Next best voxel" color={palette.tokens} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: tomography, exploded horizontal sections through the grid
// ---------------------------------------------------------------------------------------------
const SLICES = [21, 31, 41, 51, 61] // voxel heights through the three handles and between them
export const StyleB: React.FC = () => {
  const pose: Pose = { pos: [9.5, 12.5, 19], target: [0, 0.2, 0.4], fov: 25 }
  const segs = new Segs()
  const pts = new Pts()
  const cubes = new Cubes(9000)
  const glows: GlowSpec[] = []
  const gapY = 1.05 // world spacing between exploded slices
  const yOf = (k: number) => (k - 2) * gapY
  SLICES.forEach((sy, k) => {
    const y = yOf(k)
    const H = 2.5
    const c = mixc(COL.ink, COL.field, 0.35)
    segs.line([[-H, y, -H], [H, y, -H], [H, y, H], [-H, y, H], [-H, y, -H]], () => 0.32, () => c)
    for (let g = 1; g < 20; g++) {
      const v = -H + (2 * H * g) / 20
      segs.add([v, y, -H], [v, y, H], c, 0.035)
      segs.add([-H, y, v], [H, y, v], c, 0.035)
    }
    // occupancy at this height: cabinet and handle cells whose row is nearest the slice
    for (const cell of CELLS) {
      if (cell.kind === 'table') continue
      if (Math.abs(cellVox(cell.c[1]) - sy) > 1) continue
      const p = W(cellVox(cell.c[0]), 50, cellVox(cell.c[2]))
      cubes.add([p[0], y + 0.012, p[2]], [CELL * 0.86, 0.02, CELL * 0.86], cell.kind === 'handle' ? mixc(COL.coral, COL.ink, 0.3) : COL.coral, cell.kind === 'handle' ? 0.9 : 0.5)
    }
    // scores at this height
    SCORE_CELLS.forEach((sc, i) => {
      if (Math.abs(sc.v[1] - sy) > 1) return
      const q = SCORES.whole[i]
      if (q < 0.06) return
      const p = W(sc.v[0], 50, sc.v[2])
      cubes.add([p[0], y + 0.03, p[2]], [CELL * 0.8, 0.02, CELL * 0.8], COL.blue, 0.15 + 0.6 * Math.min(1, q))
    })
  })
  // the detection threads every slice
  const d = W(...DETECT1)
  segs.add([d[0], yOf(-0.6), d[2]], [d[0], yOf(4.6), d[2]], mixc(COL.blue, COL.ink, 0.5), 0.6)
  const dy = yOf(2)
  cubes.add([d[0], dy + 0.05, d[2]], [CELL * 1.1, 0.06, CELL * 1.1], mixc(COL.blue, COL.ink, 0.55), 1.4)
  glows.push({ at: [d[0], dy + 0.05, d[2]], k: 1.1, w: 1.2, color: COL.blue })
  for (let k = 0; k < 5; k++) pts.add([d[0], yOf(k) + 0.03, d[2]], 0.14, COL.ink, k === 2 ? 0 : 0.5)
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Each voxel receives a score.')} duration={99}>
      <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={1.1}>
        <CameraRig pose={pose} />
        <CubeMesh buf={cubes} />
        <DynSegments buf={segs} />
        <DynPoints buf={pts} fov={pose.fov} />
        {glows.map((g, i) => (
          <Glow key={i} {...g} />
        ))}
      </DeepStage>
      <Top text="Five slices through the grid" />
      <At at={proj([d[0], dy, d[2]])} text="Next best voxel" color={palette.tokens} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: attention filigree
// ---------------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  const pose = POSES.wide
  const s: WorldState = { ...REST, t: 0, T: 30, detects: [], latents: 1, attnIn: 0.92, attnOut: 0, words: 1, lattice: 1.6, scene: 0.75, spin: 0.3 }
  const proj = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('every voxel and every word.')} duration={99}>
      <WorldStage state={s} pose={pose} />
      <Top text="8,000 voxel patches + 77 word tokens" />
      {WORDS.map((w, i) => {
        const [x, y] = proj(WORD_ANCHORS[i])
        return (
          <div key={w} style={{ position: 'absolute', left: x - 80, width: 160, top: y - 52, textAlign: 'center', fontFamily: FONT, fontSize: 30, fontWeight: 520, fontStretch: '85%', color: palette.ink, textShadow: shadow }}>
            {w}
          </div>
        )
      })}
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC }
