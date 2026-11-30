/**
 * Three.js pieces for the RT-2 reel that the shared kit does not have: soft round sprites with
 * per-point size and colour, and a segment buffer rewritten every frame. Both draw additively, so
 * light adds up where points and lines overlap, and both take positions already projected to
 * screen units (z is a depth layer: larger is nearer).
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Rgb } from './geometry'

type P = [number, number, number]

/** Builder for line segments with per-vertex colour (premultiplied by intensity). */
export class SegBuf {
  pos: number[] = []
  col: number[] = []
  seg(a: P, b: P, ca: Rgb, cb: Rgb = ca) {
    this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2])
    this.col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2])
  }
  /** A polyline; colour as a function of the vertex index fraction. */
  poly(pts: P[], color: (u: number, i: number) => Rgb) {
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], color(i / Math.max(1, pts.length - 1), i), color((i + 1) / Math.max(1, pts.length - 1), i + 1))
  }
  get count() {
    return this.pos.length / 6
  }
}

/** Builder for sprites: position, colour (premultiplied), size in pixels. */
export class PtBuf {
  pos: number[] = []
  col: number[] = []
  size: number[] = []
  add(p: P, c: Rgb, s: number) {
    this.pos.push(p[0], p[1], p[2])
    this.col.push(c[0], c[1], c[2])
    this.size.push(s)
  }
  get count() {
    return this.size.length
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
    ;(p.array as Float32Array).set(n === buf.pos.length ? buf.pos : buf.pos.slice(0, n))
    ;(c.array as Float32Array).set(n === buf.col.length ? buf.col : buf.col.slice(0, n))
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
  float core = exp(-r * r * 4.0);
  gl_FragColor = vec4(vColor * core, 1.0);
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
    const n = Math.min(buf.count, cap)
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    const c = geometry.getAttribute('pcolor') as THREE.BufferAttribute
    const s = geometry.getAttribute('psize') as THREE.BufferAttribute
    ;(p.array as Float32Array).set(buf.pos.slice(0, n * 3))
    ;(c.array as Float32Array).set(buf.col.slice(0, n * 3))
    ;(s.array as Float32Array).set(buf.size.slice(0, n))
    p.needsUpdate = true
    c.needsUpdate = true
    s.needsUpdate = true
    geometry.setDrawRange(0, n)
  })
  return <points geometry={geometry} material={material} frustumCulled={false} />
}

/** A filled polygon in screen units at depth layer z (occludes lines behind it). */
export const Fill: React.FC<{ outline: [number, number][]; z: number; color: string }> = ({ outline, z, color }) => {
  const geometry = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))), [outline])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} position={[0, 0, z]}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  )
}

/** Convex hull (monotone chain) of 2D points, counter-clockwise. */
export function hull(points: [number, number][]): [number, number][] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  if (p.length < 3) return p
  const crossZ = (o: number[], a: number[], b: number[]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const lower: [number, number][] = []
  for (const q of p) {
    while (lower.length >= 2 && crossZ(lower[lower.length - 2], lower[lower.length - 1], q) <= 0) lower.pop()
    lower.push(q)
  }
  const upper: [number, number][] = []
  for (let i = p.length - 1; i >= 0; i--) {
    const q = p[i]
    while (upper.length >= 2 && crossZ(upper[upper.length - 2], upper[upper.length - 1], q) <= 0) upper.pop()
    upper.push(q)
  }
  upper.pop()
  lower.pop()
  return lower.concat(upper)
}
