/**
 * Three styleframes for the SimpleVLA-RL reel (ART.md asks for three before animating), each a
 * different visual language for one idea: a group of tries scored only 1 or 0, compared with its
 * own average, pulls the policy toward what worked.
 *   A  Rollouts      the table in perspective: the blue demonstration, a faint cloud of possible
 *                    tries, the group of eight in gold (1) and slate (0); the group strip above
 *                    re-hangs the bits from their average
 *   B  Strata        the eight tries unrolled as threads over task progress, each lifted to the
 *                    height of its advantage above or below a sheet at the group's average
 *   C  Landscape     the policy's history: the carry-height token's distribution after every group,
 *                    as ridgelines receding in depth, the push bin rising beside the lift bins
 * Rendered with `npx remotion still ... simplevla-rl --props='{"styleframe":"a"}'`.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React, { useMemo } from 'react'
import { advantages, BINS, type Cam, cloudSeeds, probs, projector, T_ROLLOUT, toPx, training, tryPath, type V3 } from './geometry'
import { Lines, PtBuf, SegBuf, Sprites, StrokeBuf, Strokes } from './gl'
import { Strip } from './strip'
import { C, k3, SHADOW, type TryDraw, World, type WorldFrame } from './world'

const HEADER = { title: 'SimpleVLA-RL', credit: 'Li et al., 2025' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]

export const TopLabel: React.FC<{ text: string; alpha?: number; top?: number; swatch?: string; dashed?: boolean }> = ({ text, alpha = 1, top = STAGE.top, swatch, dashed }) =>
  alpha > 0.01 ? (
    <div style={{ position: 'absolute', left: SAFE.left, top, fontFamily: FONT, fontSize: 32, fontWeight: 540, fontStretch: '82%', color: palette.ink, opacity: alpha, transform: `translateY(${(1 - alpha) * 6}px)`, display: 'flex', alignItems: 'center', gap: 14, textShadow: SHADOW, whiteSpace: 'nowrap' }}>
      {swatch && <span style={{ width: 34, height: 0, borderTop: `4px ${dashed ? 'dashed' : 'solid'} ${swatch}`, display: 'inline-block', boxShadow: `0 0 8px ${swatch}` }} />}
      {text}
    </div>
  ) : null

/** Draws for group k's tries: gold for 1, slate for 0. */
export function groupDraws(k: number, glowWin = 1, glowLose = 0.5): TryDraw[] {
  const g = training().groups[k]
  return g.tries.map((t, i) => {
    const tr = tryPath(t, 0.12, 31 * k + i + 5)
    return { tr, reveal: 1, head: null, color: tr.ok ? C.gold : C.slate, glow: tr.ok ? glowWin : glowLose, width: tr.ok ? 3.4 : 2.2, end: 1 }
  })
}

// ---------------------------------------------------------------------------------------------
// A: rollouts
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const seeds = useMemo(() => cloudSeeds(150), [])
  const tr = training()
  const f: WorldFrame = {
    alpha: 1,
    table: 1,
    demo: { amount: 0.5, reveal: 1, head: null },
    cloud: { pol: tr.snapshots[0], T: T_ROLLOUT, seeds, amount: 1, tint: 1, pushFocus: 0, liftFocus: 0 },
    tries: groupDraws(0),
    ringFlash: 0.3,
  }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt("Tries that beat their group's average become more likely.")} duration={99}>
      <World f={f} />
      <Strip rewards={[...tr.groups[0].rewards].sort((a, b) => a - b)} rehang={1} alpha={1} line={1} signs={1} />
      <TopLabel text="The group is its own baseline" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: strata
// ---------------------------------------------------------------------------------------------
const CAM_B: Cam = { eye: [0.2, 5.2, 11.5], target: [0.0, 0.1, 0.0], f: 12.5, shift: [0, -1.6] }
export const StyleB: React.FC = () => {
  const tr = training()
  const g = tr.groups[0]
  const adv = advantages(g.rewards)
  const demo = tryPath({ contact: 4, carry: 4, px: 4, pz: 4 }, 0, 0, 80)
  const P = projector(CAM_B)
  const S = (p: V3): [number, number, number] => {
    const s = P(p)
    return [s[0], s[1], 0]
  }
  const segs = new SegBuf(20000)
  const strokes = new StrokeBuf(6000)
  const pts = new PtBuf(200)
  const lanes = g.tries.length
  const laneZ = (i: number) => -2.4 + (4.8 * i) / (lanes - 1)
  // the sheet at the group's average: a hairline grid
  for (let x = -3.6; x <= 3.61; x += 0.4) segs.seg(S([x, 0, -2.8]), S([x, 0, 2.8]), k3(C.hair, 1.1))
  for (let z = -2.8; z <= 2.81; z += 0.4) segs.seg(S([-3.6, 0, z]), S([3.6, 0, z]), k3(C.hair, 1.1))
  // a faint cloud of possible tries on the sheet
  const seeds = cloudSeeds(120)
  // each thread: progress along the try (x), lateral deviation from the demonstration (z wiggle), height = advantage
  g.tries.forEach((t, i) => {
    const tp = tryPath(t, 0.12, 5 + i, 80)
    const h = adv[i] * 0.9
    const pts3: V3[] = tp.path.map((p, j) => {
      const u = j / (tp.path.length - 1)
      const d = demo.path[Math.min(demo.path.length - 1, j)]
      const dev = (p[0] - d[0]) * 0.6 + (p[2] - d[2]) * 0.6
      return [-3.6 + 7.2 * u * (tp.missed ? 0.55 : 1), h * Math.min(1, u * 4), laneZ(i) + dev]
    })
    const sp = pts3.map(S)
    const col = tp.ok ? C.gold : C.slate
    strokes.poly(sp, tp.ok ? 10 : 6, () => k3(col, tp.ok ? 0.14 : 0.08))
    strokes.poly(sp, tp.ok ? 3.2 : 2, () => k3(col, tp.ok ? 0.95 : 0.6))
    // a stem down (or up) to the sheet at the end: the advantage as a length
    const e = pts3[pts3.length - 1]
    for (let s = 0; s < 10; s++) segs.seg(S([e[0], (h * s) / 10, e[2]]), S([e[0], (h * (s + 0.5)) / 10, e[2]]), k3(col, 0.7))
    pts.add(S(e), k3(col, tp.ok ? 1.1 : 0.7), tp.ok ? 18 : 10)
  })
  seeds.forEach((cs, i) => {
    const lane = laneZ(i % lanes) + ((i * 0.618) % 1 - 0.5) * 0.5
    const line: [number, number, number][] = []
    for (let j = 0; j <= 40; j++) line.push(S([-3.6 + (7.2 * j) / 40, 0, lane + 0.12 * Math.sin(j * 0.4 + i)]))
    segs.poly(line, () => k3(C.ember, 0.05))
  })
  const zero = toPx(...(S([3.75, 0, -2.8]).slice(0, 2) as [number, number]))
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt("Tries that beat their group's average become more likely.")} duration={99}>
      <FlatStage bloom={0.9} threshold={0.2}>
        <Lines buf={segs} />
        <Strokes buf={strokes} />
        <Sprites buf={pts} />
      </FlatStage>
      <div style={{ position: 'absolute', left: zero[0] - 150, top: zero[1] - 60, fontFamily: FONT, fontSize: 26, color: palette.ink, textShadow: SHADOW }}>group average</div>
      <TopLabel text="Height: reward minus the group's average" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: landscape
// ---------------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  const tr = training()
  const segs = new SegBuf(30000)
  const X0 = 170
  const X1 = 910
  const Ybase = 1180
  const rows = tr.snapshots.length
  const depth = 560 // px from the front ridge to the back one
  // carry token, 6 bins, smoothed into a ridge with a narrow kernel; each row shifted up and in
  const ridge = (p: number[], n = 160) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const x = (i / n) * (p.length - 1)
      let v = 0
      p.forEach((pb, b) => (v += pb * Math.exp(-((x - b) ** 2) / (2 * 0.16 ** 2))))
      return v
    })
  for (let k = rows - 1; k >= 0; k--) {
    const p = probs(tr.snapshots[k].carry, 1)
    const r = ridge(p)
    const u = k / (rows - 1)
    const y0 = Ybase - depth * u
    const shrink = 1 - 0.28 * u
    const cx = (X0 + X1) / 2
    const line: [number, number, number][] = r.map((v, i) => {
      const x = cx + (X0 + ((X1 - X0) * i) / (r.length - 1) - cx) * shrink
      const y = y0 - v * 330 * shrink
      return [(x - 540) / 120, (960 - y) / 120, 0]
    })
    const col = k === 0 ? C.demo : k === rows - 1 ? C.gold : C.ink
    segs.poly(line, (q) => k3(col, (k === 0 || k === rows - 1 ? 0.9 : 0.22) * (0.5 + 0.5 * Math.sin(Math.PI * q) ** 0.3)))
  }
  const binX = (b: number) => X0 + ((X1 - X0) * b) / (BINS.carry - 1)
  const lab: React.CSSProperties = { position: 'absolute', top: Ybase + 18, fontFamily: FONT, fontSize: 27, fontWeight: 500, fontStretch: '85%', color: palette.muted, transform: 'translateX(-50%)', textShadow: SHADOW }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt("Tries that beat their group's average become more likely.")} duration={99}>
      <FlatStage bloom={0.85} threshold={0.2}>
        <Lines buf={segs} />
      </FlatStage>
      <div style={{ ...lab, left: binX(0) }}>push</div>
      <div style={{ ...lab, left: (binX(1) + binX(5)) / 2 }}>lift, higher to the right</div>
      <div style={{ position: 'absolute', left: SAFE.left, top: Ybase - depth - 120, fontFamily: FONT, fontSize: 26, color: palette.diffusion, textShadow: SHADOW }}>after 40 groups</div>
      <div style={{ position: 'absolute', right: 1080 - SAFE.right, top: Ybase - 70, fontFamily: FONT, fontSize: 26, color: palette.field, textShadow: SHADOW }}>after imitation</div>
      <TopLabel text="How high to carry: one token's odds" />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC }
