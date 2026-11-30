/**
 * Small Three.js pieces for the BeT reel: dynamic glowing points, hairlines and thick lines whose
 * buffers are rewritten in place every frame (no per-frame allocation), a camera rig, and a
 * projection helper so screen-space tags can sit exactly on 3D objects.
 */
import { useThree } from '@react-three/fiber'
import { H, W } from '@lineage/layout'
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js'
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js'
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js'

export type P3 = [number, number, number]
export type Rgb = [number, number, number]

// ----- camera ------------------------------------------------------------------------------------
export type Pose = { target: P3; elev: number; azim: number; dist: number; fov: number }

/** Lens shift in pixels: the stage band sits above the frame centre, between header and captions. */
export const LENS_SHIFT = 116

export function posePosition(p: Pose): P3 {
  const e = (p.elev * Math.PI) / 180
  const a = (p.azim * Math.PI) / 180
  return [p.target[0] + p.dist * Math.sin(a) * Math.cos(e), p.target[1] + p.dist * Math.sin(e), p.target[2] + p.dist * Math.cos(a) * Math.cos(e)]
}

export function applyPose(c: THREE.PerspectiveCamera, p: Pose): void {
  c.fov = p.fov
  c.aspect = W / H
  c.near = 0.1
  c.far = 200
  c.setViewOffset(W, H, 0, LENS_SHIFT, W, H)
  c.position.set(...posePosition(p))
  c.up.set(0, 1, 0)
  c.lookAt(...p.target)
  c.updateProjectionMatrix()
  c.updateMatrixWorld(true)
}

export const CameraRig: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { camera } = useThree()
  useLayoutEffect(() => applyPose(camera as THREE.PerspectiveCamera, pose))
  return null
}

const probe = new THREE.PerspectiveCamera()
const v = new THREE.Vector3()
/** World point to frame pixels for a pose (same maths as the rendered camera). */
export function project(pose: Pose, p: P3): [number, number] {
  applyPose(probe, pose)
  v.set(...p).project(probe)
  return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H]
}

// ----- glowing points ----------------------------------------------------------------------------
const pointVert = /* glsl */ `
attribute float size;
attribute vec3 tint;
uniform float scale;
varying vec3 vTint;
void main() {
  vTint = tint;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = max(1.0, size * scale / -mv.z);
  gl_Position = projectionMatrix * mv;
}`
const pointFrag = /* glsl */ `
varying vec3 vTint;
void main() {
  vec2 d = gl_PointCoord - 0.5;
  float r2 = dot(d, d) * 4.0;
  if (r2 > 1.0) discard;
  float core = exp(-r2 * 11.0);
  float halo = exp(-r2 * 3.2) * 0.22;
  gl_FragColor = vec4(vTint * (core + halo), 1.0);
}`

/** `fill` writes positions, premultiplied colours and world-unit sizes, and returns the count. */
export type PointFill = (pos: Float32Array, tint: Float32Array, size: Float32Array) => number

export const GlowPoints: React.FC<{ cap: number; fill: PointFill }> = ({ cap, fill }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('tint', new THREE.BufferAttribute(new Float32Array(cap * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(cap), 1))
    const m = new THREE.ShaderMaterial({
      uniforms: { scale: { value: 1 } },
      vertexShader: pointVert,
      fragmentShader: pointFrag,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    })
    return { geometry: g, material: m }
  }, [cap])
  const { camera } = useThree()
  useLayoutEffect(() => {
    const pos = geometry.getAttribute('position') as THREE.BufferAttribute
    const tint = geometry.getAttribute('tint') as THREE.BufferAttribute
    const size = geometry.getAttribute('size') as THREE.BufferAttribute
    const n = Math.min(cap, fill(pos.array as Float32Array, tint.array as Float32Array, size.array as Float32Array))
    geometry.setDrawRange(0, n)
    pos.needsUpdate = tint.needsUpdate = size.needsUpdate = true
    const fov = ((camera as THREE.PerspectiveCamera).fov * Math.PI) / 180
    material.uniforms.scale.value = H / (2 * Math.tan(fov / 2))
  })
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />
}

// ----- hairlines (1 px, additive) ------------------------------------------------------------------
/** `fill` writes segment endpoints and premultiplied colours (6 floats each) and returns the count. */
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

// ----- thick lines (screen-space width, additive) ------------------------------------------------
export const ThickLines: React.FC<{ cap: number; width: number; fill: LineFill; order?: number }> = ({ cap, width, fill, order = 2 }) => {
  const obj = useMemo(() => {
    const g = new LineSegmentsGeometry()
    g.setPositions(new Float32Array(cap * 6))
    g.setColors(new Float32Array(cap * 6))
    const m = new LineMaterial({ color: 0xffffff, linewidth: width, vertexColors: true, transparent: true, depthWrite: false, depthTest: false, worldUnits: false, toneMapped: false })
    m.blending = THREE.AdditiveBlending
    m.resolution.set(W, H)
    const l = new LineSegments2(g, m)
    l.frustumCulled = false
    l.renderOrder = order
    return l
  }, [cap, width, order])
  useLayoutEffect(() => {
    const g = obj.geometry as LineSegmentsGeometry
    const start = g.getAttribute('instanceStart') as THREE.InterleavedBufferAttribute
    const cstart = g.getAttribute('instanceColorStart') as THREE.InterleavedBufferAttribute
    const n = Math.min(cap, fill(start.data.array as Float32Array, cstart.data.array as Float32Array))
    start.data.needsUpdate = true
    cstart.data.needsUpdate = true
    g.instanceCount = n
  })
  return <primitive object={obj} />
}

// ----- ground glow ---------------------------------------------------------------------------------
const glowVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const glowFrag = /* glsl */ `
uniform vec3 tint;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float a = exp(-r * r * 3.2) * (1.0 - smoothstep(0.85, 1.0, r));
  gl_FragColor = vec4(tint * a, 1.0);
}`

/** A soft pool of light lying on the ground plane (y = 0), additive. */
export const GroundGlow: React.FC<{ at: [number, number]; radius: number; tint: Rgb }> = ({ at, radius, tint }) => {
  const material = useMemo(
    () => new THREE.ShaderMaterial({ uniforms: { tint: { value: new THREE.Vector3() } }, vertexShader: glowVert, fragmentShader: glowFrag, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }),
    [],
  )
  material.uniforms.tint.value.set(...tint)
  return (
    <mesh position={[at[0], -0.01, at[1]]} rotation={[-Math.PI / 2, 0, 0]} material={material} renderOrder={0}>
      <planeGeometry args={[radius * 2, radius * 2]} />
    </mesh>
  )
}

// ----- writers -------------------------------------------------------------------------------------
/** Helper that appends segments into fill buffers. */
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
  poly(points: P3[], c: (u: number) => Rgb, closed = false): void {
    const m = points.length
    for (let i = 0; i < m - 1 + (closed ? 1 : 0); i++) {
      const j = (i + 1) % m
      this.seg(points[i], points[j], c(i / Math.max(1, m - 1)), c(j / Math.max(1, m - 1)))
    }
  }
}

export class PointWriter {
  n = 0
  constructor(
    private pos: Float32Array,
    private tint: Float32Array,
    private size: Float32Array,
    private cap: number,
  ) {}
  add(p: P3, c: Rgb, s: number): void {
    if (this.n >= this.cap || c[0] + c[1] + c[2] < 1e-4 || s <= 0) return
    const o = this.n * 3
    this.pos[o] = p[0]; this.pos[o + 1] = p[1]; this.pos[o + 2] = p[2]
    this.tint[o] = c[0]; this.tint[o + 1] = c[1]; this.tint[o + 2] = c[2]
    this.size[this.n] = s
    this.n++
  }
}
