/**
 * Per-frame GL buffers for the π0.5 reel, each one draw call: additive line segments (per-vertex
 * depth, so occluding quads can hide what stands behind them), soft round sprites, and opaque quads
 * in the ground colour. Positions are already projected to screen units; z is only a depth layer.
 * A keep-out fade dims anything near the caption band and the header, so no world element enters them.
 */
import { palette } from '@lineage/palette'
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Rgb, V2 } from './geometry'

type P = [number, number, number]

/**
 * 1 inside the stage band, falling smoothly to 0 before the caption band and under the label slot.
 * Nothing is drawn below px 1288 (y = -2.733 units), so 58 px of ground separate the world from the
 * captions (CAPTION.top is px 1346); the fade starts at px 1200.
 */
const KEEP_BOTTOM = -2.733
const KEEP_FADE = 0.733
export const keepOut = (y: number) => {
  const b = Math.min(1, Math.max(0, (y - KEEP_BOTTOM) / KEEP_FADE))
  const bottom = b * b * (3 - 2 * b)
  const top = Math.min(1, Math.max(0, (4.62 - y) / 0.3)) // y = 4.62 units is px 405, under the label slot
  return bottom * top
}

const SEG_CAP = 70000
const PT_CAP = 4000
const QUAD_CAP = 64

export class SegBuf {
  pos = new Float32Array(SEG_CAP * 6)
  col = new Float32Array(SEG_CAP * 6)
  n = 0
  constructor(public clip = true) {}
  seg(a: P, b: P, ca: Rgb, ia: number, cb: Rgb = ca, ib: number = ia) {
    if (this.n >= SEG_CAP) return
    if (this.clip) {
      const ka = keepOut(a[1])
      const kb = keepOut(b[1])
      if (ka <= 0 && kb <= 0 && (a[1] - 1) * (b[1] - 1) > 0) return // both beyond the same band
      // long segments that touch a keep-out band are cut into pieces, so the fade follows the band
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      if ((ka < 1 || kb < 1) && len > 0.12) {
        const n = Math.min(64, Math.ceil(len / 0.08))
        for (let k = 0; k < n; k++) {
          const u0 = k / n
          const u1 = (k + 1) / n
          const p0: P = [a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0, a[2] + (b[2] - a[2]) * u0]
          const p1: P = [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1, a[2] + (b[2] - a[2]) * u1]
          const c0: Rgb = [ca[0] + (cb[0] - ca[0]) * u0, ca[1] + (cb[1] - ca[1]) * u0, ca[2] + (cb[2] - ca[2]) * u0]
          const c1: Rgb = [ca[0] + (cb[0] - ca[0]) * u1, ca[1] + (cb[1] - ca[1]) * u1, ca[2] + (cb[2] - ca[2]) * u1]
          this.raw(p0, p1, c0, (ia + (ib - ia) * u0) * keepOut(p0[1]), c1, (ia + (ib - ia) * u1) * keepOut(p1[1]))
        }
        return
      }
      ia *= ka
      ib *= kb
    }
    this.raw(a, b, ca, ia, cb, ib)
  }
  private raw(a: P, b: P, ca: Rgb, ia: number, cb: Rgb, ib: number) {
    if (this.n >= SEG_CAP) return
    if (ia <= 0.002 && ib <= 0.002) return
    const o = this.n * 6
    const p = this.pos
    const q = this.col
    p[o] = a[0]; p[o + 1] = a[1]; p[o + 2] = a[2]; p[o + 3] = b[0]; p[o + 4] = b[1]; p[o + 5] = b[2]
    q[o] = ca[0] * ia; q[o + 1] = ca[1] * ia; q[o + 2] = ca[2] * ia; q[o + 3] = cb[0] * ib; q[o + 4] = cb[1] * ib; q[o + 5] = cb[2] * ib
    this.n++
  }
  /** A polyline of 2D points at depth z, with intensity and colour as functions of u in 0..1. */
  poly(pts: V2[], z: number, color: (u: number) => Rgb, inten: (u: number) => number) {
    const n = Math.max(1, pts.length - 1)
    for (let i = 0; i < pts.length - 1; i++) {
      const u0 = i / n
      const u1 = (i + 1) / n
      this.seg([pts[i][0], pts[i][1], z], [pts[i + 1][0], pts[i + 1][1], z], color(u0), inten(u0), color(u1), inten(u1))
    }
  }
}

export class PtBuf {
  pos = new Float32Array(PT_CAP * 3)
  col = new Float32Array(PT_CAP * 3)
  size = new Float32Array(PT_CAP)
  n = 0
  add(p: V2, z: number, c: Rgb, k: number, sizePx: number) {
    k *= keepOut(p[1])
    if (k <= 0.003 || this.n >= PT_CAP) return
    const o = this.n * 3
    this.pos[o] = p[0]; this.pos[o + 1] = p[1]; this.pos[o + 2] = z
    this.col[o] = c[0] * k; this.col[o + 1] = c[1] * k; this.col[o + 2] = c[2] * k
    this.size[this.n] = sizePx
    this.n++
  }
}

/** Convex quads (screen units) at a depth, drawn opaque in the ground colour. */
export class QuadBuf {
  pos = new Float32Array(QUAD_CAP * 18)
  n = 0
  quad(q: V2[], z: number) {
    if (this.n >= QUAD_CAP || q.length < 4) return
    const o = this.n * 18
    const tri = [q[0], q[1], q[2], q[0], q[2], q[3]]
    tri.forEach((v, k) => {
      this.pos[o + k * 3] = v[0]
      this.pos[o + k * 3 + 1] = v[1]
      this.pos[o + k * 3 + 2] = z
    })
    this.n++
  }
}

export const Lines: React.FC<{ buf: SegBuf }> = ({ buf }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SEG_CAP * 6), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(SEG_CAP * 6), 3))
    return g
  }, [])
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
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={2}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest toneMapped={false} />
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
  float core = smoothstep(1.0, 0.5, r) * 0.7 + exp(-r * r * 7.0) * 0.6;
  gl_FragColor = vec4(vColor * core, 1.0);
}`

export const Sprites: React.FC<{ buf: PtBuf }> = ({ buf }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('pcolor', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(PT_CAP), 1))
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending })
    return { geometry: g, material: m }
  }, [])
  useLayoutEffect(() => {
    ;(geometry.getAttribute('position').array as Float32Array).set(buf.pos.subarray(0, buf.n * 3))
    ;(geometry.getAttribute('pcolor').array as Float32Array).set(buf.col.subarray(0, buf.n * 3))
    ;(geometry.getAttribute('psize').array as Float32Array).set(buf.size.subarray(0, buf.n))
    geometry.getAttribute('position').needsUpdate = true
    geometry.getAttribute('pcolor').needsUpdate = true
    geometry.getAttribute('psize').needsUpdate = true
    geometry.setDrawRange(0, buf.n)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />
}

export const Quads: React.FC<{ buf: QuadBuf }> = ({ buf }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(QUAD_CAP * 18), 3))
    return g
  }, [])
  useLayoutEffect(() => {
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    ;(p.array as Float32Array).set(buf.pos.subarray(0, buf.n * 18))
    p.needsUpdate = true
    geometry.setDrawRange(0, buf.n * 6)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={1}>
      <meshBasicMaterial color={palette.ground} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  )
}
