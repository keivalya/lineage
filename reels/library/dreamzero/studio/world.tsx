/**
 * The DreamZero world, drawn from one plain state so the reel and the styleframes show the same
 * thing: a tower of time. Each picture of the table lies flat at its moment and height is time, so
 * the prediction is a block of space and time and a gripper's path through it is a worldline.
 *   present    the current camera picture: solid fine lines on dark glass at height 0
 *   dream      one chunk of prediction above the present: 8 frames (pink, one per video frame at
 *              5 per second) and 48 actions per arm (orange beads at 30 Hz on two worldlines), all
 *              condensing from one noise under one shared noise level (c4 to c9). Every sixth bead
 *              lies in a frame's plane, so each frame is pierced where its gripper is drawn.
 *   forest     bundles of lavender worldlines behind the tower: motion of the kind a video model
 *              learns from web video (c3); drawn, not data
 *   habit      the baseline's reach and grasp: a slate dashed path on the present (c14)
 * Height is relative to the present: as the robot executes, the dream descends into the present,
 * and each predicted frame that reaches it is replaced by the real picture (c10). Reel.tsx animates
 * the state; styleframes.tsx poses it.
 */
import { hex, palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { ACTIONS, CHUNK_S, FRAMES, HALF, type Kind, type P2, type Pose, type Proj, RISE, type Stroke, type Task, type V2, type V3, clamp01, habitAt, hash, movingStrokes, onSheet, projector, resample, rng, sheetCorners, stillStrokes, taskAt, tauAt } from './geometry'
import { Ink, InkLayer, mixc, Occluder, type Rgb } from './gl'

export const VIDEO = '#FFB3DF' // site --rep-video-stroke: predicted frames
export const COL = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  coral: hex(palette.object),
  noise: hex(palette.noise),
  flow: hex(palette.flow), // actions, flow-matched (site --rep-flow-stroke)
  video: hex(VIDEO),
  slate: hex('#7D8AA6'),
}

/** A chunk of prediction: it starts at task time `at` (seconds) and spans 1.6 s. */
export type Dream = {
  at: number
  denoise: number // 0 pure noise .. 1 clean, in 16 discrete steps; one level for frames and actions
  k: number
  lit?: number // extra light on the worldlines
  shimmer?: number // a travelling twinkle along the beads
}
export type WorldState = {
  t: number // reel seconds (shimmer phase)
  now: number // the present, task seconds since the opening picture
  present: { k: number; habit?: number; flash?: number; tau?: number } | null // tau overrides the task state
  dreams: Dream[]
  forest: { k: number; rise: number; pulse: number } | null
  dial: number // visibility of the noise-level dial (it shows the newest dream's level)
  vla: number // visibility of the baseline's dashed path
  pose: Pose
  gain: number
}

// ----- caches ------------------------------------------------------------------------------------
type Sampled = { kind: Kind; pts: V2[] }
const sampleCache = new Map<string, Sampled[]>()
function sampledMoving(tau: number): Sampled[] {
  const key = tau.toFixed(4)
  let s = sampleCache.get(key)
  if (!s) {
    s = movingStrokes(taskAt(tau)).map((st) => ({ kind: st.kind, pts: resample(st.pts, 0.028, st.closed) }))
    if (sampleCache.size > 600) sampleCache.clear()
    sampleCache.set(key, s)
  }
  return s
}
const STILL = stillStrokes(taskAt(0)) // [0] is the sole

// ----- the forest: bundles of worldlines, each bundle one moving thing ---------------------------
type Strand = { pts: V3[]; k: number; c: Rgb; lag: number }
const FOREST: Strand[] = (() => {
  const r = rng(2602)
  const out: Strand[] = []
  for (let b = 0; b < 96; b++) {
    // one moving thing: a short braid of worldlines somewhere around and behind the tower
    let x0 = (r() * 2 - 1) * 13
    const z0 = -2 - r() * 22
    if (Math.abs(x0) < 2.6 && z0 > -7) x0 = Math.sign(x0 || 1) * (2.6 + r() * 2)
    const kind = b % 3 // 0 turning, 1 swaying, 2 orbiting
    const rad = 0.1 + r() * 0.26
    const A = 0.25 + r() * 0.8
    const w = 0.5 + r() * 0.9
    const ph = r() * 6.28
    const n = 5 + Math.floor(r() * 3)
    const len = 3.5 + r() * 5
    const y0 = -5 + r() * 13 - len / 2
    const depth = clamp01((z0 + 24) / 22) // 1 near, 0 far
    const tint = mixc(COL.noise, COL.video, 0.1 + 0.55 * r())
    const lag = r()
    for (let s = 0; s < n; s++) {
      const a0 = (2 * Math.PI * s) / n
      const pts: V3[] = []
      for (let j = 0; j <= 24; j++) {
        const y = y0 + (j / 24) * len
        let cx = x0
        let cz = z0
        let spin = a0
        if (kind === 0) spin = a0 + w * 1.7 * y
        else if (kind === 1) {
          cx = x0 + A * Math.sin(w * y + ph)
          spin = a0 + 0.3 * y
        } else {
          cx = x0 + A * 0.7 * Math.cos(w * y + ph)
          cz = z0 + A * 0.7 * Math.sin(w * y + ph)
        }
        pts.push([cx + rad * Math.cos(spin), y, cz + rad * 0.8 * Math.sin(spin)])
      }
      out.push({ pts, k: (0.07 + 0.16 * depth * depth) * (0.75 + 0.25 * r()), c: tint, lag })
    }
  }
  return out
})()

const KIND_COL: Record<Kind, { c: Rgb; k: number }> = {
  shoe: { c: mixc(COL.ink, COL.muted, 0.45), k: 0.5 },
  lace: { c: COL.coral, k: 0.75 },
  bow: { c: COL.coral, k: 1.05 },
  grip: { c: COL.ink, k: 1.0 },
  arm: { c: mixc(COL.ink, COL.muted, 0.35), k: 0.5 },
}

// a soft, roughly Gaussian offset per id and denoising step (deterministic)
function jitter(id: number, step: number, axis: number) {
  const a = hash(id, axis * 13.1 + 0.5, Math.floor(step * 16))
  const b = hash(id, axis * 7.7 + 2.1, Math.floor(step * 16))
  return (a + b - 1) * 1.6
}

/** Smooth noise along a stroke: a few sine waves whose phases are redrawn at every denoising step. */
function wobble(id: number, i: number, step: number, axis: number) {
  const k = Math.floor(step * 16)
  let v = 0
  for (let h = 0; h < 3; h++) {
    const f = 0.06 + 0.14 * hash(id, axis * 3.1 + h, k)
    v += Math.sin(i * f * (h + 1) * 2.1 + 6.283 * hash(id, axis * 5.3 + h * 1.7, k + 0.5)) / (h + 1)
  }
  return v * 0.75 + 0.5 * (hash(id + i, axis * 9.7, k) - 0.5)
}

export const sheetY = (sec: number, now: number) => (sec - now) * RISE
/** Discrete denoising level: 16 steps, as in the naive schedule (§3.2.1). */
export const stepOf = (denoise: number) => Math.floor(clamp01(denoise) * 16 + 1e-6) / 16

/** Everything the world draws this frame, as three layers: back light, dark glass, front light. */
export function buildWorld(s: WorldState) {
  const P: Proj = projector(s.pose)
  const back = new Ink(s.gain)
  const front = new Ink(s.gain)
  const glass: P2[][] = []

  if (s.forest && s.forest.k > 0.003) drawForest(back, P, s.forest)

  if (s.present && s.present.k > 0.003) {
    const base = taskAt(s.present.tau ?? tauAt(s.now))
    const task = s.present.habit !== undefined ? habitAt(base, s.present.habit) : base
    glass.push(sheetCorners(0, 1.06).map(P.px))
    drawPresent(front, P, task, s.present.k, s.present.flash ?? 0)
    if (s.vla > 0.003) {
      // the baseline's path: straight from the right gripper to the shoe's side
      const a = P.px(onSheet(base.gR, 0.002))
      const b = P.px(onSheet([0.3, 0.14], 0.002))
      front.dashedStroke(a, b, COL.slate, 0.9 * s.vla, 3.2, 14, 10)
      front.point(b, 13, COL.slate, 1.0 * s.vla)
    }
  }

  for (const d of s.dreams) drawDream(front, back, P, d, s)
  return { back, front, glass, P }
}

function drawForest(ink: Ink, P: Proj, f: { k: number; rise: number; pulse: number }) {
  // braids light from the floor up as `rise` goes 0 -> 1 (world height -6 .. 10); `pulse` sends a
  // soft band of light up through them while the model denoises
  const yLit = -6 + 17 * f.rise
  const yPulse = -6 + 17 * f.pulse
  for (let i = 0; i < FOREST.length; i++) {
    const st = FOREST[i]
    const pts = st.pts.map(P.px)
    const n = pts.length - 1
    for (let j = 0; j < n; j++) {
      const u = j / n
      const y = st.pts[j][1]
      const lit = clamp01((yLit - y - st.lag * 1.5) / 1.5)
      if (lit <= 0) continue
      const wave = f.pulse > 0 ? 1 + 1.2 * Math.exp(-(((y - yPulse) / 1.4) ** 2)) : 1
      const taper = Math.sin(Math.PI * u) ** 0.8
      ink.line(pts[j], pts[j + 1], st.c, f.k * st.k * lit * taper * wave)
    }
  }
}

/** The present: the real picture at height 0, solid line art and camera-frame corners. The baseline's
 * grasp lifts the shoe (and the right gripper) off the table; its outline stays on the table. */
function drawPresent(ink: Ink, P: Proj, task: Task, k: number, flash: number) {
  const lift = task.lift
  for (const st of [...stillStrokes(task), ...movingStrokes(task)]) {
    const style = KIND_COL[st.kind]
    const up = st.kind === 'shoe' || st.kind === 'lace' || st.kind === 'bow' || st.side === 'R' ? lift : 0
    ink.poly(st.pts.map((uv) => P.px(onSheet(uv, up))), style.c, style.k * k, st.closed)
  }
  if (lift > 0.005) ink.poly(STILL[0].pts.map((uv) => P.px(onSheet(uv, 0))), COL.muted, 0.22 * k * clamp01(lift / 0.15), true)
  const cs = sheetCorners(0).map(P.px)
  const bc = mixc(COL.ink, COL.video, 0.6 * flash)
  for (let e = 0; e < 4; e++) ink.line(cs[e], cs[(e + 1) % 4], bc, (0.28 + 0.7 * flash) * k)
  const px = (uv: V2) => P.px(onSheet(uv, 0))
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const o = px([sx * 1.06, sy * 1.06])
    ink.stroke([px([sx * 0.84, sy * 1.06]), o, px([sx * 1.06, sy * 0.84])], 2.4, () => (0.85 + 0.6 * flash) * k, () => mixc(COL.ink, COL.video, 0.5 * flash))
  }
}

/** A dream: frames as pink line art, actions as orange beads on worldlines, both from one noise. */
function drawDream(front: Ink, back: Ink, P: Proj, d: Dream, s: WorldState) {
  if (d.k <= 0.003) return
  const step = stepOf(d.denoise)
  const clean = Math.pow(step, 0.8)
  const sig = 0.32 * Math.pow(1 - step, 1.2)
  const sh = d.shimmer ?? 0
  const lit = d.lit ?? 0
  const top = d.at + CHUNK_S
  const frameCol = (base: Rgb) => mixc(COL.noise, base, clean)

  // frames: one per raw video frame (5 per second), 8 per chunk; a frame that has reached the
  // present has been replaced by the real picture and is not drawn
  for (let f = 1; f <= FRAMES; f++) {
    const sec = d.at + f * (CHUNK_S / FRAMES)
    if (sec <= s.now + 1e-6) continue
    const y = sheetY(sec, s.now)
    const isTop = f === FRAMES
    // a frame about to reach the present brightens a little, as if handing over
    const near = clamp01(1 - (sec - s.now) / 0.22)
    const fade = d.k * (isTop ? 1 : 0.6 + 0.25 * (f / FRAMES)) * (1 + 0.6 * near)
    const sampled = sampledMoving(tauAt(sec))
    let id = f * 10000 + Math.round(d.at * 10) * 100000
    for (const st of sampled) {
      if (st.kind === 'arm') continue
      const style = KIND_COL[st.kind]
      const c = frameCol(mixc(COL.video, style.c, st.kind === 'bow' ? 0.3 : 0))
      const kk = (st.kind === 'bow' ? 0.95 : 0.72) * fade * (0.18 + 0.82 * clean)
      // the noise is smooth along a stroke (a wobble, not a zigzag), and changes every step
      id += 97
      const pts = st.pts.map((uv, i) => {
        const q: V2 = [uv[0] + sig * wobble(id, i, step, 1), uv[1] + sig * wobble(id, i, step, 2)]
        return P.px(onSheet(q, y))
      })
      front.poly(pts, c, kk)
    }
    // the shoe does not move: drawn whole on the chunk's last frame only, so the stack stays legible
    for (const st of isTop ? STILL : []) {
      const style = KIND_COL[st.kind]
      const pts = st.pts.map((uv, i) => P.px(onSheet([uv[0] + sig * 0.7 * wobble(f * 333 + 11, i * 0.3, step, 6), uv[1] + sig * 0.7 * wobble(f * 333 + 11, i * 0.3, step, 7)], y)))
      front.poly(pts, frameCol(COL.video), style.k * (isTop ? 0.62 : 0.2) * fade * (0.25 + 0.75 * clean), true)
    }
    // frame edges: dashed on the chunk's last frame, corner marks on the others
    const bc = frameCol(COL.video)
    if (isTop) {
      const cs = sheetCorners(y).map(P.px)
      for (let e = 0; e < 4; e++) front.dashed(cs[e], cs[(e + 1) % 4], bc, 0.6 * fade, 10, 7)
    } else {
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const o = P.px(onSheet([u, v], y))
        front.line(o, P.px(onSheet([u * 0.9, v], y)), bc, 0.4 * fade)
        front.line(o, P.px(onSheet([u, v * 0.9], y)), bc, 0.4 * fade)
      }
    }
  }
  // slab edges: the block of predicted time
  const y0 = sheetY(Math.max(d.at, s.now), s.now)
  const y1 = sheetY(top, s.now)
  if (y1 > y0 + 0.01) {
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
      back.dashed(P.px(onSheet([u, v], y0)), P.px(onSheet([u, v], y1)), frameCol(COL.video), 0.24 * d.k, 4, 9)
    }
  }
  // loose noise in the slab, thinning step by step
  const left = Math.pow(1 - step, 1.15)
  if (left > 0.01) {
    for (let i = 0; i < 1100; i++) {
      const sec = d.at + hash(i, 9.1) * CHUNK_S
      if (sec <= s.now) continue
      const uv: V2 = [hash(i, 3.3, step * 16) * 2.1 - 1.05, hash(i, 7.1, step * 16) * 2.1 - 1.05]
      back.point(P.px(onSheet(uv, sheetY(sec, s.now))), 3.4, COL.noise, 0.55 * d.k * left)
    }
  }
  // actions: 48 per arm, one bead per step at 30 Hz, on the gripper's worldline
  for (const arm of [0, 1]) {
    const pts: P2[] = []
    for (let j = 0; j <= ACTIONS; j++) {
      const sec = d.at + (j * CHUNK_S) / ACTIONS
      if (sec < s.now - 1e-6) continue // executed: below the present, under its glass
      const task = taskAt(tauAt(sec))
      const g = arm === 0 ? task.gL : task.gR
      const y = sheetY(sec, s.now)
      const id = arm * 1000 + j + Math.round(d.at * 100) * 7
      const w = onSheet(g, y)
      // smooth along the worldline (it straightens as it settles), with a little per-bead scatter
      const sm = (ax: number) => 0.8 * wobble(arm * 50 + Math.round(d.at * 10), j * 0.9, step, ax) + 0.45 * jitter(id, step, ax)
      const noisy: V3 = [w[0] + sig * 2.3 * sm(3), w[1] + sig * 1.7 * sm(4), w[2] + sig * 2.3 * sm(5)]
      const p = P.px(noisy)
      pts.push(p)
      if (j === 0) continue
      const onFrame = j % 6 === 0 // this action's moment is a video frame's moment
      const tw = sh > 0 ? 1 + sh * 0.9 * Math.max(0, Math.sin(s.t * 8 - j * 0.42 + arm * 1.7)) ** 4 : 1
      const c = mixc(COL.noise, COL.flow, clean)
      const size = (onFrame ? 9 : 6.2) + 2.2 * lit
      front.point(p, size, c, (0.5 + 0.42 * clean + 0.4 * lit + (onFrame ? 0.15 * clean : 0)) * d.k * tw)
    }
    // the thread between beads appears only once the beads have nearly settled
    const thread = clamp01((clean - 0.6) / 0.4) ** 2
    if (pts.length > 1 && thread > 0.01) {
      front.stroke(pts, 2.2 + 1.3 * lit, (u) => (0.74 * thread + 0.45 * lit) * d.k * (0.65 + 0.35 * u), () => COL.flow)
    }
  }
  // the noise-level dial beside the slab: one level for frames and actions
  if (s.dial > 0.003 && d === s.dreams[s.dreams.length - 1]) {
    const c = P.px(onSheet([1.32, -0.95], (y0 + y1) / 2))
    const R = 26
    const k = s.dial * d.k
    const ring: P2[] = Array.from({ length: 49 }, (_, i) => [c[0] + R * Math.sin((2 * Math.PI * i) / 48), c[1] - R * Math.cos((2 * Math.PI * i) / 48)])
    front.poly(ring, COL.muted, 0.45 * k)
    const arc: P2[] = []
    for (let i = 0; i <= Math.round(48 * step); i++) arc.push([c[0] + R * Math.sin((2 * Math.PI * i) / 48), c[1] - R * Math.cos((2 * Math.PI * i) / 48)])
    if (arc.length > 1) front.stroke(arc, 4, () => 0.95 * k, (u) => mixc(COL.noise, mixc(COL.video, COL.flow, 0.5), u * step))
    for (let i = 0; i < 16; i++) {
      const a = (2 * Math.PI * i) / 16
      front.line([c[0] + (R + 6) * Math.sin(a), c[1] - (R + 6) * Math.cos(a)], [c[0] + (R + 11) * Math.sin(a), c[1] - (R + 11) * Math.cos(a)], COL.muted, (i / 16 < step - 1e-6 ? 0.75 : 0.22) * k)
    }
  }
}

/** The world on the shared FlatStage: back light, dark glass under the present, front light. */
export const WorldStage: React.FC<{ state: WorldState; bloom?: number }> = ({ state, bloom = 1.0 }) => {
  const w = buildWorld(state)
  return (
    <FlatStage bloom={bloom} threshold={0.2}>
      <InkLayer ink={w.back} base={1} />
      <Occluder polys={w.glass} color={palette.ground} opacity={0.92 * clamp01(state.present?.k ?? 0)} base={4} />
      <InkLayer ink={w.front} base={5} />
    </FlatStage>
  )
}

/** Screen position of a world point for overlays (labels, time ticks). */
export const screenOf = (pose: Pose, p: V3): P2 => projector(pose).px(p)
export { HALF }
