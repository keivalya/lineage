/**
 * GL pieces for the Decision Transformer reel.
 *   RunField  every run of the dataset in ONE static line buffer (about 100k segments, built once);
 *             a vertex shader projects it with the reel's camera and animates it from uniforms:
 *             height (return-to-go), colour (gold for runs that earned the reward), the value light
 *             creeping back from the door, the highlighted run
 *   Lines     a small per-frame segment buffer (rooms, glyphs), positions already in screen units
 *   Sprites   soft round points (walkers, beads), positions in screen units
 * All draw additively, so light adds where threads cross.
 */
import React, { useLayoutEffect, useMemo } from 'react'
import * as THREE from 'three'
import { type Cam, basis, CELL, LIFT, type Rgb, type Run, roomStarts, runLength, runVertex, type V3 } from './geometry'

// ----- RunField ------------------------------------------------------------------------------------------
export type FieldState = {
  cam: Cam
  lift: number // 0 everything on the floor, 1 successful runs at return-to-go height
  floor: number // intensity of runs without reward
  gold: number // intensity of the runs that earned the reward
  goldMix: number // 0 drawn like the others, 1 gold
  conn: number // intensity of the room-to-room joins
  td: { front: number; amount: number } // value light: steps back from the door it has reached
  hi: { run: number; amount: number; head: number } // one run brightened up to step `head`
  alpha: number
}

const VS = /* glsl */ `
attribute vec4 aInfo;   // success, step from start, steps to the end, per-run random
attribute vec3 aMeta;   // height factor, kind (0 run, 1 join, 2 drop at the door), run index
attribute float aLocal; // steps since the agent was placed in this room (entries are where every run starts)
uniform vec3 uEye; uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUp;
uniform float uF; uniform vec2 uShift;
uniform float uLift; uniform float uLiftH;
uniform vec3 uLav; uniform vec3 uGold; uniform vec3 uCyan; uniform vec3 uWhite;
uniform float uFloorK; uniform float uGoldK; uniform float uGoldMix; uniform float uConnK;
uniform float uTdFront; uniform float uTdAmt;
uniform float uHiRun; uniform float uHiAmt; uniform float uHiHead;
uniform float uAlpha;
varying vec3 vColor;
void main() {
  float succ = aInfo.x;
  float kind = aMeta.y;
  float h = aMeta.x * uLift * uLiftH;
  vec3 p = vec3(position.x, h, position.z);
  vec3 d = p - uEye;
  float z = max(0.05, dot(d, uFwd));
  vec2 s = vec2(uF * dot(d, uRight) / z, uF * dot(d, uUp) / z) + uShift;
  gl_Position = vec4(s.x * 120.0 / 540.0, s.y * 120.0 / 960.0, 0.0, 1.0);

  float vary = 0.75 + 0.5 * aInfo.w;
  float join = step(0.5, kind) * (1.0 - step(1.5, kind));
  float drop = step(1.5, kind);
  vec3 base = uLav * uFloorK * vary * mix(1.0, uConnK, join);
  vec3 gold = mix(uLav * uFloorK * vary, uGold * uGoldK, uGoldMix) * mix(1.0, 0.55, join);
  vec3 c = mix(base, gold, succ);
  c *= mix(0.3, 1.0, smoothstep(0.0, 7.0, aLocal)); // every run starts at the entry; keep it from flaring
  c *= 1.0 - drop * (1.0 - uGoldMix * uLift); // the drop to 0 exists only while lifted

  // the value light: one step per update back from the door, dimmer at every step (problem beat)
  float back = aInfo.z;
  float reached = step(back, uTdFront);
  float fade = pow(0.925, back);
  float front = exp(-pow((uTdFront - back) * 0.9, 2.0));
  c += succ * uCyan * uTdAmt * reached * (0.55 * fade + 1.1 * front * fade);

  // the highlighted run, lit up to its head
  float isHi = 1.0 - step(0.5, abs(aMeta.z - uHiRun));
  float lit = smoothstep(uHiHead + 1.0, uHiHead - 1.0, aInfo.y);
  c += isHi * uHiAmt * (0.25 + 1.6 * lit) * mix(uGold, uWhite, 0.55);

  vColor = c * uAlpha;
}`

const FS = /* glsl */ `
varying vec3 vColor;
void main() { gl_FragColor = vec4(vColor, 1.0); }`

/** Build the static buffers for every run: floor positions plus per-vertex info. */
function buildField(runs: Run[]) {
  const pos: number[] = []
  const info: number[] = []
  const meta: number[] = []
  const local: number[] = []
  runs.forEach((run, ri) => {
    const succ = run.success ? 1 : 0
    const len = runLength(run)
    const starts = roomStarts(run)
    const rand = ((ri * 2654435761) >>> 0) / 4294967296
    const seg = (a: V3, b: V3, sa: number, sb: number, kind: number, ha = succ, hb = succ, la = 99, lb = 99) => {
      pos.push(a[0], 0, a[2], b[0], 0, b[2])
      local.push(la, lb)
      info.push(succ, sa, len - sa, rand, succ, sb, len - sb, rand)
      meta.push(ha, kind, ri, hb, kind, ri)
    }
    for (let k = 0; k < 3; k++) {
      const cells = run.rooms[k]
      for (let i = 0; i < cells.length - 1; i++) seg(runVertex(run, k, i), runVertex(run, k, i + 1), starts[k] + i, starts[k] + i + 1, 0, succ, succ, i, i + 1)
      if (k < 2) {
        const sEnd = starts[k] + cells.length - 1
        seg(runVertex(run, k, cells.length - 1), runVertex(run, k + 1, 0), sEnd, starts[k + 1], 1)
      }
    }
    if (run.success) {
      const door = runVertex(run, 2, run.rooms[2].length - 1)
      seg(door, door, len, len, 2, 1, 0) // the fall from 1 to 0 when the reward arrives
    }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('aInfo', new THREE.BufferAttribute(new Float32Array(info), 4))
  g.setAttribute('aMeta', new THREE.BufferAttribute(new Float32Array(meta), 3))
  g.setAttribute('aLocal', new THREE.BufferAttribute(new Float32Array(local), 1))
  return g
}

const v3 = (v: V3) => new THREE.Vector3(v[0], v[1], v[2])

export const RunField: React.FC<{ runs: Run[]; state: FieldState; colors: { lav: Rgb; gold: Rgb; cyan: Rgb; white: Rgb } }> = ({ runs, state, colors }) => {
  const geometry = useMemo(() => buildField(runs), [runs])
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uEye: { value: new THREE.Vector3() }, uFwd: { value: new THREE.Vector3() }, uRight: { value: new THREE.Vector3() }, uUp: { value: new THREE.Vector3() },
          uF: { value: 1 }, uShift: { value: new THREE.Vector2() },
          uLift: { value: 0 }, uLiftH: { value: LIFT },
          uLav: { value: new THREE.Vector3() }, uGold: { value: new THREE.Vector3() }, uCyan: { value: new THREE.Vector3() }, uWhite: { value: new THREE.Vector3() },
          uFloorK: { value: 0 }, uGoldK: { value: 0 }, uGoldMix: { value: 0 }, uConnK: { value: 0 },
          uTdFront: { value: -1 }, uTdAmt: { value: 0 },
          uHiRun: { value: -1 }, uHiAmt: { value: 0 }, uHiHead: { value: 0 },
          uAlpha: { value: 1 },
        },
      }),
    [],
  )
  useLayoutEffect(() => {
    const b = basis(state.cam)
    const u = material.uniforms
    u.uEye.value = v3(b.eye)
    u.uFwd.value = v3(b.fwd)
    u.uRight.value = v3(b.right)
    u.uUp.value = v3(b.up)
    u.uF.value = b.f
    u.uShift.value = new THREE.Vector2(b.shift[0], b.shift[1])
    u.uLift.value = state.lift
    u.uLav.value = v3(colors.lav)
    u.uGold.value = v3(colors.gold)
    u.uCyan.value = v3(colors.cyan)
    u.uWhite.value = v3(colors.white)
    u.uFloorK.value = state.floor
    u.uGoldK.value = state.gold
    u.uGoldMix.value = state.goldMix
    u.uConnK.value = state.conn
    u.uTdFront.value = state.td.front
    u.uTdAmt.value = state.td.amount
    u.uHiRun.value = state.hi.run
    u.uHiAmt.value = state.hi.amount
    u.uHiHead.value = state.hi.head
    u.uAlpha.value = state.alpha
  })
  useLayoutEffect(() => () => {
    geometry.dispose()
    material.dispose()
  }, [geometry, material])
  return <lineSegments geometry={geometry} material={material} frustumCulled={false} />
}

// ----- per-frame segments and points (screen units) ---------------------------------------------------------
type P3 = [number, number, number]

export class SegBuf {
  pos: Float32Array
  col: Float32Array
  n = 0
  constructor(public cap = 4000) {
    this.pos = new Float32Array(cap * 6)
    this.col = new Float32Array(cap * 6)
  }
  seg(a: P3, b: P3, ca: Rgb, cb: Rgb = ca) {
    if (this.n >= this.cap) return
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

export class PtBuf {
  pos: Float32Array
  col: Float32Array
  size: Float32Array
  n = 0
  constructor(public cap = 2000) {
    this.pos = new Float32Array(cap * 3)
    this.col = new Float32Array(cap * 3)
    this.size = new Float32Array(cap)
  }
  add(p: P3, c: Rgb, s: number) {
    if (this.n >= this.cap || (c[0] + c[1] + c[2] <= 0.003)) return
    this.pos.set(p, this.n * 3)
    this.col.set(c, this.n * 3)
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

export const CELL_SIZE = CELL
