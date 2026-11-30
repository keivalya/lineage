/**
 * Three styleframes for the DreamZero reel (ART.md asks for three before animating), each a
 * different visual language for the same idea: one model predicts the next frames and the robot's
 * actions together, from one noise.
 *   A  Tower of time       each picture lies flat at its moment, height is time; the prediction is a
 *                          slab of pink frames above the present with two orange worldlines (the
 *                          actions) running through it (A2: the same, mid-core, braids behind)
 *   B  Score               an editorial timeline: a strip of predicted frames above two beaded action
 *                          traces, six beads under each frame, one noise dial for both
 *   C  Chronophotograph    one picture face-on, the predicted future laid over it as a multiple
 *                          exposure, the gripper paths beaded on the picture plane
 * Rendered with `npx remotion still ... dreamzero --props='{"styleframe":"a"}'`.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { ACTIONS, CHUNK_S, FRAMES, type P2, type Pose, type V2, movingStrokes, onSheet, projector, RISE, stillStrokes, taskAt, tauAt } from './geometry'
import { Ink, InkLayer, mixc } from './gl'
import { COL, WorldStage, type WorldState } from './world'

const HEADER = { title: 'DreamZero', credit: 'Ye et al., NVIDIA, 2026' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]
const shadow = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`

/** The opening and closing view: a three-quarter view from above, the tower rising to the top of the stage. */
export const OPEN: Pose = { pos: [3.0, 12.4, 24.5], target: [0, 1.2, 0], fov: 27.5 }
/** Pulled back and risen, so the forest of worldlines opens up behind the tower. */
export const WIDE: Pose = { pos: [5.0, 15.5, 33], target: [0, 1.0, -3], fov: 31 }
/** Pushed in to the present, for the baseline's reach and grasp. */
export const NEAR: Pose = { pos: [2.4, 9.6, 16.5], target: [0, 0.1, 0], fov: 27 }

export const Top: React.FC<{ text: string; quote?: boolean; swatches?: boolean; o?: number }> = ({ text, quote, swatches, o = 1 }) => (
  <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, display: 'flex', alignItems: 'center', gap: 14, textShadow: shadow }}>
    {swatches && <span style={{ width: 34, height: 0, borderTop: `3px dashed #FFB3DF`, display: 'inline-block' }} />}
    {swatches && <span style={{ width: 12, height: 12, borderRadius: 6, background: palette.flow, display: 'inline-block', marginRight: 4, boxShadow: `0 0 8px ${palette.flow}` }} />}
    <div style={{ fontSize: quote ? 40 : 34, fontWeight: quote ? 500 : 540, fontStretch: quote ? '90%' : '80%', color: palette.ink, letterSpacing: '0.005em' }}>{text}</div>
  </div>
)
export const Tick: React.FC<{ at: P2; text: string; color?: string; o?: number; anchor?: 'left' | 'right' }> = ({ at, text, color = palette.muted, o = 1, anchor = 'left' }) => (
  <div style={{ position: 'absolute', left: anchor === 'left' ? at[0] + 14 : undefined, right: anchor === 'right' ? 1080 - at[0] + 14 : undefined, top: at[1] - 17, fontFamily: FONT, fontSize: 27, fontWeight: 520, fontStretch: '80%', color, opacity: o, textShadow: shadow, whiteSpace: 'nowrap' }}>{text}</div>
)

// ---------------------------------------------------------------------------------------------
// A: tower of time
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const s: WorldState = {
    t: 0,
    now: 0,
    present: { k: 1 },
    dreams: [{ at: 0, denoise: 1, k: 1 }],
    forest: null,
    dial: 0,
    vla: 0,
    pose: OPEN,
    gain: 1,
  }
  const P = projector(OPEN)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Untie the shoelace.')} duration={99}>
      <WorldStage state={s} />
      <Top text="“untie the shoelace”" quote />
      <Tick at={P.px(onSheet([1, 1], 0))} text="now" />
      <Tick at={P.px(onSheet([1, 1], CHUNK_S * RISE))} text="+1.6 s" color="#FFB3DF" />
    </Frame>
  )
}


/** A, mid-core: the forest behind, the dream half condensed, one dial for frames and actions. */
export const StyleA2: React.FC = () => {
  const s: WorldState = { t: 0, now: 0, present: { k: 1 }, dreams: [{ at: 0, denoise: 0.56, k: 1 }], forest: { k: 1, rise: 1, pulse: 0.5 }, dial: 1, vla: 0, pose: WIDE, gain: 1 }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('frames and actions sharpening together.')} duration={99}>
      <WorldStage state={s} />
      <Top text="Frames and actions, one noise level" swatches />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: score — predicted frames over two beaded action traces
// ---------------------------------------------------------------------------------------------
export const StyleB: React.FC = () => {
  const ink = new Ink()
  const X0 = 250
  const X1 = 960
  const cell = (X1 - X0) / FRAMES
  const thumb = cell * 0.86
  const yF = 600 // centre of the frame strip
  // the present, solid, to the left of the strip (smaller)
  const pic = (cx: number, cy: number, half: number, tau: number, c: [number, number, number] | null, k: number, still: boolean) => {
    const task = taskAt(tau)
    const map = (uv: V2): P2 => [cx + uv[0] * half, cy - uv[1] * half]
    for (const st of [...(still ? stillStrokes(task) : []), ...movingStrokes(task)]) {
      const col = c ?? (st.kind === 'bow' || st.kind === 'lace' ? COL.coral : st.kind === 'shoe' ? COL.muted : COL.ink)
      ink.poly(st.pts.map(map), col, (st.kind === 'shoe' ? 0.4 : 0.85) * k, st.closed)
    }
    const cs: P2[] = [[cx - half, cy - half], [cx + half, cy - half], [cx + half, cy + half], [cx - half, cy + half]]
    for (let e = 0; e < 4; e++) ink.dashed(cs[e], cs[(e + 1) % 4], c ?? COL.ink, 0.4 * k, 5, 5)
  }
  for (let f = 1; f <= FRAMES; f++) {
    const sec = (f * CHUNK_S) / FRAMES
    pic(X0 + (f - 0.5) * cell, yF, thumb / 2, tauAt(sec), COL.video, 0.9, f === FRAMES)
  }
  pic(170, yF, thumb / 2, tauAt(0), null, 1, true)
  // action traces: horizontal = time, vertical = gripper's sideways position (left above, right below)
  const traceY = (arm: number, u: number) => (arm === 0 ? 900 + u * 150 : 1090 - u * 150)
  for (const arm of [0, 1]) {
    const pts: P2[] = []
    for (let j = 0; j <= ACTIONS; j++) {
      const sec = (j * CHUNK_S) / ACTIONS
      const task = taskAt(tauAt(sec))
      const g = arm === 0 ? task.gL : task.gR
      const p: P2 = [X0 + (X1 - X0) * (j / ACTIONS), traceY(arm, arm === 0 ? g[0] + 0.6 : 0.6 - g[0])]
      pts.push(p)
      if (j > 0) ink.point(p, 7, COL.flow, 0.95)
    }
    ink.stroke(pts, 2.4, () => 0.75, () => COL.flow)
  }
  // alignment: one frame per six actions
  for (let f = 0; f <= FRAMES; f++) {
    const x = X0 + f * cell
    ink.line([x, yF + thumb / 2 + 14], [x, 1180], COL.muted, f === 0 || f === FRAMES ? 0.35 : 0.14)
  }
  ink.line([X0, 1200], [X1, 1200], COL.muted, 0.5)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('frames and actions sharpening together.')} duration={99}>
      <FlatStage bloom={1.0} threshold={0.2}>
        <InkLayer ink={ink} />
      </FlatStage>
      <Top text="Frames and actions, one noise level" swatches />
      <Tick at={[X0 - 14, 1200]} text="now" anchor="right" />
      <Tick at={[X1 - 14, 1236]} text="+1.6 s" anchor="right" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: chronophotograph — the future as a multiple exposure over one picture
// ---------------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  const ink = new Ink()
  const cx = 540
  const cy = 830
  const half = 400
  const map = (uv: V2): P2 => [cx + uv[0] * half, cy - uv[1] * half * 0.92]
  const now = taskAt(tauAt(0))
  for (const st of [...stillStrokes(now), ...movingStrokes(now)]) {
    const col = st.kind === 'bow' || st.kind === 'lace' ? COL.coral : st.kind === 'shoe' ? mixc(COL.ink, COL.muted, 0.4) : COL.ink
    ink.poly(st.pts.map(map), col, st.kind === 'shoe' ? 0.45 : 0.9, st.closed)
  }
  for (let f = 1; f <= 2 * FRAMES; f++) {
    const sec = (f * CHUNK_S) / FRAMES
    const k = 0.62 * (1 - (f - 1) / (2 * FRAMES)) + 0.12
    for (const st of movingStrokes(taskAt(tauAt(sec)))) {
      if (st.kind === 'arm') continue
      ink.poly(st.pts.map(map), mixc(COL.video, COL.noise, f / (2 * FRAMES)), (st.kind === 'bow' ? 0.5 : 0.32) * k, st.closed)
    }
  }
  for (const arm of [0, 1]) {
    const pts: P2[] = []
    for (let j = 0; j <= 2 * ACTIONS; j++) {
      const task = taskAt(tauAt((j * CHUNK_S) / ACTIONS))
      const p = map(arm === 0 ? task.gL : task.gR)
      pts.push(p)
      if (j > 0) ink.point(p, 6, COL.flow, j <= ACTIONS ? 0.9 : 0.45)
    }
    ink.stroke(pts, 2, (u) => 0.8 - 0.4 * u, () => COL.flow)
  }
  const cs: P2[] = [map([-1, -1]), map([1, -1]), map([1, 1]), map([-1, 1])]
  for (let e = 0; e < 4; e++) ink.line(cs[e], cs[(e + 1) % 4], COL.muted, 0.4)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('It dreams what comes next,')} duration={99}>
      <FlatStage bloom={1.0} threshold={0.2}>
        <InkLayer ink={ink} />
      </FlatStage>
      <Top text="“untie the shoelace”" quote />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, a2: StyleA2, b: StyleB, c: StyleC }
