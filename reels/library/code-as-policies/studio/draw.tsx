/**
 * Drawing the table world into per-frame buffers: grid, blocks, bowls, crosshairs, arrows, ghost
 * outlines, the carry arc and the threads that tie a code token to what it means on the table.
 * Everything is projected through a camera to frame pixels first (see geometry.ts).
 */
import { hex, mix, palette } from '@lineage/palette'
import React from 'react'
import { BLOCK, BOWL_H, BOWL_R, GRID, type Rgb, TABLE, type V2, type V3, circle, cubeEdges, dense, lerp, squareAt } from './geometry'
import { Fill, PtBuf, SegBuf, hull } from './gl'

export const COL = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  field: hex(palette.field),
  ember: hex(palette.ember),
  accent: hex(palette.regression),
  red: hex(palette.object),
  blue: hex('#7F9CF0'),
  noise: hex(palette.noise),
  grid: mix(palette.hairline, palette.field, 0.32),
}
export const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
export const css = (c: Rgb) => `rgb(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)})`
const GROUND = hex(palette.ground)
/** An object's dark body: the ground tinted by a little of its colour. */
export const body = (c: Rgb, k = 0.1) => css([GROUND[0] + (c[0] - GROUND[0]) * k, GROUND[1] + (c[1] - GROUND[1]) * k, GROUND[2] + (c[2] - GROUND[2]) * k])

export type Project = (p: V3) => V3
export type Layers = { segs: SegBuf; pts: PtBuf; fills: React.ReactNode[] }
export const layers = (): Layers => ({ segs: new SegBuf(), pts: new PtBuf(), fills: [] })

/** Project to [px, py, layer]: the layer puts nearer things in front (larger is nearer). */
export const at = (P: Project, p: V3, layer: number): V3 => {
  const q = P(p)
  return [q[0], q[1], layer]
}

/** The table grid, every 0.1, fading towards the edges of the table. */
export function grid(L: Layers, P: Project, k = 1, centre: V2 = [0, 0.02]) {
  const fade = (x: number, y: number) => {
    const r = Math.hypot((x - centre[0]) / 0.52, (y - centre[1]) / 0.3)
    return Math.max(0, 1 - r) ** 1.2
  }
  const line = (pts: V3[]) => L.segs.poly(pts.map((p) => at(P, p, 0)), (_, i) => k3(COL.grid, k * 0.55 * fade(pts[i][0], pts[i][1])))
  for (let x = -0.5; x <= 0.501; x += GRID) line(dense([[x, TABLE.y0, 0], [x, TABLE.y1, 0]], 0.02))
  for (let y = -0.2; y <= 0.301; y += GRID) line(dense([[TABLE.x0, y, 0], [TABLE.x1, y, 0]], 0.02))
}

/** A block: a dark body tinted by its colour, luminous edges, a soft pool of light under it. */
export function block(L: Layers, P: Project, c: V2, color: Rgb, k = 1, lift = 0, layer = 2, key = 'b') {
  if (k <= 0.005) return
  const edges = cubeEdges(c, BLOCK, lift)
  const corners = edges.flat().map((p) => P(p))
  L.fills.push(<Fill key={`fill-${key}`} outline={hull(corners.map((q) => [q[0], q[1]] as [number, number]))} z={layer} color={body(color, 0.13 * Math.min(1, k))} />)
  edges.forEach((e, i) => {
    const bright = i === 1 ? 1 : i === 0 ? 0.55 : 0.75 // top ring brightest
    L.segs.poly(dense(e, 0.006).map((p) => at(P, p, layer + 0.5)), () => k3(color, k * bright))
  })
  if (lift < 0.2) {
    const pool = circle(c, BLOCK * 0.95, 0.001, 40)
    L.segs.poly(pool.map((p) => at(P, p, 0.4)), () => k3(color, 0.18 * k * Math.max(0, 1 - lift / 0.12)))
  }
}

/** A bowl: rim, base and the two silhouette lines between them. */
export function bowl(L: Layers, P: Project, c: V2, color: Rgb, k = 1, layer = 2, key = 'w') {
  if (k <= 0.005) return
  const rim = circle(c, BOWL_R, BOWL_H, 72)
  const base = circle(c, BOWL_R * 0.62, 0, 72)
  const qs = [...rim, ...base].map((p) => P(p))
  L.fills.push(<Fill key={`fill-${key}`} outline={hull(qs.map((q) => [q[0], q[1]] as [number, number]))} z={layer} color={body(color, 0.1 * Math.min(1, k))} />)
  L.segs.poly(rim.map((p) => at(P, p, layer + 0.5)), () => k3(color, k))
  L.segs.poly(base.map((p) => at(P, p, layer + 0.5)), () => k3(color, 0.45 * k))
  const inner = circle(c, BOWL_R * 0.84, BOWL_H * 0.92, 72)
  L.segs.poly(inner.map((p) => at(P, p, layer + 0.5)), () => k3(color, 0.22 * k))
  for (const s of [-1, 1]) L.segs.poly(dense([[c[0] + s * BOWL_R, c[1], BOWL_H], [c[0] + s * BOWL_R * 0.62, c[1], 0]], 0.005).map((p) => at(P, p, layer + 0.5)), () => k3(color, 0.6 * k))
}

/** A dashed outline on the table (where something was, or might go). */
export function dashedSquare(L: Layers, P: Project, c: V2, color: Rgb, k = 1, dash = 0.008, side = BLOCK, layer = 1) {
  if (k <= 0.005) return
  const pts = dense(squareAt(c, side, 0.001), 0.002)
  for (let i = 0; i < pts.length - 1; i++) if (Math.floor(i * 0.002 / dash) % 2 === 0) L.segs.seg(at(P, pts[i], layer), at(P, pts[i + 1], layer), k3(color, k))
}

/** A crosshair on the table: what a perception call returns. */
export function crosshair(L: Layers, P: Project, c: V2, color: Rgb, k = 1, r = 0.045, layer = 6) {
  if (k <= 0.005) return
  L.segs.poly(circle(c, r * 0.55, 0.002, 48).map((p) => at(P, p, layer)), () => k3(color, k))
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) L.segs.poly(dense([[c[0] + dx * r * 0.3, c[1] + dy * r * 0.3, 0.002], [c[0] + dx * r, c[1] + dy * r, 0.002]], 0.004).map((p) => at(P, p, layer)), () => k3(color, k))
  L.pts.add(at(P, [c[0], c[1], 0.002], layer + 1), k3(color, 1.2 * k), 9)
}

/** An arrow along the table from a to b (drawn up to fraction u), with a head. */
export function arrow(L: Layers, P: Project, a: V2, b: V2, color: Rgb, k = 1, u = 1, z = 0.003, layer = 6, head = 0.016) {
  if (k <= 0.005 || u <= 0.001) return
  const e: V2 = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]
  L.segs.poly(dense([[a[0], a[1], z], [e[0], e[1], z]], 0.003).map((p) => at(P, p, layer)), () => k3(color, k))
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l = Math.hypot(dx, dy) || 1
  const ux = dx / l
  const uy = dy / l
  for (const s of [-1, 1]) L.segs.seg(at(P, [e[0], e[1], z], layer), at(P, [e[0] - head * ux - s * head * 0.6 * uy, e[1] - head * uy + s * head * 0.6 * ux, z], layer), k3(color, k))
}

/**
 * A bundle of fine threads from a token (pixel span x0..x1 at y) to a point on the table, like
 * string art: each thread is a cubic from a point along the token to a point on a small ring
 * around the target, its control points pushed sideways in a twist so the bundle swells into a
 * spindle between its two narrow ends. `grow` reveals it from the token.
 */
export function threads(L: Layers, from: { x0: number; x1: number; y: number }, to: [number, number], color: Rgb, k = 1, grow = 1, n = 48, spread = 18, seed = 1, layer = 20, swell = 34) {
  if (k <= 0.005 || grow <= 0.001) return
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1)
    const sx = lerp(from.x0, from.x1, u)
    const ang = 2 * Math.PI * (u + seed * 0.13)
    const tx = to[0] + spread * Math.cos(ang)
    const ty = to[1] + spread * 0.42 * Math.sin(ang)
    const dy = ty - from.y
    const side = swell * Math.sin(2 * Math.PI * u + seed)
    const c1: [number, number] = [sx + side, from.y + dy * 0.4]
    const c2: [number, number] = [tx - side * 0.8, ty - dy * 0.38]
    const m = 44
    const pts: V3[] = []
    const last = Math.max(1, Math.round(m * grow))
    for (let j = 0; j <= last; j++) {
      const t = j / m
      const a = (1 - t) ** 3
      const b = 3 * (1 - t) ** 2 * t
      const c = 3 * (1 - t) * t * t
      const d = t ** 3
      pts.push([a * sx + b * c1[0] + c * c2[0] + d * tx, a * from.y + b * c1[1] + c * c2[1] + d * ty, layer])
    }
    L.segs.poly(pts, (v) => k3(color, k * (0.06 + 0.12 * Math.sin(Math.PI * v) ** 2)))
  }
}
