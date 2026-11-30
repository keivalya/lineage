/**
 * The OpenVLA world, drawn inside one rotated group on the shared FlatStage:
 *   Tower    seven weight planes (hairline grids over dark fills, so upper planes occlude lower ones)
 *   Strips   the two thin matrices of a plane, as value profiles along two of its edges
 *   Robot    a generic arm at a table with a carrot and a bowl, and a camera whose light rises
 *            into the vision planes
 *   Tokens   seven action-token cells above the top plane
 * Every per-plane quantity comes from a `state(k)` function, so the reel and the styleframes draw
 * exactly the same thing.
 */
import { mix, palette } from '@lineage/palette'
import { GlowLine, Segments, packPolylines, rgbScale } from '@lineage/three'
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { AMP, ARM, BOWL, CAMERA, CARROT, HOME, type Kind, LORA, N, PLANES, type Plane, RANK, ROT, TABLE_HALF, TABLE_Y, TOKENS_Y, type V3, type View, loraHeight, planePoint, ring, rng, roughHeight, toScreen } from './geometry'

export type PlaneState = {
  heat: number // 0..1 full fine-tuning: the whole plane trains
  rough: number // 0..1 amplitude of the full-rank relief
  lora: number // 0..1 amplitude of the low-rank swell
  sweep: number // 0..1 how far the product has spread from the front corner
  stripB: number // 0..1 draw-in of the row matrix (left edge)
  stripA: number // 0..1 draw-in of the column matrix (right edge)
  glow: number // extra light, e.g. a scan
  dim: number // overall brightness
}
export const FROZEN: PlaneState = { heat: 0, rough: 0, lora: 0, sweep: 0, stripB: 0, stripA: 0, glow: 0, dim: 1 }
export const ADAPTED: PlaneState = { heat: 0, rough: 0, lora: 1, sweep: 1, stripB: 1, stripA: 1, glow: 0, dim: 1 }

const KIND_COLOR: Record<Kind, string> = { vision: palette.field, projector: '#9FD8F0', language: '#B9C7FF' }
export const planeColor = (k: Kind) => KIND_COLOR[k]
const FILL = '#070A13'

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
/** Front corner of every plane is (u, v) = (-1, 1); the product spreads from there. */
const reveal = (u: number, v: number, sweep: number) => smooth((sweep * 1.3 - ((u + 1) + (1 - v)) / 4) / 0.3)

export function surface(p: Plane, st: PlaneState, i: number, j: number, t: number): number {
  const u = -1 + (2 * i) / N
  const v = -1 + (2 * j) / N
  let w = 0
  if (st.rough > 0) w += AMP.full * st.rough * roughHeight(p.k, i, j, t)
  if (st.lora > 0) w += AMP.lora * st.lora * reveal(u, v, st.sweep) * loraHeight(p.k, u, v)
  return w
}

// ----- the tower ----------------------------------------------------------------------------------
export const Tower: React.FC<{ state: (k: number) => PlaneState; t: number }> = ({ state, t }) => {
  const built = useMemo(() => {
    const V = (N + 1) * (N + 1)
    const segs = 2 * (N + 1) * N
    return PLANES.map(() => {
      const lines = new THREE.BufferGeometry()
      lines.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segs * 6), 3))
      lines.setAttribute('color', new THREE.BufferAttribute(new Float32Array(segs * 6), 3))
      const fill = new THREE.BufferGeometry()
      fill.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3))
      const idx: number[] = []
      for (let i = 0; i < N; i++)
        for (let j = 0; j < N; j++) {
          const a = i * (N + 1) + j
          idx.push(a, a + 1, a + N + 1, a + 1, a + N + 2, a + N + 1)
        }
      fill.setIndex(idx)
      return { lines, fill }
    })
  }, [])
  useLayoutEffect(() => {
    PLANES.forEach((p, k) => {
      const st = state(k)
      const { lines, fill } = built[k]
      const H = new Float32Array((N + 1) * (N + 1))
      for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) H[i * (N + 1) + j] = surface(p, st, i, j, t)
      const fp = fill.getAttribute('position') as THREE.BufferAttribute
      for (let i = 0; i <= N; i++)
        for (let j = 0; j <= N; j++) {
          const q = planePoint(p, -1 + (2 * i) / N, -1 + (2 * j) / N, H[i * (N + 1) + j] - 0.004)
          fp.setXYZ(i * (N + 1) + j, q[0], q[1], q[2])
        }
      fp.needsUpdate = true
      const lp = lines.getAttribute('position') as THREE.BufferAttribute
      const lc = lines.getAttribute('color') as THREE.BufferAttribute
      const base = planeColor(p.kind)
      const color = (i: number, j: number): [number, number, number] => {
        const u = -1 + (2 * i) / N
        const v = -1 + (2 * j) / N
        const edge = i === 0 || j === 0 || i === N || j === N ? 1.8 : 1
        const cool = rgbScale(mix(base, base, 0), (0.19 + 0.45 * st.glow) * edge)
        const hot = rgbScale(mix(palette.ember, '#FFC48A', 0.2 * Math.abs(H[i * (N + 1) + j]) / AMP.full), (0.32 + 0.25 * st.glow) * edge)
        const c = [0, 1, 2].map((m) => cool[m] * (1 - st.heat) + hot[m] * st.heat) as [number, number, number]
        const lit = st.lora > 0 ? Math.abs(loraHeight(p.k, u, v)) * reveal(u, v, st.sweep) * st.lora : 0
        for (let m = 0; m < 3; m++) c[m] *= 1 - 0.55 * lit
        if (st.lora > 0) {
          const lw = Math.abs(loraHeight(p.k, u, v)) * reveal(u, v, st.sweep) * st.lora
          const e = rgbScale(mix(palette.ember, '#FFC48A', lw * lw), 0.8 * lw * edge)
          for (let m = 0; m < 3; m++) c[m] += e[m]
        }
        return [c[0] * st.dim, c[1] * st.dim, c[2] * st.dim]
      }
      let o = 0
      const put = (i0: number, j0: number, i1: number, j1: number) => {
        const a = planePoint(p, -1 + (2 * i0) / N, -1 + (2 * j0) / N, H[i0 * (N + 1) + j0])
        const b = planePoint(p, -1 + (2 * i1) / N, -1 + (2 * j1) / N, H[i1 * (N + 1) + j1])
        lp.setXYZ(o, a[0], a[1], a[2])
        lp.setXYZ(o + 1, b[0], b[1], b[2])
        const ca = color(i0, j0)
        const cb = color(i1, j1)
        lc.setXYZ(o, ca[0], ca[1], ca[2])
        lc.setXYZ(o + 1, cb[0], cb[1], cb[2])
        o += 2
      }
      for (let i = 0; i <= N; i++) for (let j = 0; j < N; j++) put(i, j, i, j + 1)
      for (let j = 0; j <= N; j++) for (let i = 0; i < N; i++) put(i, j, i + 1, j)
      lp.needsUpdate = true
      lc.needsUpdate = true
    })
  })
  return (
    <>
      {built.map(({ lines, fill }, k) => (
        <group key={k}>
          <mesh geometry={fill} renderOrder={0}>
            <meshBasicMaterial color={FILL} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={2} polygonOffsetUnits={2} toneMapped={false} />
          </mesh>
          <lineSegments geometry={lines} renderOrder={1}>
            <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </lineSegments>
        </group>
      ))}
    </>
  )
}

// ----- the two thin matrices of a plane -----------------------------------------------------------
/**
 * The two thin matrices of a plane, drawn as matrices: B (rows by rank) is a thin grid ribbon along
 * the left edge (u = -1), A (rank by columns) along the right edge (v = +1). Each lane carries its
 * values as a curve. Both draw in from the front corner, where they meet.
 */
const LANE = 0.075 // lane width, world units (two lanes: rank 2)
const GAP = 0.06 // gap between the plane and its strip

function stripPoint(p: Plane, which: 'B' | 'A', x: number, lane: number, w: number): V3 {
  // x runs 1 -> -1 away from the front corner; lane is 0..RANK across the ribbon
  const off = (GAP + LANE * lane) / p.half
  return which === 'B' ? planePoint(p, -1 - off, x, w) : planePoint(p, -x, 1 + off, w)
}

export function stripGrid(p: Plane, which: 'B' | 'A', reach: number): V3[][] {
  const out: V3[][] = []
  const x1 = 1 - 2 * reach
  for (let l = 0; l <= RANK; l++) out.push([stripPoint(p, which, 1, l, 0), stripPoint(p, which, x1, l, 0)])
  for (let i = 0; i <= N * reach + 1e-6; i++) {
    const x = 1 - (2 * i) / N
    out.push([stripPoint(p, which, x, 0, 0), stripPoint(p, which, x, RANK, 0)])
  }
  return out
}

export function stripCurves(p: Plane, which: 'B' | 'A', reach: number): V3[][] {
  const out: V3[][] = []
  const n = 40
  for (let r = 0; r < RANK; r++) {
    const pts: V3[] = []
    for (let s = 0; s <= n * reach; s++) {
      const x = 1 - (2 * s) / n
      const w = 0.1 * (which === 'B' ? LORA[p.k].b[r](x) : LORA[p.k].a[r](-x))
      pts.push(stripPoint(p, which, x, r + 0.5, w))
    }
    if (pts.length > 1) out.push(pts)
  }
  return out
}

export const Strips: React.FC<{ state: (k: number) => PlaneState; width?: number }> = ({ state, width = 1.6 }) => {
  const grid: V3[][] = []
  const gridGain: number[] = []
  const curves: { pts: V3[]; o: number; key: string }[] = []
  PLANES.forEach((p, k) => {
    const st = state(k)
    for (const which of ['B', 'A'] as const) {
      const reach = which === 'B' ? st.stripB : st.stripA
      if (reach <= 0.01) continue
      for (const seg of stripGrid(p, which, reach)) {
        grid.push(seg)
        gridGain.push(st.dim * Math.min(1, 0.3 + reach))
      }
      stripCurves(p, which, reach).forEach((pts, r) => curves.push({ pts, o: Math.min(1, 0.35 + reach) * st.dim, key: `${k}${which}${r}` }))
    }
  })
  const packed = grid.length ? packPolylines(grid, (li) => rgbScale(hexRgb(palette.ember), 0.95 * gridGain[li])) : null
  return (
    <>
      {packed && <Segments positions={packed.positions} colors={packed.colors} />}
      {curves.map((c) => <GlowLine key={c.key} points={c.pts} color={'#FFB36B'} width={width} opacity={c.o} />)}
    </>
  )
}

const hexRgb = (c: string): [number, number, number] => mix(c, c, 0)

// ----- the robot below the tower ------------------------------------------------------------------
const THREADS = (() => {
  const r = rng(77)
  return Array.from({ length: 16 }, (_, i) => (i % 2 ? [-1, r.range(-0.7, 1)] : [r.range(-1, 0.7), 1]) as [number, number])
})()

export const Robot: React.FC<{ light: number; threads: number }> = ({ light, threads }) => {
  const tableEdge: V3[] = [[-TABLE_HALF, TABLE_Y, -TABLE_HALF], [TABLE_HALF, TABLE_Y, -TABLE_HALF], [TABLE_HALF, TABLE_Y, TABLE_HALF], [-TABLE_HALF, TABLE_Y, TABLE_HALF], [-TABLE_HALF, TABLE_Y, -TABLE_HALF]]
  const tip = ARM[ARM.length - 1]
  const fingers: V3[][] = [
    [ARM[ARM.length - 2], [tip[0] - 0.06, tip[1] - 0.12, tip[2] + 0.04]],
    [ARM[ARM.length - 2], [tip[0] + 0.07, tip[1] - 0.12, tip[2] - 0.05]],
  ]
  const p0 = PLANES[0]
  const lens: V3 = [CAMERA[0] - 0.12, CAMERA[1] - 0.06, CAMERA[2] - 0.12]
  return (
    <>
      <GlowLine points={tableEdge} color={palette.muted} width={1.2} opacity={0.45 * (0.6 + 0.4 * light)} />
      <GlowLine points={ARM} color={palette.ink} width={3} opacity={0.5 + 0.5 * light} />
      {fingers.map((f, i) => <GlowLine key={i} points={f} color={palette.ink} width={2.2} opacity={0.5 + 0.5 * light} />)}
      {ARM.slice(1, -1).map((j, i) => <GlowLine key={`j${i}`} points={ring(j, 0.045, 0, 16)} color={palette.ink} width={1.6} opacity={0.5 + 0.5 * light} />)}
      <GlowLine points={ring(ARM[0], 0.14, 0, 32)} color={palette.ink} width={1.6} opacity={0.4 + 0.4 * light} />
      <GlowLine points={CARROT} color={palette.object} width={6} opacity={0.6 + 0.4 * light} />
      <GlowLine points={ring(BOWL.c, BOWL.r, 0.13)} color={palette.object} width={1.8} opacity={0.5 + 0.4 * light} />
      <GlowLine points={ring(BOWL.c, BOWL.r * 0.55)} color={palette.object} width={1.4} opacity={0.35 + 0.3 * light} />
      <GlowLine points={[CAMERA, lens]} color={palette.muted} width={2.5} opacity={0.6 + 0.4 * light} />
      <GlowLine points={ring(CAMERA, 0.07, 0, 16)} color={palette.muted} width={1.6} opacity={0.6 + 0.4 * light} />
      {threads > 0.01 &&
        THREADS.map(([u, v], i) => <GlowLine key={`t${i}`} points={[CAMERA, planePoint(p0, u, v, 0)]} color={palette.field} width={1} opacity={threads * (0.22 + 0.14 * ((i * 7) % 3))} />)}
    </>
  )
}

// ----- action tokens above the tower --------------------------------------------------------------
export const Tokens: React.FC<{ on: number }> = ({ on }) => {
  if (on <= 0.01) return null
  const cells = Array.from({ length: 7 }, (_, i) => {
    const c = -0.9 + (1.8 * i) / 6
    const h = 0.09
    const sq: V3[] = [[c - h, TOKENS_Y, -h], [c + h, TOKENS_Y, -h], [c + h, TOKENS_Y, h], [c - h, TOKENS_Y, h], [c - h, TOKENS_Y, -h]]
    return sq
  })
  return (
    <>
      {cells.map((sq, i) => <GlowLine key={i} points={sq} color={palette.tokens} width={2} opacity={0.85 * on} />)}
      <GlowLine points={[[0, PLANES[6].y + 0.05, 0], [0, TOKENS_Y - 0.05, 0]]} color={palette.tokens} width={1} opacity={0.35 * on} />
    </>
  )
}

/** The rotated group every world element lives in. */
export const World: React.FC<{ view?: View; children: React.ReactNode }> = ({ view = HOME, children }) => (
  <group position={[view.x, view.y, 0]} scale={[view.s, view.s, view.s]}>
    <group rotation={[ROT.pitch, ROT.yaw, 0]}>{children}</group>
  </group>
)

/** A small in-world tag (HTML), anchored to a world point. */
export const Tag: React.FC<{ text: string; at: V3; view?: View; opacity: number; dx?: number; align?: 'left' | 'right'; color?: string }> = ({ text, at, view = HOME, opacity, dx = 24, align = 'left', color = palette.ink }) => {
  if (opacity <= 0.01) return null
  const [x, y] = toScreen(at, view)
  return (
    <div style={{ position: 'absolute', top: y - 17, ...(align === 'left' ? { left: x + dx } : { right: 1080 - x + dx }), fontSize: 28, fontWeight: 520, fontStretch: '80%', color, opacity, whiteSpace: 'nowrap', textShadow: `0 0 14px ${palette.ground}, 0 0 4px ${palette.ground}` }}>
      {text}
    </div>
  )
}

