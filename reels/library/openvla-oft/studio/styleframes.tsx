/**
 * Three styleframes for the OpenVLA-OFT reel (ART.md asks for three before animating), each a
 * different visual language for the same idea, token by token against all at once:
 *   A  Corridor of passes  depth counts sequential passes: token-by-token decoding strings the chunk
 *                          56 frames deep, the feedback thread zig-zagging through it, the gripper waiting
 *   B  Score               the chunk as seven staves across eight beats; every note joined to every
 *                          other by string-art chords (bidirectional attention); one bar line struck once
 *   C  Coil                a pass as one turn around the decoder: token by token is a coil of 56 turns,
 *                          one pass is a single ring carrying all 56 values
 * Rendered with `npx remotion still ... openvla-oft --props='{"styleframe":"A"}'` (B, C).
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { COLS, PLAN, POSE, type Pose, ROWS, SLOTS, type V3, order, projector, spline } from './geometry'
import { Ink, InkLayer, mixc, type P2 } from './gl'
import { COL, LOOP, REST, WorldStage, type WorldState } from './world'

const HEADER = { title: 'OpenVLA-OFT', credit: 'Kim, Finn and Liang, 2025' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]
const SHADOW = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`

export const Top: React.FC<{ text: string; color?: string }> = ({ text, color = palette.ink }) => (
  <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, fontSize: 36, fontWeight: 540, fontStretch: '80%', color, textShadow: SHADOW }}>{text}</div>
)
export const At: React.FC<{ at: [number, number]; text: string; color?: string; align?: 'left' | 'right' }> = ({ at, text, color = palette.ink, align = 'left' }) => (
  <div style={{ position: 'absolute', ...(align === 'left' ? { left: Math.min(at[0], SAFE.right - 320) } : { right: 1080 - at[0] }), top: at[1] - 20, fontFamily: FONT, fontSize: 30, fontWeight: 560, fontStretch: '80%', color, textShadow: SHADOW, whiteSpace: 'nowrap' }}>{text}</div>
)

// ---------------------------------------------------------------------------------------------
// A: corridor of passes
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const pose: Pose = POSE.corridor
  const s: WorldState = { ...REST, corridor: 1, written: 41.6, tokens: 1, thread: 1, hist: 1, grid: 0.6, path: 0.35, lit: 0, grip: { u: 0, open: 1, k: 1 } }
  const P = projector(pose)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Eight steps ahead takes 56 passes,')} duration={99}>
      <WorldStage state={s} pose={pose} />
      <Top text="Depth counts passes, one after another" />
      <At at={P([2.3, 2.1, -8.3])} text="56 passes for 8 steps" color={palette.tokens} align="right" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: score, seven staves and string-art chords
// ---------------------------------------------------------------------------------------------
const B = { x0: 150, x1: 930, top: 880, gap: 58 }
const noteXY = (j: number, i: number, v: number): P2 => [B.x0 + ((j + 0.5) * (B.x1 - B.x0)) / COLS, B.top + i * B.gap - v * B.gap * 0.36]
export const StyleB: React.FC = () => {
  const ink = new Ink()
  // staves
  for (let i = 0; i < ROWS; i++) ink.line([B.x0 - 20, B.top + i * B.gap], [B.x1 + 20, B.top + i * B.gap], COL.muted, 0.22)
  for (let j = 0; j <= COLS; j++) {
    const x = B.x0 + (j * (B.x1 - B.x0)) / COLS
    ink.line([x, B.top - 22], [x, B.top + (ROWS - 1) * B.gap + 22], COL.muted, j === 0 || j === COLS ? 0.3 : 0.08)
  }
  // chords: every note to every other, as arcs above the score (string art)
  const notes: P2[] = []
  for (let k = 0; k < SLOTS; k++) {
    const { j, i } = order(k)
    notes.push(noteXY(j, i, PLAN[i][j]))
  }
  const chordC = mixc(COL.ink, COL.mint, 0.5)
  for (let a = 0; a < SLOTS; a++)
    for (let b = a + 1; b < SLOTS; b++) {
      const pa = notes[a]
      const pb = notes[b]
      const lift = 0.55 * Math.abs(pb[0] - pa[0]) + 40
      const pts: P2[] = []
      for (let m = 0; m <= 12; m++) {
        const u = m / 12
        const x = pa[0] + (pb[0] - pa[0]) * u
        const y = pa[1] + (pb[1] - pa[1]) * u - lift * 4 * u * (1 - u)
        pts.push([x, y])
      }
      ink.poly(pts, () => 0.035, () => chordC)
    }
  // the one bar line, struck once: all eight beats lit together
  ink.stroke([[B.x0 - 30, B.top - 40], [B.x1 + 30, B.top - 40]], 2, () => 0.5, () => COL.ink)
  for (let i = 0; i < ROWS; i++) {
    const pts = spline(Array.from({ length: COLS }, (_, j) => [...noteXY(j, i, PLAN[i][j]), 0] as V3), 8).map((p) => [p[0], p[1]] as P2)
    ink.stroke(pts, 2.4, () => 0.65, () => COL.mint)
    for (let j = 0; j < COLS; j++) {
      ink.point(noteXY(j, i, PLAN[i][j]), 16, COL.mint, 1)
      ink.point(noteXY(j, i, PLAN[i][j]), 5, COL.ink, 0.8)
    }
  }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Empty slots that see one another fill in one pass,')} duration={99}>
      <FlatStage bloom={0.95} threshold={0.2}>
        <InkLayer ink={ink} />
      </FlatStage>
      <Top text="Each slot sees every other" />
      <At at={[B.x0 - 20, B.top + ROWS * B.gap + 20]} text="8 steps, 7 numbers each, one pass" color={palette.regression} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: coil, one pass as one turn around the decoder
// ---------------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  const ink = new Ink()
  const pose: Pose = { yaw: 0, pitch: 18 * (Math.PI / 180), s: 1, cx: 0, cy: 0 }
  const P = projector(pose)
  const place = (p: V3, cx: number, cy: number, sc: number): P2 => {
    const q = P(p)
    return [cx + q[0] * sc, cy + q[1] * sc]
  }
  // token by token: a coil of 56 turns climbing the frame (each turn: one pass, fed back)
  const R = 1
  const pitchPerTurn = 0.115
  const coil: P2[] = []
  const N = SLOTS * 40
  for (let m = 0; m <= N; m++) {
    const turn = m / 40
    const a = 2 * Math.PI * turn
    coil.push(place([R * Math.cos(a), turn * pitchPerTurn - 3.2, R * Math.sin(a)], 330, 960, 125))
  }
  ink.poly(coil, (u) => 0.22 + 0.25 * u, () => COL.blue)
  for (let kk = 0; kk < SLOTS; kk++) {
    const turn = kk + 0.25
    const a = 2 * Math.PI * turn
    ink.point(place([R * Math.cos(a), turn * pitchPerTurn - 3.2, R * Math.sin(a)], 330, 960, 125), 12, COL.blue, 0.9)
  }
  // one pass: a single ring carrying all 56 values
  const ringPts: P2[] = []
  for (let m = 0; m <= 240; m++) {
    const a = (2 * Math.PI * m) / 240
    ringPts.push(place([R * Math.cos(a), 0, R * Math.sin(a)], 790, 960, 125))
  }
  ink.stroke(ringPts, 2.2, () => 0.75, () => COL.mint)
  for (let kk = 0; kk < SLOTS; kk++) {
    const a = (2 * Math.PI * kk) / SLOTS
    const { j, i } = order(kk)
    const v = PLAN[i][j]
    const p = place([R * Math.cos(a), 0.18 * v, R * Math.sin(a)], 790, 960, 125)
    ink.point(p, 13, COL.mint, 1)
    ink.line(place([R * Math.cos(a), 0, R * Math.sin(a)], 790, 960, 125), p, COL.mint, 0.5)
  }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('OFT asks for all 56 at once.')} duration={99}>
      <FlatStage bloom={0.95} threshold={0.2}>
        <InkLayer ink={ink} />
      </FlatStage>
      <Top text="One turn of the coil: one pass" />
      <At at={[250, 1300]} text="56 passes" color={palette.tokens} />
      <At at={[730, 1080]} text="1 pass" color={palette.regression} />
    </Frame>
  )
}

/** The loop frame (frame 0 and the last frame), for checking the opening picture on its own. */
export const StyleLoop: React.FC = () => (
  <Frame header={HEADER} honesty={illustration} cues={[]} duration={99}>
    <WorldStage state={LOOP} pose={POSE.face} />
  </Frame>
)

export const STYLES: Record<string, React.FC> = { A: StyleA, B: StyleB, C: StyleC, L: StyleLoop }
