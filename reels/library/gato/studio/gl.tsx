/**
 * Per-frame GL buffers for the Gato reel. Everything the world draws in one frame goes into two
 * buffers: one segment buffer (lines: ring chords, line art, ruler, ticks) and one point buffer
 * (soft round beads). Each is a single draw call, additive, so light adds where lines cross.
 * Positions are world units of the FlatStage (120 px per unit, origin at the frame centre, y up).
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'

export type Rgb = [number, number, number]
export type P3 = [number, number, number]

export class SegBuf {
  pos: Float32Array
  col: Float32Array
  n = 0
  constructor(public cap = 40000) {
    this.pos = new Float32Array(cap * 6)
    this.col = new Float32Array(cap * 6)
  }
  seg(ax: number, ay: number, bx: number, by: number, ca: Rgb, cb: Rgb = ca) {
    if (this.n >= this.cap) return
    if (ca[0] + ca[1] + ca[2] + cb[0] + cb[1] + cb[2] <= 0.002) return
    const o = this.n * 6
    const p = this.pos
    p[o] = ax; p[o + 1] = ay; p[o + 2] = 0
    p[o + 3] = bx; p[o + 4] = by; p[o + 5] = 0
    const c = this.col
    c[o] = ca[0]; c[o + 1] = ca[1]; c[o + 2] = ca[2]
    c[o + 3] = cb[0]; c[o + 4] = cb[1]; c[o + 5] = cb[2]
    this.n++
  }
  /** Polyline through [x, y] points, colour as a function of u in 0..1. */
  poly(pts: [number, number][], color: (u: number) => Rgb, closed = false) {
    const n = pts.length
    const m = closed ? n : n - 1
    for (let i = 0; i < m; i++) {
      const a = pts[i]
      const b = pts[(i + 1) % n]
      this.seg(a[0], a[1], b[0], b[1], color(i / Math.max(1, m)), color((i + 1) / Math.max(1, m)))
    }
  }
}

export class PtBuf {
  pos: Float32Array
  col: Float32Array
  size: Float32Array
  n = 0
  constructor(public cap = 3000) {
    this.pos = new Float32Array(cap * 3)
    this.col = new Float32Array(cap * 3)
    this.size = new Float32Array(cap)
  }
  add(x: number, y: number, c: Rgb, s: number) {
    if (this.n >= this.cap || c[0] + c[1] + c[2] <= 0.003 || s <= 0.2) return
    const o = this.n * 3
    this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = 0
    this.col[o] = c[0]; this.col[o + 1] = c[1]; this.col[o + 2] = c[2]
    this.size[this.n] = s
    this.n++
  }
}

export const Lines: React.FC<{ buf: SegBuf }> = ({ buf }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.cap * 6), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(buf.cap * 6), 3))
    return g
  }, [buf.cap])
  useLayoutEffect(() => {
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    const c = geometry.getAttribute('color') as THREE.BufferAttribute
    ;(p.array as Float32Array).set(buf.pos.subarray(0, buf.n * 6))
    ;(c.array as Float32Array).set(buf.col.subarray(0, buf.n * 6))
    p.needsUpdate = true
    c.needsUpdate = true
    geometry.setDrawRange(0, buf.n * 2)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
    </lineSegments>
  )
}

const PVS = /* glsl */ `
attribute float psize;
attribute vec3 pcolor;
varying vec3 vColor;
void main() {
  vColor = pcolor;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = psize;
}`
const PFS = /* glsl */ `
varying vec3 vColor;
void main() {
  vec2 d = gl_PointCoord - vec2(0.5);
  float r = length(d) * 2.0;
  if (r > 1.0) discard;
  float core = smoothstep(1.0, 0.55, r) * 0.75 + exp(-r * r * 6.0) * 0.6;
  gl_FragColor = vec4(vColor * core, 1.0);
}`

export const Sprites: React.FC<{ buf: PtBuf }> = ({ buf }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.cap * 3), 3))
    g.setAttribute('pcolor', new THREE.BufferAttribute(new Float32Array(buf.cap * 3), 3))
    g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(buf.cap), 1))
    const m = new THREE.ShaderMaterial({ vertexShader: PVS, fragmentShader: PFS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
    return { geometry: g, material: m }
  }, [buf.cap])
  useLayoutEffect(() => {
    ;(geometry.getAttribute('position').array as Float32Array).set(buf.pos.subarray(0, buf.n * 3))
    ;(geometry.getAttribute('pcolor').array as Float32Array).set(buf.col.subarray(0, buf.n * 3))
    ;(geometry.getAttribute('psize').array as Float32Array).set(buf.size.subarray(0, buf.n))
    geometry.getAttribute('position').needsUpdate = true
    geometry.getAttribute('pcolor').needsUpdate = true
    geometry.getAttribute('psize').needsUpdate = true
    geometry.setDrawRange(0, buf.n)
  })
  useLayoutEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])
  return <points geometry={geometry} material={material} frustumCulled={false} />
}
