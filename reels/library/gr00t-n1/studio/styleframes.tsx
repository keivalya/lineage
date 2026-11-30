/**
 * Three styleframes for the GR00T N1 reel (ART.md asks for three before animating), each a different
 * visual language for the same idea, an action read from the change between two frames:
 *   A  Floor of film      video as film lying in lanes, the action as a code in the gap between two
 *                         frames; string art squeezes both pictures to one point, and a robot arm strip
 *                         beside it, the same move, gets a similar code
 *   B  Chronophotograph   no frames: one plate per body, the move drawn as superimposed poses fading
 *                         with age, the change as gold trajectories through them; hand and gripper
 *                         plates trace similar gold
 *   C  Constellation      the latent space itself: every frame pair a small glyph, coloured by body and
 *                         clustered by move, each cluster a luminous population of hands and robots
 * Rendered from the scratch entry reels/studio/out/gr00t-n1/entry.tsx (stills g1-style-a|b|c).
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE } from '@lineage/layout'
import { hex, palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { ASPECT, HERO_MOTION, hash, latentCode, type Motion, type Pose, subjectPolys, type Subject, type V2 } from './geometry'
import { Dots, DotMesh, Hair, HairMesh, type Px, StrokeMesh, Strokes } from './gl'
import { anchors, COL, mixc, REST, WorldStage, type WorldState } from './world'

const HEADER = { title: 'GR00T N1', credit: 'NVIDIA, 2025' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]
const shadow = `0 0 22px ${palette.ground}, 0 0 10px ${palette.ground}, 0 0 4px ${palette.ground}`
const GOLD = '#F0E442'

const Tag: React.FC<{ at: [number, number]; text: string; color?: string; size?: number }> = ({ at, text, color = palette.ink, size = 32 }) => (
  <div style={{ position: 'absolute', left: Math.max(SAFE.left, Math.min(at[0], SAFE.right - 480)), top: Math.max(380, Math.min(1240, at[1] - 20)), fontFamily: FONT, fontSize: size, fontWeight: 560, fontStretch: '80%', color, textShadow: shadow, whiteSpace: 'nowrap' }}>{text}</div>
)
const TopTag: React.FC<{ text: string; color?: string }> = ({ text, color = palette.ink }) => (
  <div style={{ position: 'absolute', left: SAFE.left, top: 366, fontFamily: FONT, fontSize: 36, fontWeight: 540, fontStretch: '80%', color, textShadow: shadow }}>{text}</div>
)

// ---------------------------------------------------------------------------------------------
// A: floor of film
// ---------------------------------------------------------------------------------------------
export const POSE_A: Pose = { pos: [0.75, 11.4, 3.7], target: [0.75, 0, 0.47], fov: 32 }
export const StyleA: React.FC = () => {
  const s: WorldState = { ...REST, t: 0, T: 29.4, humanoid: 0, dim: 1, open: 1, threads: 1, point: 0.4, bloom: 1, grip: 1, gripThreads: 1, gripPoint: 0.4, gripBloom: 1, same: 1 }
  const a = anchors(POSE_A)
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('one latent action, for hand or gripper.')} duration={99}>
      <WorldStage state={s} pose={POSE_A} />
      <TopTag text="Similar codes, hand or gripper" />
      <Tag at={[a.heroCode[0] - 150, a.heroCode[1] + 70]} text="Latent action" color={GOLD} size={30} />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// B: chronophotograph
// ---------------------------------------------------------------------------------------------
type Plate = { x0: number; y0: number; w: number; h: number }
const PLATE_U = 1.9 // picture units across a plate
function plate(sub: Subject, P: Plate, strokes: Strokes, hair: Hair, dots: Dots, col: [number, number, number]) {
  const ppu = P.h // pixels per picture unit
  const toPx = ([u, v]: V2): Px => [P.x0 + (u - 0.05) * ppu, P.y0 + P.h - v * ppu]
  // the plate: a hairline frame and a faint ground line
  const c = [[P.x0, P.y0], [P.x0 + P.w, P.y0], [P.x0 + P.w, P.y0 + P.h], [P.x0, P.y0 + P.h]] as Px[]
  for (let i = 0; i < 4; i++) strokes.seg(c[i], c[(i + 1) % 4], 1.2, COL.film, 0.55)
  const m: Motion = { ...HERO_MOTION, from: [1.66, 0.42], step: [-0.36, 0.035] }
  const poses = [0, 1, 2, 3, 4]
  const inside = ([u, v]: V2) => u > 0.07 && u < PLATE_U - 0.02 && v > 0.04 && v < 0.98
  poses.forEach((k, i) => {
    const age = (i + 1) / poses.length
    for (const p of subjectPolys(sub, 'apple', m, k)) {
      if (p.part === 'table') {
        if (i === 0) strokes.seg(toPx([0.1, 0.2]), toPx([PLATE_U - 0.05, 0.2]), 1.2, COL.film, 0.5)
        continue
      }
      const pc = p.part === 'object' ? COL.object : col
      for (let j = 0; j < p.pts.length - 1; j++) {
        if (!inside(p.pts[j]) || !inside(p.pts[j + 1])) continue
        strokes.seg(toPx(p.pts[j]), toPx(p.pts[j + 1]), i === poses.length - 1 ? 2.6 : 1.5, pc, (p.part === 'detail' ? 0.5 : 0.9) * (0.1 + 0.9 * age * age * age))
      }
    }
  })
  // the change: each sample's trajectory through the poses, in gold
  const samples = (k: number) => subjectPolys(sub, 'apple', m, k).filter((p) => p.part === 'subject' || p.part === 'object').flatMap((p) => p.pts.filter((_, j) => j % 3 === 0))
  const tracks = poses.map(samples)
  const n = Math.min(...tracks.map((t) => t.length))
  for (let q = 0; q < n; q++) {
    if (hash(q, 4, sub === 'hand' ? 1 : 2) > 0.45) continue
    for (let i = 0; i < poses.length - 1; i++) {
      const a = tracks[i][q]
      const b = tracks[i + 1][q]
      if (!inside(a) || !inside(b)) continue
      strokes.seg(toPx(a), toPx(b), 1.4, COL.gold, 0.45 + 0.1 * i, COL.gold, 0.55 + 0.1 * i)
      dots.add(toPx(a), 3.5, COL.gold, 0.5)
    }
    const last = tracks[poses.length - 1][q]
    if (inside(last)) dots.add(toPx(last), 4, COL.gold, 0.6)
  }
  // the code for this move, beside the plate's newest pose
  const vals = latentCode(m.kind)
  const cx = P.x0 + P.w / 2
  const cy = P.y0 + P.h + 56
  for (let i = 0; i < vals.length; i++) {
    const x = cx - 150 + (300 * i) / (vals.length - 1)
    const tip: Px = [x, cy - vals[i] * 34]
    strokes.seg([x, cy], tip, 2.2, COL.gold, 0.85)
    dots.add(tip, 9, COL.gold, 0.95)
  }
  hair.seg([cx - 170, cy], [cx + 170, cy], COL.gold, 0.5)
  return [cx, cy] as Px
}
export const StyleB: React.FC = () => {
  const strokes = new Strokes(30000)
  const hair = new Hair(20000)
  const dots = new Dots(3000)
  const W = 840
  const H = 300
  const a = plate('hand', { x0: SAFE.left, y0: 440, w: W, h: H }, strokes, hair, dots, COL.human)
  const b = plate('gripper', { x0: SAFE.left, y0: 860, w: W, h: H }, strokes, hair, dots, COL.robot)
  void a
  void b
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('From two frames, a model encodes the change:')} duration={99}>
      <FlatStage bloom={1.0} threshold={0.22}>
        <HairMesh buf={hair} order={1} />
        <StrokeMesh buf={strokes} order={2} />
        <DotMesh buf={dots} order={3} />
      </FlatStage>
      <TopTag text="One move, two bodies, one code" />
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: constellation
// ---------------------------------------------------------------------------------------------
const BODY: { sub: Subject; col: [number, number, number] }[] = [
  { sub: 'hand', col: COL.human },
  { sub: 'gripper', col: COL.robot },
  { sub: 'robothand', col: hex('#9FD8F5') },
]
export const StyleC: React.FC = () => {
  const strokes = new Strokes(40000)
  const hair = new Hair(20000)
  const dots = new Dots(6000)
  const clusters: { c: Px; kind: number; r: number; n: number; main: boolean }[] = [
    { c: [360, 690], kind: 0, r: 150, n: 34, main: true },
    { c: [735, 1010], kind: 1, r: 145, n: 32, main: true },
    { c: [800, 520], kind: 2, r: 85, n: 14, main: false },
    { c: [300, 1150], kind: 3, r: 80, n: 12, main: false },
    { c: [610, 840], kind: 4, r: 70, n: 10, main: false },
  ]
  clusters.forEach((cl, ci) => {
    // a soft population glow, then the members: each a tiny pair of frames with its code between
    dots.add(cl.c, cl.r * 2.4, mixc(COL.gold, COL.ink, 0.5), cl.main ? 0.045 : 0.025)
    for (let i = 0; i < cl.n; i++) {
      const a = hash(ci, i, 1) * Math.PI * 2
      const rr = Math.sqrt(hash(ci, i, 2)) * cl.r
      const p: Px = [cl.c[0] + rr * Math.cos(a), cl.c[1] + rr * Math.sin(a) * 0.8]
      const body = BODY[Math.floor(hash(ci, i, 3) * BODY.length)]
      const depth = 0.55 + 0.45 * hash(ci, i, 4)
      const s = (cl.main ? 40 : 28) * depth
      const fw = s
      const fh = s * 0.75
      const k = (cl.main ? 0.75 : 0.4) * depth
      for (const dy of [-fh * 0.62, fh * 0.62]) {
        const q: Px[] = [[p[0] - fw / 2, p[1] + dy - fh / 2], [p[0] + fw / 2, p[1] + dy - fh / 2], [p[0] + fw / 2, p[1] + dy + fh / 2], [p[0] - fw / 2, p[1] + dy + fh / 2]]
        for (let e = 0; e < 4; e++) strokes.seg(q[e], q[(e + 1) % 4], 1, body.col, k * 0.8)
        // a mark for the body inside each small frame
        strokes.seg([p[0] - fw * 0.1, p[1] + dy], [p[0] + fw * 0.35, p[1] + dy + (body.sub === 'gripper' ? -fh * 0.3 : fh * 0.1)], 1.2, body.col, k)
        dots.add([p[0] - fw * 0.22, p[1] + dy], 4 * depth, COL.object, k)
      }
      dots.add(p, 6 * depth, COL.gold, 0.9 * k)
      // filaments to the cluster's centre: one move, many bodies
      if (cl.main) hair.seg(p, cl.c, COL.gold, 0.08 * depth, COL.gold, 0.22)
    }
    dots.add(cl.c, cl.main ? 16 : 10, COL.gold, cl.main ? 1 : 0.6)
  })
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('one latent action, for hand or gripper.')} duration={99}>
      <FlatStage bloom={1.1} threshold={0.2}>
        <HairMesh buf={hair} order={1} />
        <StrokeMesh buf={strokes} order={2} />
        <DotMesh buf={dots} order={3} />
      </FlatStage>
      <Tag at={[clusters[0].c[0] - 200, clusters[0].c[1] - 200]} text="Right arm to the left" color={GOLD} size={30} />
      <Tag at={[clusters[1].c[0] - 280, clusters[1].c[1] + 190]} text="Right arm to the right" color={GOLD} size={30} />
    </Frame>
  )
}

export const STYLES: Record<string, React.FC> = { a: StyleA, b: StyleB, c: StyleC }
void ASPECT
