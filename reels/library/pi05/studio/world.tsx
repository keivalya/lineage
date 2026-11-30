/**
 * The π0.5 world for one frame, drawn from a plain state object: the lattice of homes, the kitchen
 * and the robot, the action chunks, the band of training sources, the threads that carry them into
 * the model's ring, and the bundles that leave it for the words, the plate and the arm. Reel.tsx
 * animates the state; styleframes.tsx poses it. One renderer, so every frame draws the same science.
 */
import { hex, palette } from '@lineage/palette'
import { FlatStage, GlowLine } from '@lineage/three'
import React, { useMemo } from 'react'
import {
  type Cam, CHUNK_A, CHUNK_B, CHUNK_N, CLUSTERS, EYE, type Glyph, KINDS, type Poly3, type Rgb, type SourceKind, type Thread, type Tile, type V2, type V3,
  backLines, clamp01, dishLines, floorGrid, glyphLines, glyphs, islandFaces, islandLines, lattice, lerp, lerp2, outCurve, plateLines, projector, robotLines, smoothstep, threadCurve, threads, tileCentre,
} from './geometry'
import { keepOut, Lines, PtBuf, QuadBuf, Quads, SegBuf, Sprites } from './gl'

export const C = {
  cyan: hex(palette.field),
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  coral: hex(palette.object),
  flow: hex(palette.flow),
  warm: [1.0, 0.95, 0.86] as Rgb,
}
export const KIND_COLOR: Record<SourceKind, Rgb> = { homes: C.cyan, robots: C.cyan, web: C.warm, words: C.warm }
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const mixc = (a: Rgb, b: Rgb, u: number): Rgb => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]

export type Chunk = { from: number; to: number; k: number } // drawn portion of the path (0..1) and intensity
export type WorldFrame = {
  cam: Cam
  t: number
  alpha: number
  kitchen: number
  robot: number
  wristL: V3
  gripL: number
  plate: V3
  plateHeld: boolean
  box: number // bounding box closing on the plate
  chunkA: Chunk
  chunkB: Chunk
  lattice: number
  litHomes: number
  gather: number // 0 the lit homes on their tiles, 1 in the band
  centreRing: number
  band: Record<SourceKind, number> // glyph visibility per source
  focus: Record<SourceKind, number> // per-source emphasis
  threads: Record<SourceKind, number> // thread intensity per source
  grow: number // threads drawn from the glyph to this fraction of the way to the ring
  collapse: number // 0 glyphs in place, 1 drawn into the ring (threads stay, dimmed by the caller)
  pulses: Record<SourceKind, number>
  pulsePhase: number
  out: { arm: number; words: number; plate: number }
  ring: number
  ringFlash: number
}

export const ZERO_FOCUS: Record<SourceKind, number> = { homes: 0, robots: 0, web: 0, words: 0 }

/** Screen positions the overlays need (units): the model ring, the subtask anchor, the plate. */
export function anchors(f: WorldFrame) {
  const P = projector(f.cam)
  const eye = P(EYE)
  const ring: V2 = [eye[0] + 0.02, eye[1] + 0.78]
  const plate = P(f.plate)
  return { ring, words: [ring[0] + 0.32, ring[1]] as V2, plate: [plate[0], plate[1]] as V2, P }
}
export const RING_R = 0.15

type Static = { tiles: Tile[]; gs: Glyph[]; ths: Thread[]; litIdx: number[]; back: Poly3[]; floor: Poly3[]; island: Poly3[]; faces: Poly3[]; dishes: Poly3[]; glyphPolys: V2[][][] }
function useStatic(): Static {
  return useMemo(() => {
    const tiles = lattice()
    const gs = glyphs()
    const ths = threads(gs)
    const litIdx = tiles.map((t, i) => (t.lit ? i : -1)).filter((i) => i >= 0)
    return { tiles, gs, ths, litIdx, floor: floorGrid(), back: backLines(), island: islandLines(), faces: islandFaces(), dishes: dishLines(), glyphPolys: gs.map(glyphLines) }
  }, [])
}

export const PiWorld: React.FC<{ f: WorldFrame; extra?: (segs: SegBuf, pts: PtBuf, project: (p: V3) => V2) => void }> = ({ f, extra }) => {
  const S = useStatic()
  const A = f.alpha
  const { ring: R, P } = anchors(f)
  const segs = new SegBuf()
  const pts = new PtBuf()
  const quads = new QuadBuf()
  const P2 = (p: V3): V2 => {
    const q = P(p)
    return [q[0], q[1]]
  }
  const poly3 = (pl: Poly3, z: number, c: Rgb, k: number) => {
    if (k <= 0.002) return
    const q = pl.map((p) => P(p))
    if (q.some((v) => v[2] <= 0.1)) return
    segs.poly(q.map((v) => [v[0], v[1]] as V2), z, () => c, () => k)
  }

  // ---- lattice of homes (floor plane) ----
  if (f.lattice > 0.002 || f.litHomes > 0.002) {
    const centreScreen = P2([0, 0, 0])
    S.tiles.forEach((t) => {
      const lit = t.lit
      const k = lit ? lerp(0.13 * f.lattice, 0.7, f.litHomes) * (1 - f.gather) : 0.13 * f.lattice
      if (k <= 0.003) return
      const c = lit ? mixc(C.muted, C.cyan, f.litHomes) : C.muted
      for (const [a, b] of t.walls) {
        const pa = P([a[0], 0, a[1]])
        const pb = P([b[0], 0, b[1]])
        if (pa[2] <= 0.1 || pb[2] <= 0.1) continue
        segs.seg([pa[0], pa[1], 0.05], [pb[0], pb[1], 0.05], c, k)
      }
    })
    void centreScreen
  }
  // lit homes: a point of light on each tile, flying into the band's home cluster as `gather` rises
  if (f.litHomes > 0.002) {
    const homeGlyphs = S.gs.map((g, i) => [g, i] as const).filter(([g]) => g.kind === 'homes').map(([, i]) => i)
    S.litIdx.forEach((ti, k) => {
      const tile = S.tiles[ti]
      const from = P2(tileCentre(tile))
      const to = S.gs[homeGlyphs[k % homeGlyphs.length]].at
      const delay = (k % 13) / 13 * 0.35
      const u = smoothstep(delay, delay + 0.65, f.gather)
      const p = lerp2(from, to, u)
      const lift = Math.sin(Math.PI * u) * 0.25
      pts.add([p[0], p[1] + lift], 0.92, C.cyan, f.litHomes * (1 - smoothstep(0.82, 1, u)) * A, 9 + 3 * Math.sin(Math.PI * u))
    })
  }
  if (f.centreRing > 0.002) {
    const c = P2([0, 0, 0])
    const rr = 0.32
    for (let i = 0; i < 18; i++) {
      const a0 = (2 * Math.PI * i) / 18
      const a1 = a0 + Math.PI / 18
      const arc: V2[] = Array.from({ length: 5 }, (_, j) => [c[0] + rr * Math.cos(lerp(a0, a1, j / 4)), c[1] + rr * Math.sin(lerp(a0, a1, j / 4))] as V2)
      segs.poly(arc, 0.9, () => C.ink, () => 0.85 * f.centreRing * A)
    }
  }

  // ---- kitchen ----
  const K = f.kitchen * A
  if (K > 0.002) {
    for (const pl of S.floor) poly3(pl, 0.06, C.muted, 0.13 * K)
    for (const pl of S.back) poly3(pl, 0.1, C.muted, 0.42 * K)
    const rb = robotLines(f.wristL, f.gripL)
    if (f.robot > 0.002) {
      for (const q of rb.faces) quads.quad(q.map((p) => P2(p)), 0.2)
      for (const pl of rb.body) poly3(pl, 0.25, C.ink, 0.62 * K * f.robot)
      // the forward camera, and the joints of both arms
      const eye = P2(EYE)
      pts.add(eye, 0.3, C.cyan, 0.9 * K * f.robot, 10)
      rb.joints.forEach((j, i) => pts.add(P2(j), 0.65, C.ink, (i % 3 === 2 ? 0.0 : 0.55) * K * f.robot, 9))
    }
    for (const q of S.faces) quads.quad(q.map((p) => P2(p)), 0.4)
    for (const pl of S.island) poly3(pl, 0.45, C.muted, 0.55 * K)
    for (const pl of S.dishes) poly3(pl, 0.46, C.coral, 0.7 * K)
  }

  // ---- action chunks: the revealed span of each path, with its 50 actions as beads ----
  const chunkLine = (path: V3[], c: { from: number; to: number; k: number }) => {
    if (c.k <= 0.002 || c.to <= c.from) return null
    const i0 = Math.floor(c.from * (CHUNK_N - 1))
    const i1 = Math.ceil(c.to * (CHUNK_N - 1))
    const pp = path.slice(i0, i1 + 1).map((p) => P2(p))
    pp.forEach((p, j) => pts.add(p, 0.7, C.flow, 0.55 * c.k * A, 5.5 + (j === pp.length - 1 ? 3 : 0)))
    return pp
  }
  const pa = chunkLine(CHUNK_A, f.chunkA)
  const pb = chunkLine(CHUNK_B, f.chunkB)

  // ---- the plate (coral), with the box that marks it as a known object ----
  if (K > 0.002) {
    for (const pl of plateLines(f.plate)) poly3(pl, f.plateHeld ? 0.62 : 0.47, C.coral, 0.95 * K)
    if (f.box > 0.002) {
      const c = P2(f.plate)
      const w = 0.42 + 0.35 * (1 - f.box)
      const h = 0.2 + 0.25 * (1 - f.box)
      const L = 0.09
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const x = c[0] + (sx * w) / 2
        const y = c[1] + (sy * h) / 2
        segs.poly([[x, y - sy * L], [x, y], [x - sx * L, y]], 0.9, () => C.warm, () => 0.9 * f.box * A)
      }
    }
  }

  // ---- the band of sources, the threads into the ring, and what leaves it ----
  const focusOf = (kind: SourceKind) => {
    const any = Math.max(f.focus.homes, f.focus.robots, f.focus.web, f.focus.words)
    return 1 - 0.55 * any + 0.75 * f.focus[kind]
  }
  const anyBand = Math.max(...KINDS.map((k) => f.band[k]))
  const anyThread = Math.max(...KINDS.map((k) => f.threads[k]))
  if (anyBand > 0.002 || anyThread > 0.002) {
    const col = f.collapse
    // glyphs
    S.gs.forEach((g, gi) => {
      if (f.band[g.kind] <= 0.002) return
      const k = (g.kind === 'homes' ? 0.75 : 0.6) * f.band[g.kind] * focusOf(g.kind) * A * (1 - smoothstep(0.35, 1, col))
      if (k <= 0.003) return
      const lines = S.glyphPolys[gi]
      // collapse: glyphs slide down their first thread toward the ring and shrink
      const shift: V2 = col > 0 ? [(R[0] - g.at[0]) * easeCol(col), (R[1] - g.at[1]) * easeCol(col)] : [0, 0]
      const sh = 1 - 0.8 * easeCol(col)
      for (const l of lines) segs.poly(l.map(([x, y]) => [g.at[0] + (x - g.at[0]) * sh + shift[0], g.at[1] + (y - g.at[1]) * sh + shift[1]] as V2), 0.9, () => KIND_COLOR[g.kind], () => k)
    })
    // threads
    if (anyThread > 0.002) {
      const N = 18
      S.ths.forEach((th) => {
        if (f.threads[th.kind] <= 0.002) return
        const g = S.gs[th.glyph]
        const curve = threadCurve(g.at, R, RING_R, th)
        const u0 = 0
        const u1 = clamp01(f.grow)
        if (u1 <= u0 + 1e-3) return
        const base = (th.kind === 'homes' ? 0.11 : 0.05) * f.threads[th.kind] * focusOf(th.kind) * A
        const pulse = f.pulses[th.kind]
        const color = KIND_COLOR[th.kind]
        let prev = curve(u0)
        let prevK = 0
        for (let s = 1; s <= N; s++) {
          const u = u0 + ((u1 - u0) * s) / N
          const p = curve(u)
          const head = clamp01((u1 - u) / 0.06) // soft growing tip
          const fadeIn = smoothstep(u0, u0 + 0.12, u) // emerge from the glyph (or from nothing when there is no glyph)
          const ph = ((f.pulsePhase + 0.35 * th.phase) % 1) * 1.3 - 0.15
          const bump = pulse * Math.exp(-(((u - ph) / 0.07) ** 2)) * 0.9
          const kk = (base * (0.45 + 0.75 * u) + bump * 0.22) * fadeIn * (0.3 + 0.7 * head)
          if (s > 1 || kk > 0) segs.seg([prev[0], prev[1], 0.85], [p[0], p[1], 0.85], color, prevK, color, kk)
          prev = p
          prevK = kk
        }
      })
    }
  }
  // out of the ring: bundles to the words (right), the plate and the arm
  const bundle = (target: V2, n: number, color: Rgb, k0: number, seed: number) => {
    const k = k0 * clamp01(f.ring) // nothing leaves the ring while it is not there
    if (k <= 0.002) return
    for (let i = 0; i < n; i++) {
      const sp = ((i * 37 + seed * 11) % n) / n
      const curve = outCurve(R, RING_R, [target[0] + 0.05 * Math.sin(i * 2.3 + seed), target[1] + 0.04 * Math.cos(i * 1.7)], sp, (i % 5) / 5)
      const line = Array.from({ length: 15 }, (_, s) => curve(s / 14))
      const ph = ((f.pulsePhase + i / n) % 1) * 1.3 - 0.15
      segs.poly(line, 0.86, () => color, (u) => k * A * (0.05 + 0.12 * Math.exp(-(((u - ph) / 0.12) ** 2))) * (1 - 0.5 * u))
    }
  }
  const wristScreen = P2(f.wristL)
  bundle(wristScreen, 26, C.cyan, f.out.arm, 1)
  bundle([R[0] + 0.3, R[1] - 0.02], 14, C.warm, f.out.words, 2)
  bundle(P2(f.plate), 18, C.warm, f.out.plate, 3)

  if (extra) extra(segs, pts, P2)
  // ring: the one model
  const ringK = f.ring * A
  if (ringK > 0.002) {
    pts.add(R, 0.95, C.ink, (0.35 + 0.65 * f.ringFlash) * ringK, 26 + 16 * f.ringFlash)
  }

  // arms on top (thick strokes); the right arm rests
  const rb = robotLines(f.wristL, f.gripL)
  const armK = K * f.robot
  const ringPts: [number, number, number][] = Array.from({ length: 49 }, (_, i) => [R[0] + RING_R * Math.cos((2 * Math.PI * i) / 48), R[1] + RING_R * Math.sin((2 * Math.PI * i) / 48), 0.96])
  const vis = (p: V2) => keepOut(p[1])
  return (
    <FlatStage bloom={1.0} threshold={0.16}>
      <Quads buf={quads} />
      <Lines buf={segs} />
      <Sprites buf={pts} />
      {armK > 0.01 && rb.arms.map((a, i) => <GlowLine key={`a${i}`} points={a.map((p) => [...P2(p), 0.6] as [number, number, number])} color={palette.ink} width={i === 0 ? 3.2 : 2.6} opacity={clamp01(armK * (i === 0 ? 0.95 : 0.7) * vis(P2(a[2])))} />)}
      {armK > 0.01 && rb.fingers.map((a, i) => <GlowLine key={`f${i}`} points={a.map((p) => [...P2(p), 0.61] as [number, number, number])} color={palette.ink} width={2} opacity={clamp01(armK * (i < 2 ? 0.95 : 0.6))} />)}
      {pa && pa.length > 1 && <GlowLine points={pa.map((p) => [p[0], p[1], 0.7] as [number, number, number])} color={palette.flow} width={2.4} opacity={clamp01(0.85 * f.chunkA.k * A)} />}
      {pb && pb.length > 1 && <GlowLine points={pb.map((p) => [p[0], p[1], 0.7] as [number, number, number])} color={palette.flow} width={2.4} opacity={clamp01(0.85 * f.chunkB.k * A)} />}
      {ringK > 0.01 && <GlowLine points={ringPts} color={palette.ink} width={1.8 + 1.5 * f.ringFlash} opacity={clamp01(ringK)} />}
    </FlatStage>
  )
}
const easeCol = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))

export { KINDS, CLUSTERS }
