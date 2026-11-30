/**
 * GL pieces for the SimpleVLA-RL reel. The world is projected on the CPU into screen units and
 * drawn in three additive buffers per frame, so hundreds of paths cost three draw calls:
 *   Lines    1-px segments (hairlines, the policy cloud, wireframe objects)
 *   Strokes  mitred quads for thick luminous paths (the demonstration, the tries)
 *   Sprites  soft round points (heads, endings, glints)
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Rgb } from './geometry'

type P3 = [number, number, number]

export class SegBuf {
  pos: Float32Array
  col: Float32Array
  n = 0
  cap: number
  constructor(cap = 4000) {
    this.cap = cap
    this.pos = new Float32Array(cap * 6)
    this.col = new Float32Array(cap * 6)
  }
  seg(a: P3, b: P3, ca: Rgb, cb: Rgb = ca) {
    if (this.n >= this.cap) return
    if (ca[0] + ca[1] + ca[2] + cb[0] + cb[1] + cb[2] <= 0.002) return
    const o = this.n * 6
    this.pos.set(a, o)
    this.pos.set(b, o + 3)
    this.col.set(ca, o)
    this.col.set(cb, o + 3)
    this.n++
  }
  poly(pts: P3[], color: (u: number) => Rgb) {
    const n = Math.max(1, pts.length - 1)
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], color(i / n), color((i + 1) / n))
  }
}

/** Thick polylines as triangle strips of quads (screen units), coloured per vertex. */
export class StrokeBuf {
  pos: Float32Array
  col: Float32Array
  n = 0 // vertices
  cap: number
  constructor(capQuads = 6000) {
    this.cap = capQuads * 6
    this.pos = new Float32Array(this.cap * 3)
    this.col = new Float32Array(this.cap * 3)
  }
  private v(p: P3, c: Rgb) {
    if (this.n >= this.cap) return
    this.pos.set(p, this.n * 3)
    this.col.set(c, this.n * 3)
    this.n++
  }
  /** width in px; color(u) premultiplied; a soft halo is drawn by the caller as a second, wider pass. */
  poly(pts: P3[], widthPx: number, color: (u: number) => Rgb) {
    if (pts.length < 2) return
    const hw = widthPx / 2 / 120
    const nrm: [number, number][] = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)]
      const b = pts[Math.min(pts.length - 1, i + 1)]
      let dx = b[0] - a[0]
      let dy = b[1] - a[1]
      const l = Math.hypot(dx, dy) || 1
      dx /= l
      dy /= l
      return [-dy, dx]
    })
    const n = pts.length - 1
    for (let i = 0; i < n; i++) {
      const [p, q] = [pts[i], pts[i + 1]]
      const [na, nb] = [nrm[i], nrm[i + 1]]
      const ca = color(i / n)
      const cb = color((i + 1) / n)
      if (ca[0] + ca[1] + ca[2] + cb[0] + cb[1] + cb[2] <= 0.002) continue
      const a0: P3 = [p[0] + na[0] * hw, p[1] + na[1] * hw, 0]
      const a1: P3 = [p[0] - na[0] * hw, p[1] - na[1] * hw, 0]
      const b0: P3 = [q[0] + nb[0] * hw, q[1] + nb[1] * hw, 0]
      const b1: P3 = [q[0] - nb[0] * hw, q[1] - nb[1] * hw, 0]
      this.v(a0, ca)
      this.v(a1, ca)
      this.v(b0, cb)
      this.v(a1, ca)
      this.v(b1, cb)
      this.v(b0, cb)
    }
  }
}

export class PtBuf {
  pos: Float32Array
  col: Float32Array
  size: Float32Array
  n = 0
  cap: number
  constructor(cap = 2000) {
    this.cap = cap
    this.pos = new Float32Array(cap * 3)
    this.col = new Float32Array(cap * 3)
    this.size = new Float32Array(cap)
  }
  add(p: P3, c: Rgb, s: number) {
    if (this.n >= this.cap || c[0] + c[1] + c[2] <= 0.003) return
    this.pos.set(p, this.n * 3)
    this.col.set(c, this.n * 3)
    this.size[this.n] = s
    this.n++
  }
}

const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false } as const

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
      <lineBasicMaterial vertexColors {...additive} />
    </lineSegments>
  )
}

export const Strokes: React.FC<{ buf: StrokeBuf }> = ({ buf }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf.cap * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(buf.cap * 3), 3))
    return g
  }, [buf.cap])
  useLayoutEffect(() => {
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    const c = geometry.getAttribute('color') as THREE.BufferAttribute
    ;(p.array as Float32Array).set(buf.pos.subarray(0, buf.n * 3))
    ;(c.array as Float32Array).set(buf.col.subarray(0, buf.n * 3))
    p.needsUpdate = true
    c.needsUpdate = true
    geometry.setDrawRange(0, buf.n)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <meshBasicMaterial vertexColors side={THREE.DoubleSide} {...additive} />
    </mesh>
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
  useLayoutEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  return <points geometry={geometry} material={material} frustumCulled={false} />
}
