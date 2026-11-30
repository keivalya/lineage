/**
 * Per-frame buffers for the Code as Policies reel: fine segments and soft sprites drawn additively
 * in one call each, plus filled polygons that occlude what lies behind them. Positions arrive in
 * frame pixels and are converted to the orthographic stage's units here; z is a depth layer.
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Rgb, V3 } from './geometry'

const sx = (px: number) => (px - 540) / 120
const sy = (py: number) => (960 - py) / 120

/** Line segments with per-vertex colour, premultiplied by intensity. Points are [px, py, layer]. */
export class SegBuf {
  pos: number[] = []
  col: number[] = []
  seg(a: V3, b: V3, ca: Rgb, cb: Rgb = ca) {
    this.pos.push(sx(a[0]), sy(a[1]), a[2], sx(b[0]), sy(b[1]), b[2])
    this.col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2])
  }
  poly(pts: V3[], color: (u: number, i: number) => Rgb) {
    const n = Math.max(1, pts.length - 1)
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], color(i / n, i), color((i + 1) / n, i + 1))
  }
  /** Fade everything below `y0` px to nothing by `y1` px (keeps the world out of the caption band). */
  clipBelow(y0: number, y1: number) {
    clip(this.pos, this.col, y0, y1)
  }
}

/** Soft round sprites: position [px, py, layer], colour premultiplied, size in px. */
export class PtBuf {
  pos: number[] = []
  col: number[] = []
  size: number[] = []
  add(p: V3, c: Rgb, s: number) {
    this.pos.push(sx(p[0]), sy(p[1]), p[2])
    this.col.push(c[0], c[1], c[2])
    this.size.push(s)
  }
  clipBelow(y0: number, y1: number) {
    clip(this.pos, this.col, y0, y1)
  }
}

function clip(pos: number[], col: number[], y0: number, y1: number) {
  const a = sy(y0)
  const b = sy(y1)
  for (let i = 0; i < pos.length; i += 3) {
    const y = pos[i + 1]
    if (y >= a) continue
    const k = y <= b ? 0 : (y - b) / (a - b)
    col[i] *= k
    col[i + 1] *= k
    col[i + 2] *= k
  }
}

export const Lines: React.FC<{ buf: SegBuf; cap: number }> = ({ buf, cap }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 6), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cap * 6), 3))
    return g
  }, [cap])
  useLayoutEffect(() => {
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    const c = geometry.getAttribute('color') as THREE.BufferAttribute
    const n = Math.min(buf.pos.length, cap * 6)
    ;(p.array as Float32Array).set(buf.pos.length > n ? buf.pos.slice(0, n) : buf.pos)
    ;(c.array as Float32Array).set(buf.col.length > n ? buf.col.slice(0, n) : buf.col)
    p.needsUpdate = true
    c.needsUpdate = true
    geometry.setDrawRange(0, n / 3)
  })
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </lineSegments>
  )
}

const VERT = /* glsl */ `
attribute float psize;
attribute vec3 pcolor;
varying vec3 vColor;
void main() {
  vColor = pcolor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = psize;
}`

const FRAG = /* glsl */ `
varying vec3 vColor;
void main() {
  vec2 d = gl_PointCoord - vec2(0.5);
  float r = length(d) * 2.0;
  if (r > 1.0) discard;
  gl_FragColor = vec4(vColor * exp(-r * r * 4.0), 1.0);
}`

export const Sprites: React.FC<{ buf: PtBuf; cap: number }> = ({ buf, cap }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('pcolor', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(cap), 1))
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    return { geometry: g, material: m }
  }, [cap])
  useLayoutEffect(() => {
    const n = Math.min(buf.size.length, cap)
    ;(geometry.getAttribute('position').array as Float32Array).set(buf.pos.slice(0, n * 3))
    ;(geometry.getAttribute('pcolor').array as Float32Array).set(buf.col.slice(0, n * 3))
    ;(geometry.getAttribute('psize').array as Float32Array).set(buf.size.slice(0, n))
    geometry.getAttribute('position').needsUpdate = true
    geometry.getAttribute('pcolor').needsUpdate = true
    geometry.getAttribute('psize').needsUpdate = true
    geometry.setDrawRange(0, n)
  })
  return <points geometry={geometry} material={material} frustumCulled={false} />
}

/** A filled polygon given in frame pixels, at depth layer z (occludes additive light behind it). */
export const Fill: React.FC<{ outline: [number, number][]; z: number; color: string; opacity?: number }> = ({ outline, z, color, opacity = 1 }) => {
  const geometry = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(sx(x), sy(y))))), [outline])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} position={[0, 0, z]}>
      <meshBasicMaterial color={color} toneMapped={false} transparent={opacity < 1} opacity={opacity} />
    </mesh>
  )
}

/** Convex hull (monotone chain) of 2D points, counter-clockwise. */
export function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (p.length < 3) return p
  const cz = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: [number, number][] = []
  for (const q of p) {
    while (lower.length >= 2 && cz(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop()
    lower.push(q)
  }
  const upper: [number, number][] = []
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]
    while (upper.length >= 2 && cz(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop()
    upper.push(q)
  }
  upper.pop()
  lower.pop()
  return lower.concat(upper)
}
