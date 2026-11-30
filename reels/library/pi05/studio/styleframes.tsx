/**
 * Three styleframes for π0.5's one idea (a home it has never seen, worked with knowledge learned
 * elsewhere), each in a different visual language:
 *   A  Borrowed light   the kitchen and the robot below a band of training sources; thousands of
 *                       threads carry other robots, other homes, web data and labelled steps into
 *                       one ring, which sends words to the subtask and motion to the arm
 *   B  Atlas of homes   straight down from far above: the kitchen is one dark tile in a lattice of
 *                       homes; 104 lit tiles are the homes in its training, and threads of every
 *                       other source arrive from outside the lattice
 *   C  Two staves       a score in time: the subtasks it wrote in a real rollout on the upper staff,
 *                       their action chunks as orange beads on the lower staff, fed from above by
 *                       words and images and from below by other robots
 * Rendered with the scratch entry reels/studio/out/pi05/entry.tsx (stills pi05-style-a|b|c).
 */
import { FONT, loadFonts } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import { palette } from '@lineage/palette'
import { FlatStage, GlowLine } from '@lineage/three'
import React from 'react'
import { CAM_ATLAS, CAM_KITCHEN, CHUNK_B, type V2, WRIST_SINK, bezier, glyphLines, glyphs, lattice, lerp, plateUnder, rng, tileCentre, toPx } from './geometry'
import { Lines, PtBuf, SegBuf, Sprites } from './gl'
import { anchors, C, PiWorld, type WorldFrame, ZERO_FOCUS } from './world'

export const HEADER = { title: 'π0.5', credit: 'Physical Intelligence, 2025' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]
export const SHADOW = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`

export const TopText: React.FC<{ text: string; quote?: boolean; alpha?: number }> = ({ text, quote, alpha = 1 }) => (
  <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: alpha, textShadow: SHADOW, fontSize: quote ? 40 : 34, fontWeight: quote ? 500 : 540, fontStretch: quote ? '90%' : '80%', color: palette.ink, letterSpacing: '0.005em', whiteSpace: 'nowrap' }}>
    {text}
  </div>
)

/** The subtask the model wrote, beside its ring. */
export const Subtask: React.FC<{ at: V2; text: string; chars?: number; alpha?: number }> = ({ at, text, chars, alpha = 1 }) => {
  const [x, y] = toPx(at[0], at[1])
  const shown = chars === undefined ? text : text.slice(0, Math.max(0, Math.round(chars)))
  if (alpha <= 0.01 || !shown) return null
  return (
    <div style={{ position: 'absolute', left: x, top: y - 21, fontFamily: FONT, fontSize: 32, fontWeight: 500, fontStretch: '86%', color: palette.ink, opacity: alpha, whiteSpace: 'nowrap', textShadow: SHADOW }}>
      {shown}
    </div>
  )
}

export const PlateTag: React.FC<{ at: V2; alpha: number }> = ({ at, alpha }) => {
  if (alpha <= 0.01) return null
  const [x, y] = toPx(at[0], at[1])
  // under the box, centred on the plate, clear of the cup and bowl to its left and the arm above it
  return <div style={{ position: 'absolute', left: x - 60, top: y + 26, width: 120, textAlign: 'center', fontFamily: FONT, fontSize: 28, fontWeight: 520, fontStretch: '84%', color: '#FFF2DC', opacity: alpha, textShadow: SHADOW }}>plate</div>
}

// ---------------------------------------------------------------------------------------------
// A: borrowed light
// ---------------------------------------------------------------------------------------------
export function frameA(): WorldFrame {
  return {
    cam: CAM_KITCHEN,
    t: 0,
    alpha: 1,
    kitchen: 1,
    robot: 1,
    wristL: WRIST_SINK,
    gripL: 0,
    plate: plateUnder(WRIST_SINK),
    plateHeld: true,
    box: 0,
    chunkA: { from: 0, to: 0, k: 0 },
    chunkB: { from: 0, to: 1, k: 1 },
    lattice: 0,
    litHomes: 0,
    gather: 1,
    centreRing: 0,
    band: { homes: 1, robots: 1, web: 1, words: 1 },
    focus: { ...ZERO_FOCUS },
    threads: { homes: 1, robots: 1, web: 1, words: 1 },
    grow: 1,
    collapse: 0,
    pulses: { homes: 0.2, robots: 0.5, web: 0.5, words: 0.5 },
    pulsePhase: 0.55,
    out: { arm: 0.8, words: 0.8, plate: 0 },
    ring: 1,
    ringFlash: 0.3,
  }
}

export const StyleA: React.FC = () => {
  loadFonts()
  const f = frameA()
  const a = anchors(f)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('One model writes each step, then acts.')} duration={99}>
      <PiWorld f={f} />
      <TopText text="Words first, then motion" />
      <Subtask at={a.words} text="put plate in the sink" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: atlas of homes
// ---------------------------------------------------------------------------------------------
export function frameB(): WorldFrame {
  return { ...frameA(), cam: CAM_ATLAS, kitchen: 0, band: { ...ZERO_FOCUS }, threads: { ...ZERO_FOCUS }, out: { arm: 0, words: 0, plate: 0 }, ring: 0, lattice: 1, litHomes: 1, gather: 0, centreRing: 1, chunkB: { from: 0, to: 0, k: 0 } }
}

export const StyleB: React.FC = () => {
  loadFonts()
  const f = frameB()
  const r = rng(5)
  // threads: from every lit home, and from the other sources arriving from beyond the lattice, into the dark centre tile
  const extra = (segs: SegBuf, pts: PtBuf, project: (p: [number, number, number]) => V2) => {
    const centre = project([0, 0, 0])
    lattice().forEach((t) => {
      if (!t.lit) return
      const at = project(tileCentre(t))
      const mid: V2 = [lerp(at[0], centre[0], 0.5) + (r() - 0.5) * 0.4, lerp(at[1], centre[1], 0.5) + (r() - 0.5) * 0.4]
      segs.poly(Array.from({ length: 14 }, (_, i) => bezier(at, mid, mid, centre, i / 13)), 0.8, () => C.cyan, (u) => 0.07 * (0.5 + u))
    })
    for (let i = 0; i < 420; i++) {
      const a = 2 * Math.PI * r()
      const at: V2 = [centre[0] + 5.2 * Math.cos(a), centre[1] + 5.2 * Math.sin(a) * 1.15]
      const color = i % 3 === 0 ? C.cyan : C.warm
      const mid: V2 = [lerp(at[0], centre[0], 0.45) + (r() - 0.5) * 1.4, lerp(at[1], centre[1], 0.45) + (r() - 0.5) * 1.4]
      segs.poly(Array.from({ length: 18 }, (_, k) => bezier(at, mid, mid, centre, k / 17)), 0.8, () => color, (u) => 0.03 * u * u)
    }
  }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Practising in every home is impossible.')} duration={99}>
      <PiWorld f={f} extra={extra} />
      <TopText text="Mobile robot data: about 100 homes" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: two staves
// ---------------------------------------------------------------------------------------------
const STEPS = ['pick up plate', 'put plate in the sink', 'pick up the spoon', 'put cup in the sink', 'pick up bowl'] // Fig. 7a, Home 2
export const StyleC: React.FC = () => {
  loadFonts()
  const segs = new SegBuf()
  const pts = new PtBuf()
  const X0 = -3.5
  const X1 = 3.6
  const yWords = 2.1
  const yMotion = -0.5
  const seg = (i: number) => [lerp(X0, X1, i / STEPS.length), lerp(X0, X1, (i + 1) / STEPS.length)] as const
  // staves
  for (const y of [yWords + 0.32, yWords - 0.32, yMotion + 0.6, yMotion - 0.6]) segs.poly([[X0 - 0.2, y], [X1 + 0.1, y]], 0.5, () => C.muted, () => 0.25)
  // motion: each subtask's chunks as beads along a curve (two chunks per step)
  const r = rng(12)
  STEPS.forEach((_, i) => {
    const [a, b] = seg(i)
    for (let c = 0; c < 2; c++) {
      const xa = lerp(a, b, c / 2) + 0.03
      const xb = lerp(a, b, (c + 1) / 2) - 0.03
      const amp = 0.25 + 0.3 * r()
      const ph = r() * 6
      const line: V2[] = Array.from({ length: 50 }, (_, k) => [lerp(xa, xb, k / 49), yMotion + amp * Math.sin(ph + (k / 49) * 4.2) * Math.sin((Math.PI * k) / 49)])
      line.forEach((p) => pts.add(p, 0.7, C.flow, 0.5, 4.5))
      segs.poly(line, 0.7, () => C.flow, () => 0.5)
    }
    // the subtask feeds its chunks
    const xm = (a + b) / 2
    segs.poly([[xm, yWords - 0.35], [xm, yMotion + 0.65]], 0.6, () => C.warm, () => 0.18)
  })
  // feeds: words and images from above into the upper staff, other robots from below into the lower
  const gs = glyphs()
  const above = gs.filter((g) => g.kind === 'web' || g.kind === 'words')
  const below = gs.filter((g) => g.kind === 'robots' || g.kind === 'homes')
  above.forEach((g, i) => {
    const at: V2 = [lerp(X0, X1, (i + 0.5) / above.length), 3.9 + 0.35 * Math.sin(i * 1.7)]
    for (const l of glyphLines({ ...g, at })) segs.poly(l, 0.9, () => C.warm, () => 0.5)
    const tx = lerp(X0, X1, ((i * 7) % STEPS.length + 0.5) / STEPS.length)
    const line = Array.from({ length: 16 }, (_, k) => bezier(at, [at[0], at[1] - 0.7], [tx, yWords + 1.0], [tx, yWords + 0.34], k / 15))
    segs.poly(line, 0.8, () => C.warm, (u) => 0.05 * (0.4 + u))
  })
  below.forEach((g, i) => {
    const at: V2 = [lerp(X0, X1, (i + 0.5) / below.length), -2.45 + 0.25 * Math.sin(i * 2.1)]
    for (const l of glyphLines({ ...g, at })) segs.poly(l, 0.9, () => C.cyan, () => 0.5)
    const tx = lerp(X0, X1, ((i * 3) % (STEPS.length * 2) + 0.5) / (STEPS.length * 2))
    const line = Array.from({ length: 16 }, (_, k) => bezier(at, [at[0], at[1] + 0.6], [tx, yMotion - 1.1], [tx, yMotion - 0.62], k / 15))
    segs.poly(line, 0.8, () => C.cyan, (u) => 0.045 * (0.4 + u))
  })
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('One model writes each step, then acts.')} duration={99}>
      <FlatStage bloom={1.0} threshold={0.16}>
        <Lines buf={segs} />
        <Sprites buf={pts} />
        <GlowLine points={[[X0 - 0.2, yWords - 0.32, 0.95], [X0 - 0.2, yMotion - 0.6, 0.95]]} color={palette.ink} width={2} opacity={0.6} />
      </FlatStage>
      {STEPS.map((s, i) => {
        const [a, b] = seg(i)
        const [x, y] = toPx((a + b) / 2, yWords)
        return (
          <div key={s} style={{ position: 'absolute', left: x - 90, width: 180, top: y - 40, textAlign: 'center', fontFamily: FONT, fontSize: 25, lineHeight: 1.1, fontWeight: 500, fontStretch: '80%', color: palette.ink, textShadow: SHADOW }}>
            {s}
          </div>
        )
      })}
      <TopText text="“place the dishes in the sink”" quote />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC }
void CHUNK_B
