/**
 * Per-frame GL buffers for the PerAct reel: additive line segments, soft points, instanced voxel
 * cubes (two tones per face and a gap between cells, so the grid stays legible) and radial glows.
 * Everything is rebuilt from scratch each frame from the current time, so frames are deterministic.
 */
import { useThree } from '@react-three/fiber'
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import type { Pose, V3 } from './geometry'

export type Rgb = [number, number, number]
export const mixc = (a: Rgb, b: Rgb, u: number): Rgb => {
  const k = Math.min(1, Math.max(0, u))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

const SEG_CAP = 90000
const PT_CAP = 12000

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
  line(pts: V3[], inten: (u: number) => number, color: (u: number) => Rgb) {
    for (let i = 0; i < pts.length - 1; i++) {
      const u0 = i / (pts.length - 1)
      const u1 = (i + 1) / (pts.length - 1)
      this.add(pts[i], pts[i + 1], color(u0), inten(u0), inten(u1), color(u1))
    }
  }
  /** A dashed straight line from a to b. */
  dashed(a: V3, b: V3, c: Rgb, inten: number, dash = 0.08, gap = 0.07) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const n = Math.floor(L / (dash + gap))
    for (let k = 0; k < n; k++) {
      const u0 = (k * (dash + gap)) / L
      const u1 = (k * (dash + gap) + dash) / L
      this.add(lerp3(a, b, u0), lerp3(a, b, u1), c, inten)
    }
  }
  /** The twelve edges of an axis-aligned box. */
  box(c: V3, h: V3, col: Rgb, inten: number) {
    const [x, y, z] = c
    const [a, b, d] = h
    const P = (sx: number, sy: number, sz: number): V3 => [x + sx * a, y + sy * b, z + sz * d]
    const n = Math.max(1, Math.ceil(Math.max(a, b, d) / 0.12))
    const edge = (p: V3, q: V3) => {
      for (let k = 0; k < n; k++) this.add(lerp3(p, q, k / n), lerp3(p, q, (k + 1) / n), col, inten)
    }
    for (const s of [-1, 1])
      for (const t of [-1, 1]) {
        edge(P(-1, s, t), P(1, s, t))
        edge(P(s, -1, t), P(s, 1, t))
        edge(P(s, t, -1), P(s, t, 1))
      }
  }
}
export const lerp3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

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

export const DynSegments: React.FC<{ buf: Segs; depthTest?: boolean }> = ({ buf, depthTest = false }) => {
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
  return (
    <lineSegments geometry={geometry} frustumCulled={false} renderOrder={2}>
      <lineBasicMaterial vertexColors transparent blending={THREE.AdditiveBlending} depthWrite={false} depthTest={depthTest} toneMapped={false} />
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
  gl_PointSize = clamp(size * uScale / -mv.z, 1.0, 220.0);
  gl_Position = projectionMatrix * mv;
}`
const POINT_FS = `
varying vec3 vColor;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d2 = dot(c, c) * 4.0;
  if (d2 > 1.0) discard;
  float a = exp(-d2 * 7.0) + 0.6 * exp(-d2 * 60.0);
  gl_FragColor = vec4(vColor * a, 1.0);
}`

export const DynPoints: React.FC<{ buf: Pts; fov: number; depthTest?: boolean }> = ({ buf, fov, depthTest = true }) => {
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(PT_CAP * 3), 3))
    g.setAttribute('size', new THREE.BufferAttribute(new Float32Array(PT_CAP), 1))
    const m = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 1 } }, vertexShader: POINT_VS, fragmentShader: POINT_FS, transparent: true, depthWrite: false, depthTest, blending: THREE.AdditiveBlending })
    return { geometry: g, material: m }
  }, [depthTest])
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
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={3} />
}

/** Instanced voxel cubes. Faces are shaded in two tones (top light, front mid, sides dark). */
export class Cubes {
  mat = new Float32Array(0)
  col = new Float32Array(0)
  n = 0
  constructor(public cap: number, public fade: Fade = ONE, public keep = false) {
    this.mat = new Float32Array(cap * 16)
    this.col = new Float32Array(cap * 3)
  }
  add(p: V3, size: number | V3, c: Rgb, i: number) {
    const [sx, sy, sz] = typeof size === 'number' ? [size, size, size] : size
    if (i <= 0.003 || Math.min(sx, sy, sz) <= 0.0005 || this.n >= this.cap) return
    i *= this.fade(p)
    if (i <= 0.003 && !this.keep) return
    const o = this.n * 16
    const m = this.mat
    m.fill(0, o, o + 16)
    m[o] = sx; m[o + 5] = sy; m[o + 10] = sz; m[o + 15] = 1
    m[o + 12] = p[0]; m[o + 13] = p[1]; m[o + 14] = p[2]
    const q = this.n * 3
    this.col[q] = c[0] * i; this.col[q + 1] = c[1] * i; this.col[q + 2] = c[2] * i
    this.n++
  }
}

function shadedBox(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed()
  const normal = g.getAttribute('normal')
  const colors = new Float32Array(normal.count * 3)
  for (let i = 0; i < normal.count; i++) {
    const nx = normal.getX(i)
    const ny = normal.getY(i)
    const nz = normal.getZ(i)
    const shade = ny > 0.5 ? 1 : nz > 0.5 ? 0.72 : nx > 0.5 ? 0.5 : nx < -0.5 ? 0.42 : ny < -0.5 ? 0.3 : 0.38
    colors[i * 3] = shade; colors[i * 3 + 1] = shade; colors[i * 3 + 2] = shade
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return g
}

export const CubeMesh: React.FC<{ buf: Cubes; additive?: boolean }> = ({ buf, additive = false }) => {
  const mesh = useMemo(() => {
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, transparent: additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: !additive })
    const m = new THREE.InstancedMesh(shadedBox(), material, buf.cap)
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(buf.cap * 3), 3)
    m.frustumCulled = false
    m.renderOrder = additive ? 1 : 0
    return m
  }, [buf.cap, additive])
  useLayoutEffect(() => {
    ;(mesh.instanceMatrix.array as Float32Array).set(buf.mat.subarray(0, buf.n * 16))
    ;(mesh.instanceColor!.array as Float32Array).set(buf.col.subarray(0, buf.n * 3))
    mesh.instanceMatrix.needsUpdate = true
    mesh.instanceColor!.needsUpdate = true
    mesh.count = buf.n
  })
  return <primitive object={mesh} />
}

const GLOW_VS = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const GLOW_FS = `
uniform vec3 uColor;
uniform float uK;
varying vec2 vUv;
void main() {
  float d = length(vUv - 0.5) * 2.0;
  float a = exp(-d * d * 4.5) * (1.0 - smoothstep(0.8, 1.0, d));
  gl_FragColor = vec4(uColor * a * uK, 1.0);
}`

export type GlowSpec = { at: V3; k: number; w: number; color: Rgb }
/** A camera-facing soft glow. */
export const Glow: React.FC<GlowSpec> = ({ at, k, w, color }) => {
  const { camera } = useThree()
  const material = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color() }, uK: { value: 0 } }, vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), [])
  const ref = React.useRef<THREE.Mesh>(null)
  useLayoutEffect(() => {
    material.uniforms.uK.value = k
    ;(material.uniforms.uColor.value as THREE.Color).setRGB(...color)
    ref.current?.quaternion.copy(camera.quaternion)
  })
  return (
    <mesh ref={ref} position={at} scale={[w, w, 1]} material={material} frustumCulled={false} renderOrder={4}>
      <planeGeometry args={[1, 1]} />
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
