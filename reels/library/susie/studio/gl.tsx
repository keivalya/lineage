/**
 * Per-frame GL buffers for the SuSIE reel (adapted from the PerAct reel's helpers, kept with this
 * reel so reels stay independent): additive line segments, soft points and a camera rig. Every
 * buffer is rebuilt from the current time each frame, so frames are deterministic, and each kind of
 * geometry is one draw call however many lines or dots it holds.
 */
import { useThree } from '@react-three/fiber'
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'

export type V3 = [number, number, number]
export type Rgb = [number, number, number]
export type Pose = { pos: V3; target: V3; fov: number }

export const mixc = (a: Rgb, b: Rgb, u: number): Rgb => {
  const k = Math.min(1, Math.max(0, u))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}
export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

const SEG_CAP = 60000
const PT_CAP = 16000

/** Screen-space keep-out: 1 inside the stage, falling to 0 toward the caption band and the header. */
export type Fade = (p: V3) => number
const ONE: Fade = () => 1

export class Segs {
  pos = new Float32Array(SEG_CAP * 6)
  col = new Float32Array(SEG_CAP * 6)
  n = 0
  constructor(public fade: Fade = ONE) {}
  add(a: V3, b: V3, c: Rgb, i0: number, i1 = i0, c1: Rgb = c) {
    if ((i0 <= 0.002 && i1 <= 0.002) || this.n >= SEG_CAP) return
    i0 *= this.fade(a)
    i1 *= this.fade(b)
    if (i0 <= 0.002 && i1 <= 0.002) return
    const o = this.n * 6
    const p = this.pos
    const q = this.col
    p[o] = a[0]; p[o + 1] = a[1]; p[o + 2] = a[2]; p[o + 3] = b[0]; p[o + 4] = b[1]; p[o + 5] = b[2]
    q[o] = c[0] * i0; q[o + 1] = c[1] * i0; q[o + 2] = c[2] * i0; q[o + 3] = c1[0] * i1; q[o + 4] = c1[1] * i1; q[o + 5] = c1[2] * i1
    this.n++
  }
  /** A dashed straight line from a to b; `phase` slides the dashes along it. */
  dashed(a: V3, b: V3, c: Rgb, inten: number, dash = 0.14, gap = 0.1, phase = 0, reveal = 1) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    if (L < 1e-4) return
    const step = dash + gap
    const off = ((phase % 1) + 1) % 1
    for (let s = -step + off * step; s < L * reveal; s += step) {
      const s0 = Math.max(0, s)
      const s1 = Math.min(L * reveal, s + dash)
      if (s1 <= s0) continue
      this.add(lerp3(a, b, s0 / L), lerp3(a, b, s1 / L), c, inten)
    }
  }
}

export class Pts {
  pos = new Float32Array(PT_CAP * 3)
  col = new Float32Array(PT_CAP * 3)
  size = new Float32Array(PT_CAP)
  n = 0
  constructor(public fade: Fade = ONE) {}
  add(p: V3, size: number, c: Rgb, i: number) {
    if (i <= 0.003 || this.n >= PT_CAP) return
    i *= this.fade(p)
    if (i <= 0.003) return
    const o = this.n * 3
    this.pos[o] = p[0]; this.pos[o + 1] = p[1]; this.pos[o + 2] = p[2]
    this.col[o] = c[0] * i; this.col[o + 1] = c[1] * i; this.col[o + 2] = c[2] * i
    this.size[this.n] = size
    this.n++
  }
}

export const DynSegments: React.FC<{ buf: Segs; order?: number }> = ({ buf, order = 2 }) => {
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
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={order}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={false} toneMapped={false} />
    </lineSegments>
  )
}

const POINT_VS = `
attribute float size;
attribute vec3 color;
uniform float uScale;
varying vec3 vColor;
void main() {
  vColor = color;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = clamp(size * uScale / -mv.z, 1.0, 160.0);
  gl_Position = projectionMatrix * mv;
}`
const POINT_FS = `
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = exp(-d2 * 6.0) + 0.55 * exp(-d2 * 40.0);
  gl_FragColor = vec4(vColor * a, 1.0);
}`

export const DynPoints: React.FC<{ buf: Pts; fov: number; order?: number }> = ({ buf, fov, order = 3 }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(PT_CAP), 1))
    const m = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 1 } }, vertexShader: POINT_VS, fragmentShader: POINT_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
    return { geometry: g, material: m }
  }, [])
  useLayoutEffect(() => {
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    const c = geometry.getAttribute('color') as THREE.BufferAttribute
    const s = geometry.getAttribute('size') as THREE.BufferAttribute
    ;(p.array as Float32Array).set(buf.pos.subarray(0, buf.n * 3))
    ;(c.array as Float32Array).set(buf.col.subarray(0, buf.n * 3))
    ;(s.array as Float32Array).set(buf.size.subarray(0, buf.n))
    p.needsUpdate = true
    c.needsUpdate = true
    s.needsUpdate = true
    geometry.setDrawRange(0, buf.n)
    material.uniforms.uScale.value = 1920 / (2 * Math.tan((fov * Math.PI) / 360))
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={order} />
}

/** A flat polygon in the ground colour that hides the lines behind it (a pane's dark glass). */
export const Occluder: React.FC<{ quads: V3[][]; color: string; opacity: number }> = ({ quads, color, opacity }) => {
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 6 * 3), 3))
    return g
  }, [])
  useLayoutEffect(() => {
    const p = geometry.getAttribute('position') as THREE.BufferAttribute
    const a = p.array as Float32Array
    let o = 0
    for (const q of quads.slice(0, 8)) {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        a[o++] = q[i][0]
        a[o++] = q[i][1]
        a[o++] = q[i][2]
      }
    }
    p.needsUpdate = true
    geometry.setDrawRange(0, Math.min(8, quads.length) * 6)
  })
  useLayoutEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} frustumCulled={false} renderOrder={3}>
      <meshBasicMaterial color={color} transparent opacity={opacity} depthWrite={false} depthTest={false} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
  )
}

export const CameraRig: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { camera } = useThree()
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.position.set(...pose.pos)
    cam.fov = pose.fov
    cam.aspect = 1080 / 1920
    cam.near = 0.1
    cam.far = 400
    cam.updateProjectionMatrix()
    cam.lookAt(...pose.target)
    cam.updateMatrixWorld()
  })
  return null
}

const scratch = new THREE.PerspectiveCamera()
/** World point to frame pixels for a pose (1080 x 1920). */
export function projector(p: Pose, w = 1080, h = 1920) {
  scratch.fov = p.fov
  scratch.aspect = w / h
  scratch.near = 0.1
  scratch.far = 400
  scratch.position.set(...p.pos)
  scratch.lookAt(...p.target)
  scratch.updateMatrixWorld()
  scratch.updateProjectionMatrix()
  const m = scratch.projectionMatrix.clone().multiply(scratch.matrixWorldInverse)
  const v = new THREE.Vector3()
  return (q: V3): [number, number] => {
    v.set(...q).applyMatrix4(m)
    return [((v.x + 1) / 2) * w, ((1 - v.y) / 2) * h]
  }
}

const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const mixPose = (a: Pose, b: Pose, u: number): Pose => ({ pos: lerp3(a.pos, b.pos, u), target: lerp3(a.target, b.target, u), fov: lerp(a.fov, b.fov, u) })
