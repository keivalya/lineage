/**
 * RT-1, composed in Remotion. Visual language: a skyline of demonstrations.
 *   hook         one pillar of twisted light per task, its height its demos; a glass cap ghosts
 *                the tops (half the light), then the rarest quarter of tasks flares (a few sparks)
 *   problem      the cap cuts: the tops drift away as dust; demos 51%, tasks 100%
 *   core         the camera rises until the skyline flattens into a map: rows are skills,
 *                columns objects; a never-trained cell fills with gold where a skill row and an
 *                object column cross, fed by arcs from every task in both; the rarest quarter
 *                sinks (demos 97%, tasks 75%) and its arcs break
 *   evidence     the skyline drains; Table 7 as losses hanging from the full-data level, placed
 *                at the share of demos each cut kept
 *   implication  the skyline rises again; arcs bloom into every unseen cell, then settle into
 *                the opening frame
 * Times come from out/props.json (measured narration). Heights and lattice are geometry.ts.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { hex, palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import { clamp01, easeIn, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import { useThree } from '@react-three/fiber'
import React, { useLayoutEffect, useMemo } from 'react'
import { Audio, staticFile } from 'remotion'
import * as THREE from 'three'
import { type Cell, CAP_Y, CELLS, COLS, FEATURED, HS, PITCH, type Pose, ROWS, TABLE7, TASKS, TESTS, THIN, TOTAL, UNSEEN, type V3, arc, colMates, mixPose, orbit, projector, rng, rowMates } from './geometry'

type Props = {
  poster?: boolean
  header: { title: string; credit: string }
  honesty: Honesty[]
  timing: Timing
  events: Record<string, Span>
  chart: ChartSpec
  labels: Record<string, string[]>
  audio: string | null
}

type Rgb = [number, number, number]
const mixc = (a: Rgb, b: Rgb, u: number): Rgb => {
  const k = clamp01(u)
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}
const GOLD = '#FFD596'
const COL = { field: hex(palette.field), ink: hex(palette.ink), coral: hex(palette.object), gold: hex(GOLD), muted: hex(palette.muted), deep: hex('#2E7FD6') }
const bump = (t: number, at: number, rise: number, fall: number) => (t < at ? clamp01(1 - (at - t) / rise) ** 2 : Math.exp(-(t - at) / fall))
const frac = (x: number) => x - Math.floor(x)
const hash3 = (a: number, b: number, c: number) => frac(Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453)

// ----- camera ------------------------------------------------------------------------------------------
/** The skyline at night: the opening and closing frame. */
const OPEN: Pose = { pos: [3.1, 10.2, 33], target: [-0.15, 1.55, -0.4], fov: 21 }
/** High and long: perspective flattens and the lattice reads as a map of skills by objects. */
const PLAN: Pose = { pos: [0.3, 58.3, 15.1], target: [-0.1, 0.3, -0.45], fov: 16 }
/** Where the skyline rises again after the chart. */
const RISE: Pose = { pos: [-2.5, 19, 30], target: [-0.1, 1.2, -0.3], fov: 20 }

// ----- per-frame geometry buffers -------------------------------------------------------------------------
const SEG_CAP = 60000
const PT_CAP = 3000

class Segs {
  pos = new Float32Array(SEG_CAP * 6)
  col = new Float32Array(SEG_CAP * 6)
  n = 0
  add(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: Rgb, i0: number, i1 = i0, c1: Rgb = c) {
    if ((i0 <= 0.002 && i1 <= 0.002) || this.n >= SEG_CAP) return
    const o = this.n * 6
    const p = this.pos
    const q = this.col
    p[o] = x0; p[o + 1] = y0; p[o + 2] = z0; p[o + 3] = x1; p[o + 4] = y1; p[o + 5] = z1
    q[o] = c[0] * i0; q[o + 1] = c[1] * i0; q[o + 2] = c[2] * i0; q[o + 3] = c1[0] * i1; q[o + 4] = c1[1] * i1; q[o + 5] = c1[2] * i1
    this.n++
  }
  line(pts: V3[], inten: (u: number) => number, color: (u: number) => Rgb) {
    for (let i = 0; i < pts.length - 1; i++) {
      const u0 = i / (pts.length - 1)
      const u1 = (i + 1) / (pts.length - 1)
      const a = pts[i]
      const b = pts[i + 1]
      this.add(a[0], a[1], a[2], b[0], b[1], b[2], color(u0), inten(u0), inten(u1), color(u1))
    }
  }
  ring(x: number, y: number, z: number, r: number, c: Rgb, inten: number, n = 24, dashed = false) {
    for (let k = 0; k < n; k++) {
      if (dashed && k % 2) continue
      const a0 = (k / n) * Math.PI * 2
      const a1 = ((k + 1) / n) * Math.PI * 2
      this.add(x + r * Math.cos(a0), y, z + r * Math.sin(a0), x + r * Math.cos(a1), y, z + r * Math.sin(a1), c, inten)
    }
  }
}

class Pts {
  pos = new Float32Array(PT_CAP * 3)
  col = new Float32Array(PT_CAP * 3)
  size = new Float32Array(PT_CAP)
  n = 0
  add(p: V3, size: number, c: Rgb, i: number) {
    if (i <= 0.003 || this.n >= PT_CAP) return
    const o = this.n * 3
    this.pos[o] = p[0]; this.pos[o + 1] = p[1]; this.pos[o + 2] = p[2]
    this.col[o] = c[0] * i; this.col[o + 1] = c[1] * i; this.col[o + 2] = c[2] * i
    this.size[this.n] = size
    this.n++
  }
}

const DynSegments: React.FC<{ buf: Segs }> = ({ buf }) => {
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
    <lineSegments geometry={geometry} frustumCulled={false}>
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
  gl_PointSize = clamp(size * uScale / -mv.z, 1.0, 200.0);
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

const DynPoints: React.FC<{ buf: Pts; fov: number }> = ({ buf, fov }) => {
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
  return <points geometry={geometry} material={material} frustumCulled={false} />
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

/** A soft radial glow on a plane: a pool of light on the floor, or haze when stood upright. */
const Glow: React.FC<{ at: V3; k: number; w: number; h?: number; color: Rgb; upright?: boolean }> = ({ at, k, w, h, color, upright = false }) => {
  const material = useMemo(() => new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color() }, uK: { value: 0 } }, vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), [])
  useLayoutEffect(() => {
    material.uniforms.uK.value = k
    ;(material.uniforms.uColor.value as THREE.Color).setRGB(...color)
  })
  return (
    <mesh position={at} rotation={upright ? [0, 0, 0] : [-Math.PI / 2, 0, 0]} scale={[w, h ?? w, 1]} material={material} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  )
}

const CameraRig: React.FC<{ pose: Pose }> = ({ pose }) => {
  const { camera } = useThree()
  useLayoutEffect(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.position.set(...pose.pos)
    cam.fov = pose.fov
    cam.aspect = 1080 / 1920
    cam.updateProjectionMatrix()
    cam.lookAt(...pose.target)
    cam.updateMatrixWorld()
  })
  return null
}

// ----- static layout: strands, streaks, motes ---------------------------------------------------------------
type Strand = { r: number; a: number; b: number; tw: number }
function buildStatic() {
  const r = rng(1212)
  const strands: Strand[][] = CELLS.map(() =>
    Array.from({ length: 16 }, (_, i) => ({
      r: 0.018 + 0.07 * Math.sqrt((i + 0.5) / 16),
      a: i * 2.39996 + r.next() * 0.5,
      b: 0.4 + 0.6 * r.next(),
      tw: (r.next() < 0.5 ? -1 : 1) * (1.4 + 0.8 * r.next()),
    })),
  )
  const streaks = CELLS.map((c) => {
    const n = c.kind === 'u' ? 0 : Math.max(2, Math.round(c.h * HS * 8))
    return Array.from({ length: n }, () => {
      const rad = 0.075 * Math.sqrt(r.next())
      const ang = r.next() * Math.PI * 2
      return { dx: rad * Math.cos(ang), dz: rad * Math.sin(ang), ph: r.next(), k: 1 + Math.floor(r.next() * 3), b: 0.5 + 0.5 * r.next() }
    })
  })
  const motes = Array.from({ length: 260 }, () => ({
    p: [(r.next() - 0.5) * 10, 0.2 + r.next() * 6, (r.next() - 0.5) * 9] as V3,
    ph: [r.next(), r.next(), r.next()],
    b: 0.3 + 0.7 * r.next(),
  }))
  const hash = CELLS.map(() => r.next())
  return { strands, streaks, motes, hash }
}

// ----- the reel --------------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  const { events: ev, timing } = props
  const live = useTime()
  const t = props.poster ? ev.bridges.end - 0.1 : live
  const T = Math.round(timing.duration * 30) / 30 // loop period: the frame after the last is frame 0
  const S = useMemo(buildStatic, [])
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const labels = props.labels
  const chartStart = ev.chart.start
  const implStart = scene('implication').start

  // ---- camera ----
  const drift = 0.045 * Math.sin((2 * Math.PI * t) / T) // periodic, so the loop is seamless in motion
  const toPlan = t >= ev.restore.start && t < implStart ? ramp(t, ev.restore.start, ev.cell.start + 0.9, easeInOut) : 0
  let pose: Pose
  if (t < implStart) pose = mixPose(OPEN, PLAN, toPlan)
  else pose = mixPose(RISE, OPEN, ramp(t, implStart, ev.loop.start + 0.5, easeInOut))
  const creep = t >= ev.restore.start && t < implStart ? 0.05 * ramp(t, ev.cell.start, chartStart + 0.6, (x) => x) : 0
  pose = orbit(pose, drift + creep)
  const planness = t < implStart ? toPlan : 0

  // ---- phases ----
  const stageOn = t < implStart ? 1 - ramp(t, chartStart - 0.4, chartStart - 0.02) : ramp(t, implStart - 0.12, implStart + 0.3)
  const sinkAll = t >= chartStart - 0.5 && t < implStart ? ramp(t, chartStart - 0.5, chartStart - 0.05, easeIn) : 0
  const capPhase = t >= ev.plane.start && t < ev.restore.end
  const planeY = capPhase ? CAP_Y + (5.0 - CAP_Y) * (1 - ramp(t, ev.plane.start, ev.plane.end, easeOut)) + 0.8 * ramp(t, ev.restore.start, ev.restore.end, easeIn) : 99
  const planeOn = capPhase ? ramp(t, ev.plane.start, ev.plane.start + 0.3) * (1 - ramp(t, ev.restore.start, ev.restore.end)) : 0
  const cutP = t >= ev.cut.start && t < ev.restore.start ? ramp(t, ev.cut.start, ev.cut.end, (x) => x) : 0
  const cutDone = t >= ev.cut.end && t < ev.restore.start
  const regrow = t >= ev.restore.start && t < ev.restore.end ? ramp(t, ev.restore.start + 0.05, ev.restore.end, easeOut) : 1
  const hookFlare = t < ev.stubs.start + 0.12 ? bump(t, ev.stubs.start + 0.12, 0.12, 1) : 0.45 + 0.55 * Math.exp(-(t - ev.stubs.start - 0.12) / 0.5)
  const stubFlare = hookFlare * (1 - ramp(t, scene('problem').start, scene('problem').start + 0.5)) * (t < scene('problem').start + 0.5 ? 1 : 0) + 1.2 * bump(t, ev.flare.start + 0.12, 0.12, 0.45) * (t > ev.flare.start - 0.2 && t < chartStart ? 1 : 0)
  const sink = t >= ev.drop.start && t < implStart ? ramp(t, ev.drop.start, ev.drop.end, easeIn) : 0

  const coreOn = t >= ev.restore.start && t < chartStart ? 1 : 0
  const fadeCore = 1 - ramp(t, chartStart - 0.5, chartStart - 0.05)
  const rowHi = coreOn * ramp(t, ev.row.start, ev.row.start + 0.6) * fadeCore
  const colHi = coreOn * ramp(t, ev.column.start, ev.column.start + 0.6) * fadeCore
  const cellHi = coreOn * ramp(t, ev.cell.start, ev.cell.start + 0.4) * fadeCore
  const vanishP = t >= ev.vanish.start && t < implStart ? ramp(t, ev.vanish.start, ev.vanish.start + 0.8, easeOut) : 0
  const vanishFlash = t >= ev.vanish.start && t < implStart ? bump(t, ev.vanish.start + 0.08, 0.08, 0.3) : 0
  const crossLight = coreOn * ramp(t, ev.crossing.start, ev.crossing.start + 0.6) * (1 - THIN * vanishP) * fadeCore
  const bloomOn = t >= implStart ? ramp(t, ev.bridges.start, ev.bridges.start + 0.9, easeOut) * (1 - ramp(t, ev.loop.start, ev.loop.start + 1.0, easeInOut)) : 0
  // other towers recede while a row and a column are lit
  const focusDim = 1 - 0.55 * Math.max(rowHi, colHi)

  const towerScale = (c: Cell) => {
    if (t >= implStart) {
      const d = 0.5 * S.hash[c.id] + 0.05 * (ROWS - 1 - c.row)
      return ramp(t, ev.rise.start + d, ev.rise.start + d + 0.9, easeOut)
    }
    let g = 1 - sinkAll
    if (c.kind === 's') g *= 1 - sink
    return g
  }

  const segs = new Segs()
  const pts = new Pts()
  const glows: { at: V3; k: number; w: number; h?: number; color: Rgb; upright?: boolean }[] = []
  const camPos = pose.pos
  const near = Math.hypot(camPos[0], camPos[1], camPos[2] - 2.6)
  const fogOf = (x: number, y: number, z: number) => {
    const d = Math.hypot(x - camPos[0], y - camPos[1], z - camPos[2])
    return clamp01(1.06 - 0.05 * (d - near))
  }

  // ---- atmosphere: a low haze behind the skyline ----
  glows.push({ at: [0, 1.6, -4.2], k: 0.085 * (1 - planness), w: 15, h: 7.5, color: mixc(COL.deep, COL.field, 0.4), upright: true })

  // ---- floor: lattice and a far grid that fades into the dark ----
  const floorC = mixc(COL.field, COL.ink, 0.25)
  const xe = (COLS / 2) * PITCH
  const ze = (ROWS / 2) * PITCH
  const gridK = (x: number, z: number, inside: boolean) => {
    if (inside) return 0.06
    const dx = Math.max(0, Math.abs(x) - xe)
    const dzBack = Math.max(0, -z - ze)
    const dzFront = Math.max(0, z - ze)
    return 0.045 * Math.exp(-dx / 2.4 - dzBack / 3.2 - dzFront / 0.9)
  }
  for (let i = -14; i <= 14; i++) {
    const x = i * PITCH
    for (let k = -16; k < 12; k++) {
      const z0 = (k + 0.5) * PITCH
      const inside = Math.abs(x) <= xe + 1e-6 && z0 >= -ze - 1e-6 && z0 + PITCH <= ze + 1e-6
      segs.add(x, 0, z0, x, 0, z0 + PITCH, floorC, gridK(x, z0 + PITCH / 2, inside) * fogOf(x, 0, z0))
    }
  }
  for (let k = -16; k <= 12; k++) {
    const z = (k + 0.5) * PITCH
    for (let i = -14; i < 14; i++) {
      const x0 = i * PITCH
      const inside = Math.abs(z) <= ze + 1e-6 && x0 >= -xe - 1e-6 && x0 + PITCH <= xe + 1e-6
      segs.add(x0, 0, z, x0 + PITCH, 0, z, floorC, gridK(x0 + PITCH / 2, z, inside) * fogOf(x0, 0, z))
    }
  }
  const dashedSquare = (x: number, z: number, half: number, c: Rgb, inten: number) => {
    const corners: [number, number][] = [[-half, -half], [half, -half], [half, half], [-half, half], [-half, -half]]
    for (let s = 0; s < 4; s++) {
      const [ax, az] = corners[s]
      const [bx, bz] = corners[s + 1]
      for (let d = 0; d < 4; d++) {
        const u0 = (d + 0.2) / 4
        const u1 = (d + 0.8) / 4
        segs.add(x + ax + (bx - ax) * u0, 0.004, z + az + (bz - az) * u0, x + ax + (bx - ax) * u1, 0.004, z + az + (bz - az) * u1, c, inten)
      }
    }
  }
  for (const u of UNSEEN) {
    const isF = u.id === FEATURED.id
    const hi = isF ? Math.max(cellHi, crossLight) : 0
    const b = bloomOn * (0.7 + 0.3 * Math.sin(Math.PI * clamp01((t - ev.bridges.start) / 1.6)))
    dashedSquare(u.x, u.z, 0.2, mixc(COL.ink, COL.gold, Math.max(hi, bloomOn)), (0.38 + 0.9 * hi + 0.9 * b) * fogOf(u.x, 0, u.z) * stageOn)
  }

  // ---- towers: twisted strands of light, rising streaks, a pool on the floor, a reflection ----
  const SEG_H = 0.07
  const spin = (2 * Math.PI * t) / T
  const surviveWave = (c: Cell) => (t >= ev.survive.start && t < ev.restore.start ? bump(t, ev.survive.start + 0.1 + 0.1 * (ROWS - 1 - c.row) + 0.025 * c.col, 0.1, 0.35) : 0)
  for (const c of TASKS) {
    const g = towerScale(c)
    const hw = c.h * HS * g
    const full = c.h * HS
    const fog = fogOf(c.x, Math.min(hw, 2), c.z)
    const inRow = c.row === FEATURED.row
    const inCol = c.col === FEATURED.col
    const hole = c.kind === 's' && sink > 0.98 && t < implStart
    if (hole) {
      segs.ring(c.x, 0.004, c.z, 0.13, COL.muted, (0.22 + 0.5 * vanishFlash) * fog * stageOn, 20, true)
      continue
    }
    if (hw <= 0.004) continue
    let base: Rgb = COL.field
    let boost = 1
    if (inRow && rowHi > 0) {
      base = mixc(base, COL.ink, 0.85 * rowHi)
      boost += 0.5 * rowHi
    }
    if (inCol && colHi > 0) {
      base = mixc(base, COL.coral, 0.9 * colHi)
      boost += 0.5 * colHi
    }
    if (!(inRow || inCol)) boost *= focusDim
    const flare = c.kind === 's' ? stubFlare : 0
    const wave = surviveWave(c)
    boost += 0.9 * flare + 0.6 * wave
    const white = mixc(base, COL.ink, 0.65)
    // the part above the cap: ghosted under the plane, drifting away during the cut, regrowing after
    const topVisible = (y: number) => {
      if (!capPhase || y <= CAP_Y) return { k: 1, d: 0 }
      if (t < ev.restore.start) {
        if (cutDone) return { k: 0, d: 0 }
        const under = y > planeY ? 0.2 : 1
        const flash = t >= ev.cut.start ? 1.6 * bump(t, ev.cut.start + 0.18, 0.18, 0.35) : 0
        return { k: (under + flash) * (1 - cutP) ** 1.2, d: cutP }
      }
      return { k: y <= CAP_Y + (full - CAP_Y) * regrow ? 1 : 0, d: 0 }
    }
    const nSeg = Math.max(2, Math.ceil(hw / SEG_H))
    S.strands[c.id].forEach((s, si) => {
      let px = c.x + s.r * Math.cos(s.a + spin)
      let pz = c.z + s.r * Math.sin(s.a + spin)
      let py = 0
      for (let k = 1; k <= nSeg; k++) {
        const y = (hw * k) / nSeg
        const ang = s.a + spin + s.tw * y
        const nx = c.x + s.r * Math.cos(ang)
        const nz = c.z + s.r * Math.sin(ang)
        const vis = topVisible((py + y) / 2)
        if (vis.k > 0.003) {
          const hsh = hash3(c.id, si, k)
          const lift = vis.d * (0.4 + 2.0 * hsh) * (0.7 + 0.3 * (y - CAP_Y))
          const sx = vis.d * (hsh - 0.5) * 1.1
          const sz = vis.d * (hash3(si, k, c.id) - 0.5) * 1.1
          const prof = (yy: number) => {
            const top = clamp01(1 - (hw - yy) / 0.16)
            const foot = clamp01(1 - yy / 0.1)
            return 0.075 * s.b * (0.75 + 0.25 * (yy / Math.max(hw, 0.3))) * (1 + 2.2 * top * top + 0.8 * foot) * boost * fog * vis.k
          }
          const ca = mixc(base, white, clamp01(1 - (hw - py) / 0.3) + 0.6 * vis.d)
          const cb = mixc(base, white, clamp01(1 - (hw - y) / 0.3) + 0.6 * vis.d)
          segs.add(px + sx, py + lift, pz + sz, nx + sx, y + lift, nz + sz, ca, prof(py), prof(y), cb)
        }
        px = nx
        pz = nz
        py = y
      }
    })
    // sparks: the cut tops break into dust that drifts up and away
    if (cutP > 0 && cutP < 1 && full > CAP_Y) {
      for (let k = 0; k < 26; k++) {
        const h0 = CAP_Y + (full - CAP_Y) * hash3(c.id, k, 3)
        const a = 2 * Math.PI * hash3(k, c.id, 5)
        const rr = cutP * (0.2 + 0.9 * hash3(c.id, 7, k))
        const p: V3 = [c.x + rr * Math.cos(a), h0 + cutP * (0.6 + 1.6 * hash3(9, k, c.id)), c.z + rr * Math.sin(a)]
        pts.add(p, 0.07, white, 0.9 * Math.sin(Math.PI * cutP) * (1 - cutP) * fog)
      }
    }
    // reflection: a short dim mirror below the floor
    S.strands[c.id].forEach((s, si) => {
      if (si % 4) return
      const L = Math.min(hw, 1.6) * 0.5
      for (let k = 0; k < 6; k++) {
        const y0 = -(L * k) / 6
        const y1 = -(L * (k + 1)) / 6
        const xx = c.x + s.r * Math.cos(s.a + spin)
        const zz = c.z + s.r * Math.sin(s.a + spin)
        segs.add(xx, y0, zz, xx, y1, zz, base, 0.06 * s.b * (1 - k / 6) ** 2 * fog * boost, 0.06 * s.b * (1 - (k + 1) / 6) ** 2 * fog * boost)
      }
    })
    // the top of the light that remains: a soft spark
    let crownY = hw
    let crownK = topVisible(hw - 1e-4).k
    if (capPhase && full > CAP_Y && t >= ev.restore.start) {
      crownY = CAP_Y + (full - CAP_Y) * regrow
      crownK = 1
    }
    pts.add([c.x, crownY, c.z], 0.26 + 0.3 * flare, white, (0.3 + 0.9 * flare) * fog * boost * crownK)
    // a pool of light where the pillar meets the floor
    glows.push({ at: [c.x, 0.003, c.z], k: (0.11 + 0.05 * Math.min(1.5, c.h * HS * g)) * fog * boost * (1 + 1.5 * wave) * (1 - 0.5 * planness), w: 0.85 - 0.3 * planness, color: base })
    if (flare > 0.02) {
      segs.ring(c.x, 0.006, c.z, 0.16, COL.ink, 0.55 * Math.min(1, flare) * fog, 28)
      segs.ring(c.x, 0.006, c.z, 0.16 + 0.3 * frac((2 * t) / 1.2 + S.hash[c.id]), COL.ink, 0.35 * Math.min(1, flare) * (1 - frac((2 * t) / 1.2 + S.hash[c.id])) * fog, 28)
    }
    // demonstrations as light moving up the pillar (periodic over the reel)
    for (const p of S.streaks[c.id]) {
      const y = hw * frac(p.ph + (p.k * t) / T)
      const vis = topVisible(y)
      if (vis.k <= 0.01) continue
      const env = Math.sin(Math.PI * clamp01(y / Math.max(hw, 0.05))) ** 0.6
      const len = Math.min(0.14, hw * 0.3)
      segs.add(c.x + p.dx, y, c.z + p.dz, c.x + p.dx, y + len, c.z + p.dz, white, 0, 0.55 * p.b * env * fog * boost * vis.k)
    }
  }

  // ---- the glass cap ----
  if (planeOn > 0.003) {
    const px = xe + 0.4
    const pz = ze + 0.4
    const gc = mixc(COL.ink, COL.field, 0.4)
    for (let i = 0; i <= 24; i++) {
      const u = -px + (2 * px * i) / 24
      const v = -pz + (2 * pz * i) / 24
      for (let k = 0; k < 12; k++) {
        const z0 = -pz + (2 * pz * k) / 12
        const z1 = -pz + (2 * pz * (k + 1)) / 12
        segs.add(u, planeY, z0, u, planeY, z1, gc, 0.03 * planeOn * fogOf(u, planeY, z0))
        const x0 = -px + (2 * px * k) / 12
        const x1 = -px + (2 * px * (k + 1)) / 12
        segs.add(x0, planeY, v, x1, planeY, v, gc, 0.03 * planeOn * fogOf(x0, planeY, v))
      }
    }
    for (const o of [0, 0.01]) {
      segs.line([[-px - o, planeY, pz + o], [px + o, planeY, pz + o]], () => 0.32 * planeOn, () => COL.ink)
      segs.line([[-px - o, planeY, -pz - o], [-px - o, planeY, pz + o]], (u) => 0.32 * planeOn * (0.25 + 0.75 * u), () => COL.ink)
      segs.line([[px + o, planeY, -pz - o], [px + o, planeY, pz + o]], (u) => 0.32 * planeOn * (0.25 + 0.75 * u), () => COL.ink)
      segs.line([[-px - o, planeY, -pz - o], [px + o, planeY, -pz - o]], () => 0.18 * planeOn, () => COL.ink)
    }
    glows.push({ at: [0, planeY, 0], k: 0.014 * planeOn, w: 2 * px, h: 2 * pz, color: COL.ink })
    for (const c of TASKS) {
      if (c.h * HS <= planeY) continue
      const fog = fogOf(c.x, planeY, c.z)
      const k = (0.8 + 1.4 * bump(t, ev.cut.start + 0.25, 0.25, 0.9)) * planeOn
      segs.ring(c.x, planeY, c.z, 0.12, COL.ink, 0.5 * k * fog, 20)
      pts.add([c.x, planeY, c.z], 0.32, COL.ink, 0.4 * k * fog)
    }
  }

  // ---- crossings: floor threads and arcs into unseen cells ----
  const holeAt = (col: number, row: number) => {
    const c = CELLS.find((q) => q.col === col && q.row === row)
    return !!c && c.kind === 's' && sink > 0.5 && t < implStart
  }
  if (rowHi > 0.003 || colHi > 0.003) {
    const thread = (along: 'row' | 'col', hi: number, c: Rgb, rv: number) => {
      const n = 96
      const ext = along === 'row' ? xe : ze
      const target = along === 'row' ? FEATURED.x : FEATURED.z
      const maxD = ext + Math.abs(target)
      const mid0 = along === 'row' ? (COLS - 1) / 2 : (ROWS - 1) / 2
      for (let s = 0; s < n; s++) {
        const a = -ext + (2 * ext * s) / n
        const b = -ext + (2 * ext * (s + 1)) / n
        const m = (a + b) / 2
        const dist = Math.abs(m - target)
        if (dist < 0.22 || dist < (1 - rv) * maxD) continue
        const idx = Math.round(m / PITCH + mid0)
        const broken = along === 'row' ? holeAt(idx, FEATURED.row) : holeAt(FEATURED.col, idx)
        const k = broken ? 1 - vanishP : 1
        const glow = 0.3 + 0.7 * clamp01(1 - dist / maxD)
        for (const o of [-0.01, 0, 0.01]) {
          if (along === 'row') segs.add(a, 0.01, FEATURED.z + o, b, 0.01, FEATURED.z + o, c, 0.3 * hi * k * glow)
          else segs.add(FEATURED.x + o, 0.01, a, FEATURED.x + o, 0.01, b, c, 0.3 * hi * k * glow)
        }
      }
    }
    thread('row', rowHi, COL.ink, ramp(t, ev.row.start, ev.row.start + 0.8, easeOut))
    thread('col', colHi, COL.coral, ramp(t, ev.column.start, ev.column.start + 0.8, easeOut))
  }
  const drawArcs = (u: Cell, revealRow: number, revealCol: number, strength: number, breakable: boolean, phaseOff: number) => {
    const mates: [Cell, Rgb, number][] = [...rowMates(u).map((c) => [c, COL.ink, revealRow] as [Cell, Rgb, number]), ...colMates(u).map((c) => [c, COL.coral, revealCol] as [Cell, Rgb, number])]
    const dest: V3 = [u.x, 0.05, u.z]
    mates.forEach(([c, srcC, rv], mi) => {
      if (rv <= 0.003) return
      const gone = breakable && c.kind === 's'
      const k = gone ? 1 - vanishP : 1
      if (k <= 0.003) return
      const src: V3 = [c.x, Math.max(0.05, c.h * HS * towerScale(c)), c.z]
      const d = Math.hypot(dest[0] - src[0], dest[2] - src[2])
      const fog = fogOf(c.x, 1, c.z)
      const gap = gone ? 0.5 * vanishP : 0
      const flash = gone ? vanishFlash : 0
      const lift = 0.45 + 0.3 * d + 0.25 * src[1]
      for (const side of [-0.12, -0.05, 0, 0.05, 0.12]) {
        const path = arc(src, dest, lift, 40, side * (0.4 + d) * (0.4 + 0.6 * planness))
        segs.line(
          path,
          (w) => {
            if (w > rv) return 0
            if (gap > 0 && Math.abs(w - 0.5) < gap) return 0
            return (0.07 + 0.12 * w) * strength * k * fog * (1 + 5 * flash) * (side === 0 ? 1.4 : 1)
          },
          (w) => mixc(mixc(srcC, COL.gold, w ** 1.4), COL.ink, flash),
        )
      }
      if (gone && vanishP > 0 && vanishP < 1) {
        const path = arc(src, dest, lift, 40, 0)
        for (const end of [0.5 - gap, 0.5 + gap]) {
          const p = path[Math.max(0, Math.min(39, Math.round(end * 39)))]
          for (let q = 0; q < 6; q++) pts.add([p[0] + 0.25 * vanishP * (hash3(mi, q, 1) - 0.5), p[1] - 0.6 * vanishP * hash3(q, mi, 2), p[2] + 0.25 * vanishP * (hash3(q, 3, mi) - 0.5)], 0.08, COL.ink, 0.9 * (1 - vanishP) * fog)
        }
      }
      // a bead of light travelling to the unseen cell
      const w = frac(phaseOff + mi * 0.137 + (4 * t) / T)
      if (w < rv && !gone) {
        const path = arc(src, dest, lift, 40, 0)
        const p = path[Math.min(39, Math.floor(w * 39))]
        pts.add(p, 0.14, mixc(srcC, COL.gold, w), 0.6 * strength * fog)
      }
    })
  }
  if (coreOn && (rowHi > 0 || colHi > 0)) {
    drawArcs(FEATURED, rowHi * ramp(t, ev.row.start + 0.15, ev.row.start + 1.0, easeOut), colHi * ramp(t, ev.column.start + 0.1, ev.column.start + 0.9, easeOut), fadeCore, true, 0)
  }
  if (crossLight > 0.003) {
    glows.push({ at: [FEATURED.x, 0.012, FEATURED.z], k: 0.75 * crossLight, w: 2.0 * (1 - THIN * vanishP), color: COL.gold })
    pts.add([FEATURED.x, 0.06, FEATURED.z], 0.5, COL.gold, 0.9 * crossLight)
    for (let m = 0; m < 18; m++) {
      const y = 0.9 * frac(m * 0.618 + (3 * t) / T)
      const a = m * 2.4 + spin
      pts.add([FEATURED.x + 0.09 * Math.cos(a), y, FEATURED.z + 0.09 * Math.sin(a)], 0.1, COL.gold, 0.7 * crossLight * Math.sin(Math.PI * (y / 0.9)))
    }
  }
  if (bloomOn > 0.003) {
    UNSEEN.forEach((u, k) => {
      const rv = ramp(t, ev.bridges.start + 0.12 * k, ev.bridges.start + 0.9 + 0.12 * k, easeOut)
      drawArcs(u, rv, rv, bloomOn * 0.85, false, 0.31 * k)
      glows.push({ at: [u.x, 0.012, u.z], k: 0.65 * bloomOn * rv, w: 1.6, color: COL.gold })
      pts.add([u.x, 0.06, u.z], 0.45, COL.gold, 0.8 * bloomOn * rv)
    })
  }

  // ---- motes: dust in the air (periodic) ----
  for (const m of S.motes) {
    const p: V3 = [m.p[0] + 0.25 * Math.sin(2 * Math.PI * (m.ph[0] + t / T)), m.p[1] + 0.2 * Math.sin(2 * Math.PI * (m.ph[1] + (2 * t) / T)), m.p[2] + 0.25 * Math.sin(2 * Math.PI * (m.ph[2] + t / T))]
    pts.add(p, 0.045, mixc(COL.field, COL.ink, 0.5), 0.14 * m.b * fogOf(p[0], p[1], p[2]) * (1 - 0.6 * planness))
  }

  // ---- measured meters: the drawing was fitted to §6.5, so the end states read 51% and 97% ----
  const meterOn = Math.min(ramp(t, scene('problem').start + 0.1, scene('problem').start + 0.5), 1 - ramp(t, chartStart - 0.45, chartStart - 0.1))
  let demos = 0
  for (const c of TASKS) {
    let kept = c.h
    if (c.h > 1 && t >= ev.cut.start && t < ev.restore.start) kept = 1 + (c.h - 1) * (1 - cutP)
    if (c.h > 1 && t >= ev.restore.start && t < ev.restore.end) kept = 1 + (c.h - 1) * regrow
    demos += kept * (c.kind === 's' ? 1 - sink : 1)
  }
  const ticks = TASKS.slice()
    .sort((a, b) => a.h - b.h)
    .map((c) => (c.kind === 's' ? 1 - sink : 1))
  const proj = projector(pose)
  const cellPx = proj([FEATURED.x, 0, FEATURED.z + 0.3])

  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stageOn) }}>
        <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={1.25}>
          <CameraRig pose={pose} />
          {glows.map((g, i) => (
            <Glow key={i} {...g} />
          ))}
          <DynSegments buf={segs} />
          <DynPoints buf={pts} fov={pose.fov} />
        </DeepStage>
      </div>

      <TopLabel t={t} span={{ start: 0.35, end: scene('hook').end - 0.05 }} text={labels.hook?.[0]} sub={labels.hook?.[1]} />
      <TopLabel t={t} span={{ start: ev.cut.start - 0.2, end: scene('problem').end - 0.05 }} text={labels.problem?.[0]} />
      <TopLabel t={t} span={{ start: ev.row.start - 0.1, end: ev.flare.start - 0.25 }} text={labels.core?.[0]} keyed={[{ word: 'skills', color: palette.ink }, { word: 'objects', color: palette.object }]} />
      <TopLabel t={t} span={{ start: ev.flare.start - 0.1, end: chartStart - 0.15 }} text={labels.core?.[2]} />
      <SceneLabel t={t} span={{ start: ev.cell.start + 0.15, end: ev.flare.start - 0.25 }} at={cellPx} text={labels.core?.[1]} />
      <Meters on={meterOn} demos={demos / TOTAL} ticks={ticks} pulse={(i) => (t >= ev.survive.start && t < ev.restore.start ? bump(t, ev.survive.start + 0.1 + i * 0.012, 0.1, 0.3) : 0) + (i < 13 ? stubFlare * 0.6 : 0)} />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

// ----- overlays ----------------------------------------------------------------------------------------------
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))
const shadow = `0 0 16px ${palette.ground}, 0 0 4px ${palette.ground}`

const TopLabel: React.FC<{ t: number; span: Span; text?: string; sub?: string; keyed?: { word: string; color: string }[] }> = ({ t, span, text, sub, keyed }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: shadow }}>
      <div style={{ fontSize: 36, fontWeight: 540, fontStretch: '80%', color: palette.ink, letterSpacing: '0.005em', display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: '0.28em' }}>
        {text.split(' ').map((w, i) => {
          const key = keyed?.find((k) => w.replace(/[.,:]/g, '') === k.word)
          return (
            <span key={i} style={{ color: key ? key.color : palette.ink, borderBottom: key ? `3px solid ${key.color}` : undefined, paddingBottom: key ? 2 : 0 }}>
              {w}
            </span>
          )
        })}
      </div>
      {sub && <div style={{ marginTop: 8, fontSize: 30, fontWeight: 440, fontStretch: '85%', color: palette.muted }}>{sub}</div>}
    </div>
  )
}

const SceneLabel: React.FC<{ t: number; span: Span; at: [number, number]; text?: string }> = ({ t, span, at, text }) => {
  const o = fade(t, span, 0.3, 0.25)
  if (!text || o <= 0) return null
  const [first, ...rest] = text.split(': ')
  const left = Math.max(SAFE.left, Math.min(at[0] - 60, SAFE.right - 500))
  return (
    <div style={{ position: 'absolute', left, top: at[1] + 14, fontFamily: FONT, opacity: o, textShadow: shadow }}>
      <div style={{ position: 'absolute', left: at[0] - left, top: -6, width: 1.5, height: 20, background: GOLD, opacity: 0.8 }} />
      <div style={{ marginTop: 16, fontSize: 28, fontWeight: 460, fontStretch: '85%', color: palette.muted }}>{rest.length ? `${first}:` : ''}</div>
      <div style={{ fontSize: 34, fontWeight: 560, fontStretch: '80%', color: GOLD }}>{rest.length ? rest.join(': ') : first}</div>
    </div>
  )
}

const Meters: React.FC<{ on: number; demos: number; ticks: number[]; pulse: (i: number) => number }> = ({ on, demos, ticks, pulse }) => {
  if (on <= 0) return null
  const W = 330
  const tasksShare = ticks.reduce((a, b) => a + b, 0) / ticks.length
  const row: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 18, height: 42 }
  const name: React.CSSProperties = { width: 92, fontSize: 29, fontWeight: 480, fontStretch: '85%', color: palette.muted }
  const value: React.CSSProperties = { fontSize: 32, fontWeight: 600, fontStretch: '90%', color: palette.ink, fontVariantNumeric: 'tabular-nums', width: 96 }
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top + 96, fontFamily: FONT, opacity: on, textShadow: shadow }}>
      <div style={row}>
        <div style={name}>Demos</div>
        <div style={{ position: 'relative', width: W, height: 14 }}>
          <div style={{ position: 'absolute', left: 0, right: 0, top: 6, height: 2, background: palette.hairline }} />
          <div style={{ position: 'absolute', left: 0, width: W * demos, top: 3, height: 8, background: palette.field, boxShadow: `0 0 12px ${palette.field}aa` }} />
          {demos < 0.995 && <div style={{ position: 'absolute', left: W * demos, width: W * (1 - demos), top: 3, height: 8, boxSizing: 'border-box', border: `1px solid ${palette.field}66` }} />}
        </div>
        <div style={value}>{Math.round(demos * 100)}%</div>
      </div>
      <div style={row}>
        <div style={name}>Tasks</div>
        <div style={{ position: 'relative', width: W, height: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {ticks.map((p, i) => {
            const k = Math.min(1.5, pulse(i))
            return <div key={i} style={{ width: 2.5, height: 18 + 5 * k, background: p > 0.5 ? palette.ink : palette.hairline, opacity: 0.3 + 0.55 * p + 0.15 * Math.min(1, k), boxShadow: k > 0.05 ? `0 0 ${8 * k}px ${palette.ink}` : 'none' }} />
          })}
        </div>
        <div style={value}>{Math.round(tasksShare * 100)}%</div>
      </div>
    </div>
  )
}

/** Table 7: the generalization each cut lost, hanging from the full-data level at the share of demos it kept. */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start - 0.1) / 0.35), clamp01((span.end - t) / 0.22))
  if (o <= 0) return null
  if (chart.rows.length !== 3 || chart.rows.some((r, i) => Math.abs(r.value - TABLE7[i].gen) > 1e-9)) throw new Error('storyboard chart rows no longer match Table 7 in geometry.ts')
  const X0 = 200
  const X1 = 880
  const Y0 = 990
  const Y1 = 580
  const x = (v: number) => X0 + (X1 - X0) * v
  const y = (v: number) => Y0 - (Y0 - Y1) * v
  const axes = ramp(t, span.start + 0.25, span.start + 0.95, easeOut)
  const fullIn = ramp(t, ev.full.start, ev.full.end, easeOut)
  const refLine = ramp(t, ev.full.start + 0.2, ev.full.start + 0.9, easeInOut)
  const keptA = ramp(t, ev.dropA.start - 0.5, ev.dropA.start + 0.05, easeOut)
  const keptB = ramp(t, ev.dropB.start - 0.35, ev.dropB.start + 0.05, easeOut)
  const fall = [0, ramp(t, ev.dropA.start, ev.dropA.end, easeIn), ramp(t, ev.dropB.start, ev.dropB.end, easeIn)]
  const land = [1, ramp(t, ev.landA.start - 0.05, ev.landA.start + 0.35, easeOut), ramp(t, ev.landB.start - 0.05, ev.landB.start + 0.35, easeOut)]
  const level = ramp(t, ev.landB.start, ev.landB.start + 0.45, easeOut) // holds through 'Nearly equal'
  const [subMain, subDetail] = chart.sub.split(': ')
  const yTop = y(TABLE7[0].gen)
  const P = TABLE7.map((r, i) => ({ x: x(r.demos), y: yTop + (y(r.gen) - yTop) * fall[i] }))
  const desc: React.CSSProperties = { fontFamily: FONT, fontSize: 27, fontWeight: 460, fontStretch: '85%', fill: palette.muted }
  const num: React.CSSProperties = { fontFamily: FONT, fontSize: 56, fontWeight: 640, fill: palette.ink }
  const ring = (cx: number, cy: number, lit: number, kept: number) =>
    Array.from({ length: 52 }, (_, i) => {
      const a = -Math.PI / 2 + (i / 52) * Math.PI * 2
      const on = i < Math.round(52 * kept)
      const show = i / 52 < lit
      return <line key={i} x1={cx + 15 * Math.cos(a)} y1={cy + 15 * Math.sin(a)} x2={cx + 23 * Math.cos(a)} y2={cy + 23 * Math.sin(a)} stroke={on ? palette.ink : '#3A4560'} strokeWidth={1.7} opacity={show ? 1 : 0} />
    })
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o }}>
      <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, fontSize: 36, fontWeight: 540, fontStretch: '80%', color: palette.ink }}>{chart.head}</div>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        <defs>
          <filter id="glow" filterUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="soft" filterUnits="userSpaceOnUse" x={0} y={0} width={1080} height={1920}>
            <feGaussianBlur stdDeviation="9" />
          </filter>
          <linearGradient id="loss" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={GOLD} stopOpacity={0.04} />
            <stop offset="1" stopColor={GOLD} stopOpacity={0.32} />
          </linearGradient>
        </defs>
        <g opacity={axes}>
          <text x={SAFE.left} y={STAGE.top + 100} style={{ ...desc, fontSize: 32, fontWeight: 560, fill: GOLD }}>
            {subMain}
          </text>
          <text x={SAFE.left} y={STAGE.top + 140} style={desc}>
            {subDetail ? subDetail[0].toUpperCase() + subDetail.slice(1) : ''}
          </text>
        </g>
        {[0, 0.25, 0.5, 0.75].map((v) => (
          <line key={v} x1={X0} x2={X0 + (X1 - X0) * axes} y1={y(v)} y2={y(v)} stroke={palette.hairline} strokeWidth={v === 0 ? 2 : 1.2} />
        ))}
        <line x1={X0} x2={X0} y1={Y0} y2={Y0 - (Y0 - Y1) * axes} stroke={palette.hairline} strokeWidth={2} />
        <g opacity={axes}>
          <text x={X0 - 16} y={y(1) + 9} textAnchor="end" style={desc}>
            100%
          </text>
          <text x={X0 - 16} y={y(0) + 9} textAnchor="end" style={desc}>
            0
          </text>
          <text x={X0} y={Y0 + 62} textAnchor="middle" style={desc}>
            0
          </text>
          <text x={X1} y={Y0 + 62} textAnchor="middle" style={desc}>
            100%
          </text>
          <text x={(X0 + X1) / 2} y={Y0 + 62} textAnchor="middle" style={{ ...desc, fill: palette.field }}>
            Share of demos kept
          </text>
        </g>
        {/* the demos each cut kept, as bars like the demos meter */}
        <line x1={X0} x2={X0 + (P[1].x - X0) * keptA} y1={Y0 + 14} y2={Y0 + 14} stroke={palette.field} strokeWidth={5} filter="url(#glow)" />
        <line x1={X0} x2={X0 + (P[2].x - X0) * keptB} y1={Y0 + 26} y2={Y0 + 26} stroke={palette.field} strokeWidth={5} filter="url(#glow)" opacity={0.9} />
        {/* the full-data level */}
        <line x1={X1} x2={X1 - (X1 - X0) * refLine} y1={yTop} y2={yTop} stroke={GOLD} strokeWidth={1.5} strokeDasharray="3 7" opacity={0.7} />
        {/* what each cut lost, hanging from that level */}
        {[1, 2].map((i) =>
          fall[i] > 0 ? (
            <g key={i}>
              <rect x={P[i].x - 13} y={yTop} width={26} height={Math.max(0, P[i].y - yTop)} fill="url(#loss)" />
              <line x1={P[i].x} x2={P[i].x} y1={yTop} y2={P[i].y} stroke={GOLD} strokeWidth={2.6} filter="url(#glow)" />
            </g>
          ) : null,
        )}
        {/* the level the two cuts share */}
        {level > 0 && <line x1={P[1].x} x2={P[1].x + (P[2].x - P[1].x) * level} y1={(P[1].y + P[2].y) / 2} y2={(P[1].y + P[2].y) / 2} stroke={GOLD} strokeWidth={22} opacity={0.12 * level} />}
        {level > 0 && <line x1={P[1].x} x2={P[1].x + (P[2].x - P[1].x) * level} y1={(P[1].y + P[2].y) / 2} y2={(P[1].y + P[2].y) / 2} stroke={GOLD} strokeWidth={1.2} strokeDasharray="6 6" opacity={0.7 * level} />}
        {/* nodes: gold for generalization, ringed by one tick per task kept */}
        {[0, 1, 2].map((i) =>
          (i === 0 ? fullIn : fall[i]) > 0 ? (
            <g key={i} opacity={i === 0 ? fullIn : 1}>
              <circle cx={P[i].x} cy={P[i].y} r={18} fill={GOLD} opacity={0.22} filter="url(#soft)" />
              <circle cx={P[i].x} cy={P[i].y} r={7} fill={GOLD} filter="url(#glow)" />
              {ring(P[i].x, P[i].y, land[i], TABLE7[i].tasks)}
            </g>
          ) : null,
        )}
        {/* values and what each cut kept */}
        <g opacity={fullIn}>
          <text x={X1 + 24} y={yTop - 40} textAnchor="end" style={num}>
            {chart.rows[0].display}
          </text>
          <text x={X1 + 24} y={yTop - 98} textAnchor="end" style={desc}>
            {chart.rows[0].label}
          </text>
        </g>
        {[1, 2].map((i) => (
          <g key={i} opacity={land[i]}>
            <text x={P[i].x} y={y(TABLE7[i].gen) + 72} textAnchor="middle" style={num}>
              {chart.rows[i].display}
            </text>
            {chart.rows[i].label.split(', ').map((s, j) => (
              <text key={j} x={P[i].x} y={y(TABLE7[i].gen) + 110 + 30 * j} textAnchor="middle" style={desc}>
                {s}
              </text>
            ))}
          </g>
        ))}
        {/* every test in the composite, and trained tasks, under each cut's column: the tie is not test by test */}
        <line x1={SAFE.left} x2={SAFE.right} y1={Y0 + 88} y2={Y0 + 88} stroke={palette.hairline} strokeWidth={1.2} opacity={land[1]} />
        {TESTS.map((r, k) => (
          <g key={r.key}>
            <text x={SAFE.left} y={Y0 + 128 + 40 * k} style={desc} opacity={land[1]}>
              {`${r.name}, from ${Math.round(TABLE7[0][r.key] * 100)}%`}
            </text>
            {[1, 2].map((i) => (
              <text key={i} x={P[i].x} y={Y0 + 128 + 40 * k} textAnchor="middle" style={{ ...desc, fontSize: 30, fontWeight: 560 }} opacity={land[i]}>
                {`${Math.round(TABLE7[i][r.key] * 100)}%`}
              </text>
            ))}
          </g>
        ))}
      </svg>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 66, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Breadth beats bulk.
  </div>
)

export default Reel
