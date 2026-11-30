/**
 * Three.js pieces this reel needs beyond the shared kit: a segment buffer rewritten every frame and
 * soft round sprites. Both draw additively (light adds where threads cross) and take positions
 * already projected to screen units; z is only a depth layer.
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
  poly(pts: P[], color: (u: number) => Rgb) {
    const n = Math.max(1, pts.length - 1)
    for (let i = 0; i < pts.length - 1; i++) this.seg(pts[i], pts[i + 1], color(i / n), color((i + 1) / n))
  }
  /** A 2D polyline at depth z. */
  poly2(pts: V2[], z: number, color: (u: number) => Rgb) {
    this.poly(pts.map(([x, y]) => [x, y, z] as P), color)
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
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineSegments geometry={geometry} frustumCulled={false}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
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
  float core = smoothstep(1.0, 0.55, r) * 0.75 + exp(-r * r * 6.0) * 0.6;
  gl_FragColor = vec4(vColor * core, 1.0);
}`

export const Sprites: React.FC<{ buf: PtBuf; cap: number }> = ({ buf, cap }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('pcolor', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('psize', new THREE.BufferAttribute(new Float32Array(cap), 1))
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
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
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return <points geometry={geometry} material={material} frustumCulled={false} />
}

/** A filled polygon in screen units at depth z, drawn in the ground colour to occlude threads behind it. */
export const Fill: React.FC<{ outline: V2[]; z: number; color: string; opacity?: number }> = ({ outline, z, color, opacity = 1 }) => {
  const geometry = useMemo(() => new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)))), [outline])
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} position={[0, 0, z]}>
      <meshBasicMaterial color={color} transparent={opacity < 1} opacity={opacity} toneMapped={false} />
    </mesh>
  )
}
