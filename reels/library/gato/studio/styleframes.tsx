/**
 * Three styleframes for the Gato reel (ART.md asks for three before animating), each a different
 * visual language for one idea: every task becomes one stream of tokens for one set of weights.
 *   A  Mandala   one ring of string art (the weights) with four line-drawn worlds around it, a
 *                thread from each, beads of their tokens travelling in and out
 *   B  Ruler     Gato's token ids to scale: 32,000 subwords, then a narrow band of 1,024 bins; the
 *                worlds drop their tokens onto it, the band magnifies, the arm's stream feeds the
 *                ring and rays from the ring score every id
 *   C  Braid     the four streams as helical strands braided into one cable that enters the ring,
 *                seen in perspective; beads ride the strands, one turn per timestep
 *   D  Spectra   no ring and no threads: each world's tokens as emission lines on one shared id axis,
 *                plates stacked like spectrograms; chat spreads over the subwords, the arm's lines
 *                crowd into the bin band, Atari's button presses sit in the first 1,024 ids (shared
 *                with the first subwords), and image patches, which get no id, run as a dim strip
 *                under their plate
 * Rendered with `npx remotion still ... gato --props='{"styleframe":"a"}'` (stills.sh style-a).
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { armStream, binOf, binX, idX, MANDALA, MAG, RING_CORE, RING_HOME, rng, ROW, ROW_SCALE, RULER, SPLIT, SPLIT_R, TEXT_IDS, type Tok, type V2, VOCAB, worldTokens } from './geometry'
import { Lines, PtBuf, SegBuf, Sprites } from './gl'
import { bead, C, drawWorld, GatoWorld, k3, type Lit, StageText, toPx, type WorldFrame } from './world'
import { lerp } from './geometry'

const HEADER = { title: 'Gato', credit: 'Reed et al., TMLR 2022' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]

export function baseFrame(): WorldFrame {
  return {
    alpha: 1,
    ring: { c: RING_HOME.c, r: RING_HOME.r, rot: 0, amount: 1, pulse: 0, split: 0, splitAt: SPLIT, splitR: SPLIT_R, ticks: 1, sweep: -1 },
    worlds: { pos: MANDALA, scale: 1, amount: 1, focus: [1, 1, 1, 1] },
    pose: { ball: 0.15, caption: 0.7, chat: 0.75, arm: 0, button: 0, sway: [0, 0] },
    threads: { amount: 1, phase: 0.1 },
    ruler: { draw: 0, mag: 0, lit: 0 },
    falls: null,
    stream: { amount: 0, fill: 1, mode: 0, prompt: 0, armWritten: 0, chatWritten: 0, pulse: 0 },
    rays: { amount: 0, bins: 0, spread: 1, write: 0, writeKind: 'word' },
  }
}

// ---------------------------------------------------------------------------------------------
// A: mandala
// ---------------------------------------------------------------------------------------------
export const StyleA: React.FC = () => {
  const f = baseFrame()
  f.pose.arm = 0.4
  f.pose.button = 0.8
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('One set of weights: Atari, captions, chat, a real robot arm.')} duration={99}>
      <GatoWorld f={f} lit={[]} falling={[]} arm={[]} chat={[]} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: ruler
// ---------------------------------------------------------------------------------------------
export function litFromTokens(toks: Tok[], amt = 1): Lit[] {
  return toks
    .filter((t) => t.kind !== 'patch' && t.kind !== 'sep')
    .map((t) => ({ x: idX(t.id), kind: t.kind, amt, mag: t.kind === 'bin' ? binX(t.id - TEXT_IDS) : undefined }))
}

export const StyleB: React.FC = () => {
  const f = baseFrame()
  f.ring = { ...f.ring, c: RING_CORE.c, r: RING_CORE.r, ticks: 0.6, pulse: 0.6 }
  f.worlds = { pos: ROW, scale: ROW_SCALE, amount: 1, focus: [0.5, 0.5, 0.5, 1] }
  f.pose.arm = 0.35
  f.threads.amount = 0
  f.ruler = { draw: 1, mag: 1, lit: 1 }
  f.stream = { amount: 1, fill: 1, mode: 0, prompt: 1, armWritten: 0, chatWritten: 0, pulse: 0 }
  f.rays = { amount: 1, bins: 0.85, spread: 1, write: 0, writeKind: 'bin' }
  const toks = worldTokens()
  const arm = armStream()
  const [rx, ry] = toPx(-3.4, 2.3)
  const [mx0, my] = toPx(MAG.x0, MAG.y)
  const [mx1] = toPx(MAG.x1, MAG.y)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('The context decides whether it’s a word or a torque.')} duration={99}>
      <GatoWorld f={f} lit={litFromTokens(toks)} falling={[]} arm={arm} chat={[]}>
        <StageText x={rx} y={ry + 14} text="0" alpha={0.9} size={24} color={palette.muted} />
        <StageText x={toPx(-0.2, 0)[0]} y={ry + 16} text="32,000 subwords" alpha={1} size={28} align="center" />
        <StageText x={mx0} y={my + 16} text="32,000" alpha={0.9} size={24} color={palette.muted} align="center" />
        <StageText x={mx1} y={my + 16} text="33,023" alpha={0.9} size={24} color={palette.muted} align="right" />
        <StageText x={(mx0 + mx1) / 2} y={my + 50} text="1,024 bins for continuous values" alpha={1} size={28} align="center" color={palette.tokens} />
        <StageText x={toPx(-3.45, 0)[0]} y={toPx(0, 0.42 + 0.17)[1] - 40} text="Prompt: a demonstration" alpha={1} size={28} color={palette.diffusion} />
      </GatoWorld>
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: braid
// ---------------------------------------------------------------------------------------------
type P3 = [number, number, number]
const project = (p: P3): V2 => {
  // a camera looking down the cable at an angle: z toward the viewer
  const cam = { y: 1.4, z: 9.5, f: 7.2 }
  const tilt = 0.32
  const y = p[1] - cam.y
  const z = p[2]
  const yr = y * Math.cos(tilt) - z * Math.sin(tilt)
  const zr = y * Math.sin(tilt) + z * Math.cos(tilt)
  const d = cam.z - zr
  return [(cam.f * p[0]) / d, (cam.f * yr) / d + 1.1]
}

export const StyleC: React.FC = () => {
  const segs = new SegBuf(16000)
  const pts = new PtBuf(1500)
  // the cable runs from the top of the frame (far) down into the ring (near)
  const strand = (k: number, s: number): P3 => {
    const turns = 5.5
    const a = 2 * Math.PI * (turns * s) + (k * Math.PI) / 2
    const rad = 0.55 * (1 - 0.35 * s)
    return [rad * Math.cos(a), 5.2 - 6.4 * s, rad * Math.sin(a)]
  }
  const kinds: Tok['kind'][][] = [
    ['patch', 'patch', 'sep', 'button'],
    ['patch', 'patch', 'word', 'word'],
    ['word', 'word', 'word', 'word'],
    ['patch', 'bin', 'sep', 'bin'],
  ]
  const cols = [C.muted, C.cream, C.ink, C.blue]
  for (let k = 0; k < 4; k++) {
    const line: V2[] = Array.from({ length: 400 }, (_, i) => project(strand(k, i / 399)))
    segs.poly(line, (u) => k3(cols[k], 0.25 + 0.35 * u))
    for (let j = 0; j < 44; j++) {
      const s = (j + 0.5) / 44
      const q = project(strand(k, s))
      bead(segs, pts, kinds[k][j % 4], q, 0.35 + 0.65 * s, 0.6 + 0.6 * s)
    }
  }
  // the ring at the cable's end, seen at an angle (an ellipse of chords)
  const rc: V2 = project([0, -1.35, 0])
  for (const [m, w] of [[38, 0.09], [47, 0.08], [55, 0.07]] as const) {
    for (let i = 0; i < 160; i++) {
      const a = (2 * Math.PI * i) / 160
      const b = a + (2 * Math.PI * m) / 160
      const pa: V2 = [rc[0] + 1.25 * Math.cos(a), rc[1] + 0.45 * Math.sin(a)]
      const pb: V2 = [rc[0] + 1.25 * Math.cos(b), rc[1] + 0.45 * Math.sin(b)]
      segs.seg(pa[0], pa[1], pb[0], pb[1], k3(C.cream, w))
    }
  }
  // the four worlds as small medallions where their strands begin
  const top = project([0, 5.2, 0])
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Gato writes pixels, words and torques into one stream of tokens.')} duration={99}>
      <FlatStage bloom={1.0} threshold={0.2}>
        <Lines buf={segs} />
        <Sprites buf={pts} />
      </FlatStage>
      <StageText x={toPx(top[0], top[1])[0]} y={toPx(top[0], top[1])[1] - 64} text="Four streams, one cable" alpha={0.9} size={28} align="center" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// D: spectra
// ---------------------------------------------------------------------------------------------
export const StyleD: React.FC = () => {
  const segs = new SegBuf(20000)
  const pts = new PtBuf(2000)
  const r = rng(404)
  const X0 = RULER.x0
  const X1 = RULER.x1
  const xb = idX(TEXT_IDS)
  const plates = [
    { y: 2.7, words: 0, bins: 0, buttons: 5, patches: true },
    { y: 1.22, words: 34, bins: 0, buttons: 0, patches: true },
    { y: -0.26, words: 80, bins: 0, buttons: 0, patches: false },
    { y: -1.74, words: 0, bins: 46, buttons: 0, patches: true },
  ]
  const line = (x: number, y: number, h: number, col: [number, number, number], k: number) => {
    segs.seg(x, y, x, y + h, k3(col, 0.25 * k), k3(col, 1.0 * k))
    segs.seg(x + 0.006, y, x + 0.006, y + h * 0.75, k3(col, 0.4 * k))
    if (h > 0.25) pts.add(x, y + h, k3(col, 0.4 * k), 6)
  }
  plates.forEach((pl) => {
    // the shared axis under each plate: one hairline for the subwords, a bright strip for the bins
    segs.seg(X0, pl.y, xb, pl.y, k3(C.cream, 0.28))
    for (let j = 0; j < 4; j++) segs.seg(xb, pl.y - 0.012 + j * 0.008, X1, pl.y - 0.012 + j * 0.008, k3(C.blue, 0.4))
    for (let i = 0; i < pl.words; i++) line(idX(400 + r() * 31400), pl.y + 0.02, 0.12 + 0.5 * r() ** 2, C.cream, 0.55 + 0.45 * r())
    for (let i = 0; i < pl.bins; i++) line(idX(TEXT_IDS + binOf(-0.9 + 1.8 * r())), pl.y + 0.02, 0.2 + 0.55 * r(), C.blue, 0.4 + 0.5 * r())
    for (let i = 0; i < pl.buttons; i++) line(idX(Math.floor(r() * 1024)), pl.y + 0.02, 0.45 + 0.2 * r(), C.blue, 0.9)
    if (pl.patches) for (let i = 0; i < 64; i++) {
      const x = lerp(X0, X1, (i + 0.5) / 64)
      const h = 0.028
      const yy = pl.y - 0.2
      const col = k3(C.muted, 0.35 + 0.3 * r())
      segs.seg(x - h, yy - h, x + h, yy - h, col)
      segs.seg(x + h, yy - h, x + h, yy + h, col)
      segs.seg(x + h, yy + h, x - h, yy + h, col)
      segs.seg(x - h, yy + h, x - h, yy - h, col)
    }
  })
  // the bin band as a faint column through every plate
  for (let k = 0; k < 40; k++) {
    const x = lerp(xb, X1, k / 39)
    segs.seg(x, plates[3].y - 0.05, x, plates[0].y + 0.85, k3(C.blue, 0.018))
  }
  const ax = toPx(0, plates[3].y)[1] + 22
  const [lx] = toPx(X0, 0)
  const [bx1] = toPx(X1, 0)
  // a small drawing of each world at the head of its plate
  const f = baseFrame()
  plates.forEach((pl, w) => drawWorld(segs, pts, w, [X0 + 0.36, pl.y + 0.93], 0.3, f, 1, 0))
  void VOCAB
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Gato writes pixels, words and torques into one stream of tokens.')} duration={99}>
      <FlatStage bloom={1.0} threshold={0.18}>
        <Lines buf={segs} />
        <Sprites buf={pts} />
      </FlatStage>
      <StageText x={lx} y={ax + 30} text="0" alpha={0.9} size={26} color={palette.muted} />
      <StageText x={bx1} y={ax + 28} text="1,024 bins" alpha={1} size={30} color={palette.tokens} align="right" />
      <StageText x={540} y={ax + 28} text="One vocabulary of ids, to scale" alpha={1} size={30} align="center" />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC, d: StyleD }
void binOf
