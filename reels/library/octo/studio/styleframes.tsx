/**
 * Three styleframes for the Octo reel, each a different visual language for the same idea (ART.md
 * asks for three before animating). The moment shown: a training example without a wrist camera
 * (masked), readouts gathering what is there, and a new force sensor's tokens slotted in.
 *   A  Arc loom      the token row with every permitted attention pair as string-art arcs (flat)
 *   B  Vaults        the same arcs rising off a reflective floor, seen in perspective
 *   C  Mask lattice  the query-by-key attention mask as an isometric lattice of lit cells
 * Rendered from a scratch entry point (reels/studio/out/octo/entry.tsx), not registered in Root.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { hex, palette } from '@lineage/palette'
import { DeepStage, FlatStage } from '@lineage/three'
import React, { useMemo } from 'react'
import * as THREE from 'three'
import { ALL_PAIRS, type Kind, type P3, SEQ, type Tok, arc, attends, chunk, layout, spline } from './geometry'
import { Hairlines, type Rgb, SHAPE, SegWriter, SpriteWriter, Sprites, scale3 } from './gl'

const HEADER = { title: 'Octo', credit: 'Octo Model Team, arXiv 2024' }
const illustration: Honesty[] = [{ start: 0, end: 99, label: 'Conceptual illustration', kind: 'illustration' }]
const cueAt = (text: string) => [{ index: 1, scene: 'core', start: -5, end: 99, text }]

export const KIND_COLOR: Record<Kind, Rgb> = {
  task: hex('#F1DFB6'),
  cam: hex(palette.field),
  wrist: hex(palette.field),
  force: hex(palette.ember),
  readout: hex(palette.diffusion),
}
const present = (t: Tok) => t.kind !== 'wrist'
const XS = layout(1)
const Y0 = 0.25

function arcLines(fill: (seg: SegWriter) => void) {
  return (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 200000)
    fill(w)
    return w.n
  }
}

/** The arcs of every pair present, as a few hairlines each (heights vary only for legibility). */
function drawArcs(w: SegWriter, toP: (x: number, y: number) => P3, gain = 1, heads = 8) {
  for (const p of ALL_PAIRS) {
    const a = SEQ[p.a]
    const b = SEQ[p.b]
    if (!(attends(b, a, present) || attends(a, b, present))) continue
    const span = XS[p.b] - XS[p.a]
    const ca = KIND_COLOR[a.kind]
    const cb = KIND_COLOR[b.kind]
    const k = (b.kind === 'readout' ? 0.07 : 0.042) * gain
    for (let h = 0; h < heads; h++) {
      const f = 0.8 + (0.2 * h) / Math.max(1, heads - 1)
      const pts = arc(XS[p.a], XS[p.b], Y0, span * 0.5 * f, 36).map(([x, y]) => toP(x, y))
      w.poly(pts, (u) => {
        const m = Math.min(1, Math.max(0, (u - 0.1) / 0.6))
        const e = k * (0.5 + 0.5 * Math.sin(Math.PI * u))
        return [(ca[0] + (cb[0] - ca[0]) * m) * e, (ca[1] + (cb[1] - ca[1]) * m) * e, (ca[2] + (cb[2] - ca[2]) * m) * e]
      })
    }
  }
}

function drawTokens(w: SpriteWriter, toP: (x: number, y: number) => P3, scale = 1) {
  for (const t of SEQ) {
    const p = toP(XS[t.i], Y0)
    const c = KIND_COLOR[t.kind]
    if (t.kind === 'wrist') w.add(p, scale3(hex(palette.muted), 0.9), 24 * scale, SHAPE.socket)
    else if (t.kind === 'readout') w.add(p, c, 38 * scale, SHAPE.ring)
    else if (t.kind === 'force') w.add(p, c, 26 * scale, SHAPE.diamond)
    else if (t.kind === 'task') w.add(p, c, 19 * scale, SHAPE.square)
    else w.add(p, c, 19 * scale, SHAPE.disc)
  }
}

/** The small head under the last readout and its 7-trace, 4-step action chunk. */
function drawHead(w: SegWriter, s: SpriteWriter | null, toP: (x: number, y: number) => P3) {
  const gold = hex(palette.diffusion)
  const ro = SEQ.filter((t) => t.kind === 'readout' && t.step === 1)[0]
  const rx = XS[ro.i]
  const cx = rx - 0.95
  const rows = [-0.75, -1.12, -1.49]
  const cols = Array.from({ length: 6 }, (_, k) => cx - 0.75 + (1.5 * k) / 5)
  // threads from the readout down into the first layer
  for (const x of cols) w.poly(spline([[rx, Y0 - 0.12], [rx - 0.1, Y0 - 0.45], [x, rows[0]]], 8).map(([a, b]) => toP(a, b)), (u) => scale3(gold, 0.18 + 0.2 * u))
  for (let r = 0; r < rows.length - 1; r++) for (const a of cols) for (const b of cols) w.seg(toP(a, rows[r]), toP(b, rows[r + 1]), scale3(gold, 0.09))
  if (s) for (const y of rows) for (const x of cols) s.add(toP(x, y), scale3(gold, 0.9), 9, SHAPE.disc)
  const ch = chunk(7, 4)
  const x0 = cx - 0.85
  const x1 = cx + 0.85
  ch.forEach((vals, d) => {
    const yb = -1.95 - d * 0.13
    const pts = vals.map((v, k) => [x0 + ((x1 - x0) * k) / 3, yb + 0.045 * v] as [number, number])
    w.poly(spline(pts, 10).map(([a, b]) => toP(a, b)), () => scale3(gold, 0.55))
    if (s) pts.forEach(([a, b]) => s.add(toP(a, b), scale3(gold, 0.8), 5, SHAPE.disc))
  })
  for (const x of cols) w.seg(toP(x, rows[2]), toP(cx, -1.82), scale3(gold, 0.05))
}

// ---------------------------------------------------------------------------------------------
// A: arc loom (flat)
// ---------------------------------------------------------------------------------------------
const flat = (x: number, y: number): P3 => [x, y, 0]

export const StyleA: React.FC = () => (
  <Frame header={HEADER} honesty={illustration} cues={cueAt('New sensor, new tokens.')} duration={99}>
    <FlatStage bloom={0.9} threshold={0.16}>
      <Hairlines cap={200000} fill={arcLines((w) => {
        drawArcs(w, flat, 1, 5)
        w.seg([-4.4, Y0, 0], [4.4, Y0, 0], scale3(hex(palette.ink), 0.06))
        drawHead(w, null, flat)
      })} />
      <Sprites cap={400} fill={(p, t, s, sh) => {
        const w = new SpriteWriter(p, t, s, sh, 400)
        drawTokens(w, flat)
        const seg = new SegWriter(new Float32Array(6), new Float32Array(6), 0)
        drawHead(seg, w, flat)
        return w.n
      }} />
    </FlatStage>
  </Frame>
)

// ---------------------------------------------------------------------------------------------
// B: vaults (perspective, reflective floor)
// ---------------------------------------------------------------------------------------------
const deep = (x: number, y: number): P3 => [x, y - Y0, 0]
const mirror = (x: number, y: number): P3 => [x, -(y - Y0), 0]

export const StyleB: React.FC = () => {
  const floor = useMemo(() => {
    const lines: [P3, P3][] = []
    for (let i = -10; i <= 10; i++) lines.push([[i * 0.5, -0.001, -6], [i * 0.5, -0.001, 0.2]])
    for (let j = -12; j <= 0; j++) lines.push([[-5, -0.001, j * 0.5], [5, -0.001, j * 0.5]])
    return lines
  }, [])
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('New sensor, new tokens.')} duration={99}>
      <DeepStage position={[6.4, 0.9, 11.5]} target={[0.2, 1.05, 0]} fov={33} bloom={1.0}>
        <fog attach="fog" args={[palette.ground, 6, 16]} />
        <Hairlines cap={260000} fill={arcLines((w) => {
          drawArcs(w, deep, 1, 5)
          drawArcs(w, mirror, 0.1, 2)
          for (const [a, b] of floor) w.seg([a[0], a[1], a[2]], [b[0], b[1], b[2]], scale3(hex(palette.field), 0.035))
        })} />
        <Sprites perspective cap={200} fill={(p, t, s, sh) => {
          const w = new SpriteWriter(p, t, s, sh, 200)
          drawTokens(w, deep, 0.012)
          return w.n
        }} />
      </DeepStage>
    </Frame>
  )
}

// ---------------------------------------------------------------------------------------------
// C: mask lattice (isometric)
// ---------------------------------------------------------------------------------------------
export const StyleC: React.FC = () => {
  const N = SEQ.length
  const cell = 0.2
  const { mesh, edges } = useMemo(() => {
    const lit: [number, number][] = []
    for (let q = 0; q < N; q++) for (let k = 0; k < N; k++) if (attends(SEQ[q], SEQ[k], present)) lit.push([q, k])
    const box = new THREE.BoxGeometry(cell * 0.86, cell * 0.5, cell * 0.86)
    const mats = [0.55, 0.55, 1.0, 0.2, 0.32, 0.32].map((v) => new THREE.MeshBasicMaterial({ color: new THREE.Color(v, v, v), toneMapped: false }))
    const m = new THREE.InstancedMesh(box, mats, lit.length)
    const o = new THREE.Object3D()
    const edgePts: number[] = []
    lit.forEach(([q, k], idx) => {
      const x = (k - N / 2) * cell
      const z = (q - N / 2) * cell
      o.position.set(x, cell * 0.25, z)
      o.updateMatrix()
      m.setMatrixAt(idx, o.matrix)
      const c = KIND_COLOR[SEQ[q].kind]
      m.setColorAt(idx, new THREE.Color(c[0] * 0.8, c[1] * 0.8, c[2] * 0.8))
      const h = cell * 0.43
      const y1 = cell * 0.5
      for (const [dx, dz] of [[-h, -h], [h, -h], [h, h], [-h, h]]) edgePts.push(x + dx, y1, z + dz)
    })
    const eg = new THREE.BufferGeometry()
    const segs: number[] = []
    for (let i = 0; i < edgePts.length; i += 12) {
      for (let c = 0; c < 4; c++) {
        const a = i + c * 3
        const b = i + ((c + 1) % 4) * 3
        segs.push(edgePts[a], edgePts[a + 1], edgePts[a + 2], edgePts[b], edgePts[b + 1], edgePts[b + 2])
      }
    }
    eg.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3))
    return { mesh: m, edges: eg }
  }, [N])
  const tokens = (pos: Float32Array, tint: Float32Array, size: Float32Array, shape: Float32Array) => {
    const w = new SpriteWriter(pos, tint, size, shape, 200)
    for (const t of SEQ) {
      const c = KIND_COLOR[t.kind]
      const sh = t.kind === 'wrist' ? SHAPE.socket : t.kind === 'readout' ? SHAPE.ring : t.kind === 'force' ? SHAPE.diamond : t.kind === 'task' ? SHAPE.square : SHAPE.disc
      const col = t.kind === 'wrist' ? scale3(hex(palette.muted), 0.5) : c
      w.add([(t.i - N / 2) * cell, 0, (-N / 2 - 1.2) * cell], col, t.kind === 'readout' ? 18 : 12, sh)
      w.add([(-N / 2 - 1.2) * cell, 0, (t.i - N / 2) * cell], col, t.kind === 'readout' ? 18 : 12, sh)
    }
    return w.n
  }
  return (
    <Frame header={HEADER} honesty={illustration} cues={cueAt('Readouts read every row. No column reads them.')} duration={99}>
      <FlatStage bloom={0.75} threshold={0.3}>
        <group position={[0, 0.7, 0]} rotation={[Math.atan(1 / Math.SQRT2), -Math.PI / 4, 0]} scale={1.18}>
          <primitive object={mesh} />
          <lineSegments geometry={edges}>
            <lineBasicMaterial color={palette.ink} transparent opacity={0.35} toneMapped={false} />
          </lineSegments>
          <Sprites cap={200} fill={tokens} />
        </group>
      </FlatStage>
    </Frame>
  )
}
