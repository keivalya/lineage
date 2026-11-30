/**
 * Three styleframes for the Decision Transformer reel (ART.md asks for three before animating),
 * each a different visual language for one idea: tag every step with the reward still to come,
 * then ask for success.
 *   A  Strata          the rooms in perspective; runs that earned the reward rise to height 1
 *                      (their return-to-go), the rest stay on the floor at 0; the generated path
 *                      rides the upper layer and falls to 0 at the door; its sentence above
 *   B  Manuscript      the dataset as a page of sentences, one line per run (return, state,
 *                      action tokens); the last line is being written after the prompt 1, with
 *                      the causal context drawn as fine arcs back over the line
 *   C  Unrolled time   every run as a thread through time (key room, empty room, door room)
 *                      at the height of its return-to-go: a dense band at 0, a sparse band at 1
 *                      that falls at the door; the generated thread along the top
 * Rendered with `npx remotion still ... decision-transformer --props='{"styleframe":"a"}'`.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React, { useMemo } from 'react'
import { Lines, SegBuf } from './gl'
import { CAM_TILT, COLS, makeRuns, PATH_RUN, runLength, type Run } from './geometry'
import { pathTokens, runTokens, Sentence } from './sentence'
import { C, DTWorld, k3, SHADOW, type WorldFrame } from './world'

const HEADER = { title: 'Decision Transformer', credit: 'Chen et al., 2021' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]

export const TopLabel: React.FC<{ text: string; alpha?: number; top?: number; swatch?: string }> = ({ text, alpha = 1, top = STAGE.top + 108, swatch }) =>
  alpha > 0.01 ? (
    <div style={{ position: 'absolute', left: SAFE.left, top, fontFamily: FONT, fontSize: 32, fontWeight: 540, fontStretch: '82%', color: palette.ink, opacity: alpha, transform: `translateY(${(1 - alpha) * 6}px)`, display: 'flex', alignItems: 'center', gap: 14, textShadow: SHADOW, whiteSpace: 'nowrap' }}>
      {swatch && <span style={{ width: 30, height: 3, background: swatch, display: 'inline-block', boxShadow: `0 0 8px ${swatch}` }} />}
      {text}
    </div>
  ) : null

// ---------------------------------------------------------------------------------------------
// A: strata
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const runs = useMemo(() => makeRuns(), [])
  const f: WorldFrame = {
    cam: CAM_TILT,
    field: { lift: 1, floor: 0.015, gold: 0.26, goldMix: 1, conn: 0.3, td: { front: -1, amount: 0 }, hi: { run: -1, amount: 0, head: 0 }, alpha: 1 },
    rooms: 1,
    key: 1,
    door: 1.6,
    walkers: null,
    path: { upto: runLength(PATH_RUN), drop: 1, alpha: 1 },
    prompt: 1,
    pulse: 0,
    ticks: 1,
    ghost: 1,
    alpha: 1,
  }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Ask for success, and it predicts the next action.')} duration={99}>
      <DTWorld f={f} runs={runs} />
      <Sentence toks={pathTokens()} shown={999} left={SAFE.left} top={STAGE.top + 70} width={SAFE.right - SAFE.left} alpha={1} arcs={0.6} />
      <TopLabel text="Return-to-go: reward still to come" swatch={palette.diffusion} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: manuscript
// ---------------------------------------------------------------------------------------------
export const StyleB: React.FC = () => {
  const runs = useMemo(() => makeRuns(), [])
  const lines = useMemo(() => {
    const wins = runs.filter((r) => r.success)
    const losses = runs.filter((r) => !r.success)
    // eleven runs, one of which earned the reward (a page-sized sample; the dataset's share is about 3%)
    return [...losses.slice(0, 5), wins[0], ...losses.slice(5, 10)]
  }, [runs])
  const W = SAFE.right - SAFE.left
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('and reads each run like a sentence.')} duration={99}>
      <FlatStage bloom={0.6} threshold={0.3}>
        <Lines buf={new SegBuf(10)} />
      </FlatStage>
      {lines.map((r, i) => (
        <Sentence key={i} toks={runTokens(r)} shown={60} left={SAFE.left} top={480 + i * 58} width={W} alpha={r.success ? 1 : 0.42} />
      ))}
      <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: 480 + 11 * 58 + 10, height: 1, background: palette.hairline }} />
      <Sentence toks={pathTokens()} shown={3 * 9 + 0.6} left={SAFE.left} top={480 + 12 * 58 + 30} width={W} alpha={1} arcs={1} bigFirst />
      <TopLabel text="One line per run, return first" top={STAGE.top + 40} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: unrolled time
// ---------------------------------------------------------------------------------------------
const X0 = 170
const X1 = 940
const Y_ZERO = 1180
const Y_ONE = 640
/** A run as a polyline in screen units: time across (three equal room spans), height = return-to-go, wiggle = column in the room. */
function unrolled(run: Run, lift: number): [number, number, number][] {
  const out: [number, number, number][] = []
  const span = (X1 - X0) / 3
  const level = run.success ? lift : 0
  run.rooms.forEach((cells, k) => {
    cells.forEach((c, i) => {
      const x = X0 + span * (k + (i / Math.max(1, cells.length - 1)) * 0.92)
      const y = (level ? Y_ONE : Y_ZERO) - (c[0] / (COLS - 1)) * 150
      out.push([(x - 540) / 120, (960 - y) / 120, 0])
    })
  })
  if (run.success) {
    const last = out[out.length - 1]
    out.push([last[0], (960 - Y_ZERO) / 120 - 0.02, 0])
  }
  return out
}
export const StyleC: React.FC = () => {
  const runs = useMemo(() => makeRuns(), [])
  const buf = useMemo(() => {
    const b = new SegBuf(130000)
    runs.forEach((r) => b.poly(unrolled(r, 1), () => (r.success ? k3(C.gold, 0.22) : k3(C.lav, 0.012))))
    const path = unrolled(PATH_RUN, 1)
    for (const dy of [-0.004, 0, 0.004]) b.poly(path.map(([x, y, z]) => [x, y + dy, z]), () => k3(C.white, 0.9))
    // room dividers and the two levels
    for (let k = 1; k < 3; k++) {
      const x = (X0 + ((X1 - X0) / 3) * k - 0.04 * ((X1 - X0) / 3) - 540) / 120
      b.seg([x, (960 - 520) / 120, 0], [x, (960 - 1250) / 120, 0], k3(C.hair, 1.5))
    }
    return b
  }, [runs])
  const room = (k: number) => X0 + ((X1 - X0) / 3) * (k + 0.46)
  const lab: React.CSSProperties = { position: 'absolute', top: 1262, fontFamily: FONT, fontSize: 27, fontWeight: 500, fontStretch: '82%', color: palette.muted, transform: 'translateX(-50%)' }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Decision Transformer tags every step with the reward to come,')} duration={99}>
      <FlatStage bloom={0.85} threshold={0.2}>
        <Lines buf={buf} />
      </FlatStage>
      <div style={{ ...lab, left: room(0) }}>key room</div>
      <div style={{ ...lab, left: room(1) }}>empty room</div>
      <div style={{ ...lab, left: room(2) }}>door room</div>
      <div style={{ position: 'absolute', left: 124, top: Y_ONE - 120, fontFamily: FONT, fontSize: 32, fontWeight: 620, color: palette.diffusion, textShadow: SHADOW }}>1</div>
      <div style={{ position: 'absolute', left: 124, top: Y_ZERO - 120, fontFamily: FONT, fontSize: 32, fontWeight: 620, color: palette.muted, textShadow: SHADOW }}>0</div>
      <TopLabel text="Return-to-go: reward still to come" swatch={palette.diffusion} top={STAGE.top + 40} />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC }
