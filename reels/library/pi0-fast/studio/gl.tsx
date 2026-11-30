/**
 * Three.js pieces this reel needs beyond the shared kit: segment and sprite buffers rewritten every
 * frame (one draw call each), and an opaque triangle buffer in the ground colour that occludes
 * the strands behind it, so the waterfall reads front to back. Positions are screen units; z is a
 * depth layer (larger is nearer the camera). Lines that should be hidden by nearer strands use
 * the depth test; everything else draws on top.
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Rgb, V2 } from './geometry'

type P = [number, number, number]

export class SegBuf {
  pos: number[] = []
  col: number[] = []
  seg(a: P, b: P, ca: Rgb, cb: Rgb = ca) {
    this.pos.push(a[0], a[1], a[2], b[0], b[1], b[2])
    this.col.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2])
  }
  poly(pts: P[], color: (u: number, i: number) => Rgb) {
    const n = Math.max(1, pts.length - 1)
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], color(i / n, i), color((i + 1) / n, i + 1))
  }
  poly2(pts: V2[], z: number, color: (u: number, i: number) => Rgb) {
    this.poly(pts.map(([x, y]) => [x, y, z] as P), color)
  }
  /** Every other run of `on` segments is skipped: a dashed polyline. */
  dashed(pts: P[], color: (u: number) => Rgb, on = 3, off = 2) {
    const n = Math.max(1, pts.length - 1)
    for (let i = 0; i < pts.length - 1; i++) if (i % (on + off) < on) this.seg(pts[i], pts[i + 1], color(i / n), color((i + 1) / n))
  }
}

export class TriBuf {
  pos: number[] = []
  col: number[] = []
  quad(a: P, b: P, c: P, d: P, color: Rgb) {
    for (const p of [a, b, c, a, c, d]) {
      this.pos.push(p[0], p[1], p[2])
      this.col.push(color[0], color[1], color[2])
    }
  }
}

export class PtBuf {
  pos: number[] = []
  col: number[] = []
  size: number[] = []
  add(p: P, c: Rgb, s: number) {
    this.pos.push(p[0], p[1], p[2])
    this.col.push(c[0], c[1], c[2])
    this.size.push(s)
  }
}

function useDynamic(cap: number, stride: number, attrs: string[]) {
  return useMemo(() => {
    const g = new THREE.BufferGeometry()
    for (const a of attrs) g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(cap * stride * (a === 'psize' ? 1 : 3)), a === 'psize' ? 1 : 3))
    return g
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cap])
}

function fill(geometry: THREE.BufferGeometry, name: string, data: number[], n: number) {
  const attr = geometry.getAttribute(name) as THREE.BufferAttribute
  ;(attr.array as Float32Array).set(data.length > n ? data.slice(0, n) : data)
  attr.needsUpdate = true
}

/** Additive 1-px segments. `depth` hides them behind nearer fills. */
export const Lines: React.FC<{ buf: SegBuf; cap: number; depth?: boolean }> = ({ buf, cap, depth = false }) => {
  const geometry = useDynamic(cap, 2, ['position', 'color'])
  useLayoutEffect(() => {
    const n = Math.min(buf.pos.length, cap * 6)
    fill(geometry, 'position', buf.pos, n)
    fill(geometry, 'color', buf.col, n)
    geometry.setDrawRange(0, n / 3)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={depth ? 2 : 4}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={depth} toneMapped={false} />
    </lineSegments>
  )
}

/**
 * Opaque triangles in one colour that write depth (the waterfall's occluding skirts). The colour is
 * a material colour, not a vertex colour, so it goes through the same sRGB conversion as the
 * background and the skirts vanish into the ground.
 */
export const Fills: React.FC<{ buf: TriBuf; cap: number; color: string }> = ({ buf, cap, color }) => {
  const geometry = useDynamic(cap, 3, ['position'])
  useLayoutEffect(() => {
    const n = Math.min(buf.pos.length, cap * 9)
    fill(geometry, 'position', buf.pos, n)
    geometry.setDrawRange(0, n / 3)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={1}>
      <meshBasicMaterial color={color} side={THREE.DoubleSide} depthWrite depthTest toneMapped={false} />
    </mesh>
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
  float core = smoothstep(1.0, 0.55, r) * 0.75 + exp(-r * r * 6.0) * 0.6;
  gl_FragColor = vec4(vColor * core, 1.0);
}`

/** Soft round sprites (beads), additive, on top. */
export const Sprites: React.FC<{ buf: PtBuf; cap: number; depth?: boolean }> = ({ buf, cap, depth = false }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('pcolor', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(cap), 1))
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: depth, blending: THREE.AdditiveBlending })
    return { geometry: g, material: m }
  }, [cap, depth])
  useLayoutEffect(() => {
    const n = Math.min(buf.size.length, cap)
    fill(geometry, 'position', buf.pos, n * 3)
    fill(geometry, 'pcolor', buf.col, n * 3)
    fill(geometry, 'psize', buf.size, n)
    geometry.setDrawRange(0, n)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={5} />
}
