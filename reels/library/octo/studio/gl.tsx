/**
 * Small Three.js pieces for the Octo reel: hairlines and shaped point sprites whose buffers are
 * rewritten in place every frame (no per-frame allocation). Colours are premultiplied by intensity
 * and blended additively, so dim lines vanish and dense ones glow where they overlap.
 */
import { useThree } from '@react-three/fiber'
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'

export type P3 = [number, number, number]
export type Rgb = [number, number, number]

// ----- hairlines -----------------------------------------------------------------------------------
export type LineFill = (pos: Float32Array, col: Float32Array) => number

export const Hairlines: React.FC<{ cap: number; fill: LineFill; order?: number }> = ({ cap, fill, order = 1 }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 6), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cap * 6), 3))
    return g
  }, [cap])
  useLayoutEffect(() => {
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute
    const col = geometry.getAttribute('color') as THREE.BufferAttribute
    const n = Math.min(cap, fill(pos.array as Float32Array, col.array as Float32Array))
    geometry.setDrawRange(0, n * 2)
    pos.needsUpdate = col.needsUpdate = true
  })
  return (
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={order}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
    </lineSegments>
  )
}

export class SegWriter {
  n = 0
  constructor(
    private pos: Float32Array,
    private col: Float32Array,
    private cap: number,
  ) {}
  seg(a: P3, b: P3, ca: Rgb, cb: Rgb = ca): void {
    if (this.n >= this.cap) return
    if (ca[0] + ca[1] + ca[2] + cb[0] + cb[1] + cb[2] < 1e-4) return
    const o = this.n * 6
    this.pos[o] = a[0]; this.pos[o + 1] = a[1]; this.pos[o + 2] = a[2]
    this.pos[o + 3] = b[0]; this.pos[o + 4] = b[1]; this.pos[o + 5] = b[2]
    this.col[o] = ca[0]; this.col[o + 1] = ca[1]; this.col[o + 2] = ca[2]
    this.col[o + 3] = cb[0]; this.col[o + 4] = cb[1]; this.col[o + 5] = cb[2]
    this.n++
  }
  poly(points: P3[], c: (u: number) => Rgb): void {
    const m = points.length
    for (let i = 0; i < m - 1; i++) this.seg(points[i], points[i + 1], c(i / (m - 1)), c((i + 1) / (m - 1)))
  }
}

// ----- shaped sprites ---------------------------------------------------------------------------------
/** Shapes: 0 disc, 1 ring, 2 square, 3 diamond, 4 dashed ring (an empty socket). */
export const SHAPE = { disc: 0, ring: 1, square: 2, diamond: 3, socket: 4 } as const

const vert = /* glsl */ `
attribute float size;
attribute float shape;
attribute vec3 tint;
uniform float persp;
uniform float scale;
varying vec3 vTint;
varying float vShape;
void main() {
  vTint = tint;
  vShape = shape;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = persp > 0.5 ? max(1.0, size * scale / -mv.z) : size;
  gl_Position = projectionMatrix * mv;
}`
const frag = /* glsl */ `
varying vec3 vTint;
varying float vShape;
void main() {
  vec2 d = (gl_PointCoord - 0.5) * 2.0;
  float r = length(d);
  float a = 0.0;
  if (vShape < 0.5) {            // disc with a soft halo
    a = smoothstep(0.62, 0.48, r) + 0.35 * exp(-r * r * 4.0);
  } else if (vShape < 1.5) {     // ring
    a = smoothstep(0.16, 0.0, abs(r - 0.52)) + 0.18 * exp(-r * r * 3.0);
  } else if (vShape < 2.5) {     // square
    float m = max(abs(d.x), abs(d.y));
    a = smoothstep(0.56, 0.44, m) + 0.3 * exp(-r * r * 4.0);
  } else if (vShape < 3.5) {     // diamond
    float m = abs(d.x) + abs(d.y);
    a = smoothstep(0.72, 0.58, m) + 0.3 * exp(-r * r * 4.0);
  } else {                       // dashed ring
    float ang = atan(d.y, d.x);
    float dash = step(0.0, sin(ang * 6.0));
    a = smoothstep(0.12, 0.0, abs(r - 0.55)) * dash;
  }
  if (a < 0.003) discard;
  gl_FragColor = vec4(vTint * a, 1.0);
}`

export type SpriteFill = (pos: Float32Array, tint: Float32Array, size: Float32Array, shape: Float32Array) => number

export const Sprites: React.FC<{ cap: number; fill: SpriteFill; perspective?: boolean; order?: number }> = ({ cap, fill, perspective = false, order = 4 }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(cap), 1))
    g.setAttribute('shape', new THREE.BufferAttribute(new Float32Array(cap), 1))
    const m = new THREE.ShaderMaterial({
      uniforms: { persp: { value: perspective ? 1 : 0 }, scale: { value: 1 } },
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    })
    return { geometry: g, material: m }
  }, [cap, perspective])
  const { camera, size: viewport } = useThree()
  useLayoutEffect(() => {
    const a = (n: string) => geometry.getAttribute(n) as THREE.BufferAttribute
    const n = Math.min(cap, fill(a('position').array as Float32Array, a('tint').array as Float32Array, a('size').array as Float32Array, a('shape').array as Float32Array))
    geometry.setDrawRange(0, n)
    for (const k of ['position', 'tint', 'size', 'shape']) a(k).needsUpdate = true
    if (perspective) {
      const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180
      material.uniforms.scale.value = viewport.height / (2 * Math.tan(fov / 2))
    }
  })
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={order} />
}

export class SpriteWriter {
  n = 0
  constructor(
    private pos: Float32Array,
    private tint: Float32Array,
    private size: Float32Array,
    private shape: Float32Array,
    private cap: number,
  ) {}
  add(p: P3, c: Rgb, s: number, shape: number): void {
    if (this.n >= this.cap || c[0] + c[1] + c[2] < 1e-4 || s <= 0) return
    const o = this.n * 3
    this.pos[o] = p[0]; this.pos[o + 1] = p[1]; this.pos[o + 2] = p[2]
    this.tint[o] = c[0]; this.tint[o + 1] = c[1]; this.tint[o + 2] = c[2]
    this.size[this.n] = s
    this.shape[this.n] = shape
    this.n++
  }
}

export const scale3 = ([r, g, b]: Rgb, k: number): Rgb => [r * k, g * k, b * k]
