/**
 * Three styleframes for FAST's one idea (a second of motion is a few frequencies, so a few tokens
 * can carry it), each in a different visual language:
 *   A  Spectral waterfall  the elbow's second peeled into its cosine lanes receding in depth,
 *                          most lying still; front to back is the flattening order
 *   B  Coefficient field   the 2 x 40 coefficient matrix as an oblique field of pins, most of them
 *                          zero, a thread through the low columns; the binned tape above for scale
 *   C  Convergent filigree the gripper's path rebuilt from 1, 2, 3 ... frequencies, nested curves
 *                          converging onto the motion, with the arm in front
 */
import { Frame } from '@lineage/Frame'
import { FONT, loadFonts } from '@lineage/fonts'
import { Label } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { BAND, type Rgb, type V2, armPose, bins, capsulePts, capsuleSlots, elbow, flattened, lerp, partial, spectra, toPx } from './geometry'
import { Lines, PtBuf, SegBuf, Sprites } from './gl'
import { C, FastWorld, type WorldFrame } from './world'

const header = { title: 'FAST', credit: 'Pertsch et al., 2025' }
const honesty = [{ start: 0, end: 10, label: 'Conceptual illustration', kind: 'illustration' as const }]
const cue = (text: string) => [{ index: 1, scene: 'core', start: 0, end: 10, text }]
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const always = { start: -1, end: 99 }

export const baseFrame = (): WorldFrame => ({
  alpha: 1,
  tilt: 0,
  axis: 1,
  target: 1,
  rate: 50,
  beads: 1,
  pred: { amount: 1, collapse: 0, kMax: null, ghosts: 0 },
  playhead: 0.42,
  playheadAlpha: 1,
  tape: 0,
  tapeFill: 0,
  zoom: { open: 0, ghost: 0, rings: 0 },
  peel: 0,
  rounding: 0,
  laneAlpha: 1,
  rise: 0,
  merge: 0,
  capsules: 1,
  lit: 7,
  arm: 1,
  armQ: [0, 0],
})

// ----- A: spectral waterfall -------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  loadFonts()
  const f: WorldFrame = { ...baseFrame(), tilt: 1, axis: 0, beads: 0, pred: { amount: 0, collapse: 0, kMax: null, ghosts: 0 }, playheadAlpha: 0, peel: 1, rounding: 0.55, capsules: 0, arm: 0 }
  return (
    <Frame header={header} honesty={honesty} cues={cue('A cosine transform rewrites each joint as a few frequencies.')} duration={10}>
      <FastWorld f={f} />
      <Label text="Frequencies of each joint" span={always} t={1} swatch={{ color: palette.ink }} />
    </Frame>
  )
}

// ----- B: coefficient field ----------------------------------------------------------------------------
export const StyleB: React.FC = () => {
  loadFonts()
  const S = spectra()
  const segs = new SegBuf()
  const pts = new PtBuf()
  const COLS = 40
  // oblique grid: columns (frequency) recede to the upper right, the shoulder row lies in front
  const origin: V2 = [-2.9, 0.55]
  const col: V2 = [0.142, 0.05]
  const row: V2 = [-0.25, -1.45]
  const at = (r: number, c: number): V2 => [origin[0] + c * col[0] + r * row[0], origin[1] + c * col[1] + r * row[1]]
  const maxI = Math.max(...S.map((s) => Math.max(...s.ints.map(Math.abs))))
  for (let r = 0; r < 2; r++) {
    const a = at(r, 0)
    const b = at(r, COLS - 1)
    segs.seg([a[0], a[1], 1.9], [b[0], b[1], 1.9], k3(C.hair, 1.8))
    for (let c = 0; c < COLS; c++) {
      const v = S[r].ints[c]
      const p = at(r, c)
      const h = Math.sign(v) * Math.pow(Math.abs(v) / maxI, 0.6) * 1.05
      if (v === 0) pts.add([p[0], p[1], 2], k3(C.hair, 2.4), 5)
      else {
        segs.seg([p[0], p[1], 2], [p[0], p[1] + h, 2], k3(C.fast, 0.95))
        pts.add([p[0], p[1] + h, 2.2], k3(C.fast, 1), 12)
      }
    }
  }
  // the zigzag thread: low frequencies first, joints alternating
  const flat = flattened()
  segs.poly(flat.map((e) => [...at(e.joint, e.k), 2.3] as [number, number, number]), (u) => k3(C.ember, 0.35 + 0.55 * (1 - u)))
  // the binned tape at 800 a second for scale, and the seven capsules
  bins(elbow, 800).forEach((_, i) => {
    const x = lerp(BAND.x0, BAND.x1, (i + 0.5) / 800)
    segs.seg([x, BAND.y + 0.18, 2], [x, BAND.y + 0.52, 2], k3(C.bins, 0.07))
  })
  capsuleSlots().forEach((cs) => segs.poly2(capsulePts([cs.c[0], cs.c[1] - 0.42], cs.w, 0.4, 8), 2, () => k3(C.fast, 0.95)))
  return (
    <Frame header={header} honesty={honesty} cues={cue('Round away the rest, then merge repeats.')} duration={10}>
      <FlatStage bloom={1.0} threshold={0.15}>
        <Lines buf={segs} cap={6000} />
        <Sprites buf={pts} cap={200} />
      </FlatStage>
      <Label text="Low frequencies first" span={always} t={1} swatch={{ color: palette.ember }} />
      {(['elbow', 'shoulder'] as const).map((name, r) => {
        const [x, y] = toPx(...at(r, 0))
        return <div key={name} style={{ position: 'absolute', left: x - 6, top: y + 18, fontFamily: FONT, fontSize: 27, fontWeight: 500, fontStretch: '82%', color: palette.muted }}>{name}</div>
      })}
    </Frame>
  )
}

// ----- C: convergent filigree -------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  loadFonts()
  const segs = new SegBuf()
  const NT = 160
  const wrist = (kMax: number) => Array.from({ length: NT + 1 }, (_, i) => armPose(partial(1, i / NT, kMax), partial(0, i / NT, kMax)).wrist)
  const final = wrist(6)
  const cx = final.reduce((s, p) => s + p[0], 0) / final.length
  const cy = final.reduce((s, p) => s + p[1], 0) / final.length
  const big = (p: V2): [number, number, number] => [(p[0] - cx) * 2.6, (p[1] - cy) * 2.6 + 1.55, 2]
  for (let m = 2; m <= 6; m++) {
    const a = wrist(m - 1).map(big)
    const b = wrist(m).map(big)
    for (let i = 0; i <= NT; i += 4) segs.seg(a[i], b[i], k3(C.fast, 0.07 + 0.03 * m))
    segs.poly(b, () => k3(m === 6 ? C.ember : C.ink, m === 6 ? 1 : 0.12 + 0.07 * m))
  }
  // the real-scale trace of the wrist under the arm
  segs.poly(final.map(([x, y]) => [x, y, 2] as [number, number, number]), () => k3(C.ember, 0.35))
  capsuleSlots().forEach((cs) => segs.poly2(capsulePts(cs.c, cs.w, 0.4, 8), 2, () => k3(C.fast, 0.95)))
  const q: [number, number] = [partial(1, 0.62, 6), partial(0, 0.62, 6)]
  const f: WorldFrame = { ...baseFrame(), axis: 0, target: 0, beads: 0, pred: { amount: 0, collapse: 0, kMax: null, ghosts: 0 }, playheadAlpha: 0, capsules: 0, armQ: q }
  return (
    <Frame header={header} honesty={honesty} cues={cue('Every token carries news.')} duration={10}>
      <FastWorld f={f} gl={<Lines buf={segs} cap={4000} />} />
      <Label text="Coarse shape first, then detail" span={always} t={1} swatch={{ color: palette.ember }} />
    </Frame>
  )
}
