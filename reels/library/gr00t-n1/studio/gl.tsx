/**
 * Per-frame GL buffers for the GR00T N1 reel, all in screen pixels (projected on the CPU, so the
 * keep-out bands and stroke widths are exact): ribbon strokes with a pixel width (max blending, so
 * overlapping strokes do not bead), hairlines (additive, so string art adds up where it crosses),
 * soft round sprites, and opaque fills that hide the lane beneath the sliding robot-arm strip. Each buffer is one
 * draw call. Inside a FlatStage, 1 px = 1/120 world unit.
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Rgb } from './geometry'

export type Px = [number, number]
const toW = (p: Px, z: number): [number, number, number] => [(p[0] - 540) / 120, (960 - p[1]) / 120, z]

/** Nothing drawn reaches the caption band (CAPTION.top 1346) or the header; soft edges before both. */
export const KEEP = { top0: 352, top1: 420, bottom1: 1236, bottom0: 1296 }
export function keep(y: number): number {
  if (y >= KEEP.bottom0 || y <= KEEP.top0) return 0
  if (y > KEEP.bottom1) return (KEEP.bottom0 - y) / (KEEP.bottom0 - KEEP.bottom1)
  if (y < KEEP.top1) return (y - KEEP.top0) / (KEEP.top1 - KEEP.top0)
  return 1
}
const onScreen = (a: Px, b: Px) => !((a[0] < -60 && b[0] < -60) || (a[0] > 1140 && b[0] > 1140))

export class Strokes {
  pos: Float32Array
  col: Float32Array
  n = 0
  constructor(public cap = 60000) {
    this.pos = new Float32Array(cap * 18)
    this.col = new Float32Array(cap * 18)
  }
  /** A ribbon from a to b, w pixels wide, colour premultiplied by intensity (fades with KEEP). */
  seg(a: Px, b: Px, w: number, c0: Rgb, i0: number, c1: Rgb = c0, i1 = i0) {
    if (this.n >= this.cap || !onScreen(a, b)) return
    i0 *= keep(a[1])
    i1 *= keep(b[1])
    if (i0 <= 0.004 && i1 <= 0.004) return
    let dx = b[0] - a[0]
    let dy = b[1] - a[1]
    const L = Math.hypot(dx, dy)
    if (L < 1e-4) {
      dx = 1
      dy = 0
    } else {
      dx /= L
      dy /= L
    }
    const h = Math.max(0.5, w) / 2
    // extend each end by half a width so joints between consecutive segments close up
    const ax = a[0] - dx * h * 0.5
    const ay = a[1] - dy * h * 0.5
    const bx = b[0] + dx * h * 0.5
    const by = b[1] + dy * h * 0.5
    const nx = -dy * h
    const ny = dx * h
    const q: Px[] = [[ax + nx, ay + ny], [ax - nx, ay - ny], [bx + nx, by + ny], [bx - nx, by - ny]]
    const cs = [c0.map((v) => v * i0), c0.map((v) => v * i0), c1.map((v) => v * i1), c1.map((v) => v * i1)]
    const order = [0, 1, 2, 2, 1, 3]
    let o = this.n * 18
    for (const k of order) {
      const p = toW(q[k], 0)
      this.pos[o] = p[0]
      this.pos[o + 1] = p[1]
      this.pos[o + 2] = 0
      this.col[o] = cs[k][0]
      this.col[o + 1] = cs[k][1]
      this.col[o + 2] = cs[k][2]
      o += 3
    }
    this.n++
  }
  /** A polyline with per-vertex width, colour and intensity functions of u in 0..1. */
  poly(pts: Px[], w: (u: number) => number, color: (u: number) => Rgb, inten: (u: number) => number) {
    const n = pts.length - 1
    for (let i = 0; i < n; i++) {
      const u0 = i / n
      const u1 = (i + 1) / n
      this.seg(pts[i], pts[i + 1], (w(u0) + w(u1)) / 2, color(u0), inten(u0), color(u1), inten(u1))
    }
  }
}

export class Hair {
  pos: Float32Array
  col: Float32Array
  n = 0
  constructor(public cap = 60000) {
    this.pos = new Float32Array(cap * 6)
    this.col = new Float32Array(cap * 6)
  }
  seg(a: Px, b: Px, c0: Rgb, i0: number, c1: Rgb = c0, i1 = i0) {
    if (this.n >= this.cap || !onScreen(a, b)) return
    i0 *= keep(a[1])
    i1 *= keep(b[1])
    if (i0 <= 0.003 && i1 <= 0.003) return
    const o = this.n * 6
    const pa = toW(a, 0)
    const pb = toW(b, 0)
    this.pos.set(pa, o)
    this.pos.set(pb, o + 3)
    this.col[o] = c0[0] * i0
    this.col[o + 1] = c0[1] * i0
    this.col[o + 2] = c0[2] * i0
    this.col[o + 3] = c1[0] * i1
    this.col[o + 4] = c1[1] * i1
    this.col[o + 5] = c1[2] * i1
    this.n++
  }
}

export class Dots {
  pos: Float32Array
  col: Float32Array
  size: Float32Array
  n = 0
  constructor(public cap = 20000) {
    this.pos = new Float32Array(cap * 3)
    this.col = new Float32Array(cap * 3)
    this.size = new Float32Array(cap)
  }
  /** A soft round dot of diameter d pixels. */
  add(p: Px, d: number, c: Rgb, i: number) {
    if (this.n >= this.cap) return
    i *= keep(p[1])
    if (i <= 0.004 || p[0] < -80 || p[0] > 1160) return
    const w = toW(p, 0)
    this.pos.set(w, this.n * 3)
    this.col[this.n * 3] = c[0] * i
    this.col[this.n * 3 + 1] = c[1] * i
    this.col[this.n * 3 + 2] = c[2] * i
    this.size[this.n] = d
    this.n++
  }
}

export class Fills {
  pos: Float32Array
  n = 0 // triangles
  constructor(public cap = 4000) {
    this.pos = new Float32Array(cap * 9)
  }
  /** A convex quad (four corners in order) filled with the ground colour. */
  quad(q: Px[]) {
    for (const [a, b, c] of [[0, 1, 2], [0, 2, 3]] as const) {
      if (this.n >= this.cap) return
      this.pos.set([...toW(q[a], 0), ...toW(q[b], 0), ...toW(q[c], 0)], this.n * 9)
      this.n++
    }
  }
}

function useDynamic(attrs: Record<string, [Float32Array, number]>, count: number, deps: unknown[]) {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    for (const [name, [arr, size]] of Object.entries(attrs)) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(arr.length), size))
    return g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  useLayoutEffect(() => {
    for (const [name, [arr, size]] of Object.entries(attrs)) {
      const a = geometry.getAttribute(name) as THREE.BufferAttribute
      ;(a.array as Float32Array).set(arr.subarray(0, count * size))
      a.needsUpdate = true
    }
    geometry.setDrawRange(0, count)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return geometry
}

const MAX_BLEND = {
  blending: THREE.CustomBlending,
  blendEquation: THREE.MaxEquation,
  blendSrc: THREE.OneFactor,
  blendDst: THREE.OneFactor,
}

export const StrokeMesh: React.FC<{ buf: Strokes; order: number; additive?: boolean }> = ({ buf, order, additive }) => {
  const geometry = useDynamic({ position: [buf.pos, 3], color: [buf.col, 3] }, buf.n * 6, [buf.cap])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={order}>
      {additive ? (
        <meshBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      ) : (
        <meshBasicMaterial vertexColors transparent {...MAX_BLEND} depthTest={false} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      )}
    </mesh>
  )
}

export const HairMesh: React.FC<{ buf: Hair; order: number }> = ({ buf, order }) => {
  const geometry = useDynamic({ position: [buf.pos, 3], color: [buf.col, 3] }, buf.n * 2, [buf.cap])
  return (
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={order}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthTest={false} depthWrite={false} toneMapped={false} />
    </lineSegments>
  )
}

const DOT_VS = `
attribute float size;
attribute vec3 color;
varying vec3 vColor;
void main() {
  vColor = color;
  gl_PointSize = size;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`
const DOT_FS = `
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = smoothstep(1.0, 0.55, d2) * 0.55 + exp(-d2 * 9.0) * 0.75;
  gl_FragColor = vec4(vColor * a, 1.0);
}`

export const DotMesh: React.FC<{ buf: Dots; order: number }> = ({ buf, order }) => {
  const geometry = useDynamic({ position: [buf.pos, 3], color: [buf.col, 3], size: [buf.size, 1] }, buf.n, [buf.cap])
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: DOT_VS, fragmentShader: DOT_FS, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }), [])
  useLayoutEffect(() => () => material.dispose(), [material])
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={order} />
}

export const FillMesh: React.FC<{ buf: Fills; order: number; color: string; opacity?: number }> = ({ buf, order, color, opacity = 1 }) => {
  const geometry = useDynamic({ position: [buf.pos, 3] }, buf.n * 3, [buf.cap])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={order}>
      <meshBasicMaterial color={color} transparent opacity={opacity} depthTest={false} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  )
}
