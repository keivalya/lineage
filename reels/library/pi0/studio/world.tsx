/**
 * The π0 world, drawn from a plain state object: the language model's stack and the action expert's
 * stack with their attention threads, the chunk band (noise, flow threads, curves, tokens, playhead),
 * the fan from the expert's action tokens to the band, and the two arms over the shirt. Reel.tsx
 * animates the state; styleframes.tsx poses it. One renderer for every frame and every styleframe.
 */
import { hex, palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import React from 'react'
import { CameraRig, DynPoints, DynSegments, Glow, type GlowSpec, mixc, Pts, type Rgb, Segs } from './gl'
import {
  BAND, bandPoint, clamp, DIMS, EXPERT, EXPERT_TOKENS, fk, H, hash, type Joints, LANE_H, laneY, LAYERS, lerp, lerp3, plateY, type Pose, projector,
  shirtOutline, shirtSeams, slotX, STACK, STEPS, TABLE, TARGET, type V3, VLM, VLM_TOKENS,
} from './geometry'

export const COL = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  coral: hex(palette.object),
  flow: hex(palette.flow), // π0's action family on the site: flow matching
  noise: hex(palette.noise),
  tokens: hex(palette.tokens), // discrete tokens (problem beat)
  slate: hex('#3A4763'),
}
const HOT: Rgb = mixc(COL.flow, COL.ink, 0.45)
const PLATE: Rgb = mixc(COL.ink, COL.muted, 0.5)

export type WorldState = {
  t: number
  // the language model's stack
  vlm: number // visibility
  vlmLit: number // cached glow after its single pass
  vlmWave: number // -1 none, else 0..1: the single pass climbing the stack
  // the action expert's stack
  expert: number // visibility
  build: number // 0..1 plates assembled, bottom up
  pulse: number // -1 none, else 0..1: one forward pass climbing the expert
  threads: number // attention threads, expert reading the language model
  read: number // brightness of the current read (flashes with each pulse)
  actTokens: number // the fifty action tokens at the expert's base
  fan: number // lines from the action tokens to the band's slots
  fanPulse: number // -1 none, else 0..1: the step travelling down the fan
  // the band
  lanes: number
  flow: { states: number[][][]; k: number } | null // k continuous 0..STEPS
  next: { states: number[][][]; k: number; fog: number } | null // a second layer that fades in (the next chunk)
  fog: number // overall brightness of noise and points
  depth: number // flow time drawn as depth behind the band (world units), 0 = flat
  trails: number // straight flow threads with beads
  curves: number // extra brightness of the resolved curves
  tokens: number // problem beat: number of tokens placed (continuous)
  tokenK: number // their brightness
  bins: number // the bin ladder
  slots: number // a faint mark at every one of the chunk's 700 slots (problem beat)
  playhead: number // -1 none, else slot index (continuous)
  // the body
  body: number
  arms: Joints[]
}

export const REST: Omit<WorldState, 't' | 'arms'> = {
  vlm: 1, vlmLit: 0, vlmWave: -1,
  expert: 1, build: 1, pulse: -1, threads: 0, read: 0, actTokens: 0, fan: 0, fanPulse: -1,
  lanes: 1, flow: null, next: null, fog: 1, depth: 0, trails: 0, curves: 0, tokens: 0, tokenK: 1, bins: 0, slots: 0, playhead: -1,
  body: 1,
}

/** Nothing in the world draws into the caption band (CAPTION.top 1346) or behind the header. */
export const KEEP = { top0: 352, top1: 420, bottom1: 1235, bottom0: 1300 }
export function screenFade(pose: Pose) {
  const proj = projector(pose)
  return (p: V3) => {
    const y = proj(p)[1]
    if (y >= KEEP.bottom0 || y <= KEEP.top0) return 0
    if (y > KEEP.bottom1) return (KEEP.bottom0 - y) / (KEEP.bottom0 - KEEP.bottom1)
    if (y < KEEP.top1) return (y - KEEP.top0) / (KEEP.top1 - KEEP.top0)
    return 1
  }
}

/** A straight line cut into short pieces, so the screen-space fade applies along its length. */
const cut = (a: V3, b: V3, n = 24): V3[] => Array.from({ length: n + 1 }, (_, i) => lerp3(a, b, i / n))
const closed = (pts: V3[], n = 6): V3[] => pts.flatMap((p, i) => cut(p, pts[(i + 1) % pts.length], n).slice(0, -1)).concat([pts[0]])

const quad = (a: V3, b: V3, lift: number, n: number): V3[] =>
  Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1)
    const m: V3 = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + lift, (a[2] + b[2]) / 2]
    const w0 = (1 - u) ** 2
    const w1 = 2 * u * (1 - u)
    const w2 = u * u
    return [w0 * a[0] + w1 * m[0] + w2 * b[0], w0 * a[1] + w1 * m[1] + w2 * b[1], w0 * a[2] + w1 * m[2] + w2 * b[2]] as V3
  })

/** Attention samples: at each layer, some action tokens each read two of the language model's tokens. */
const READS: { l: number; e: number; v: number }[] = (() => {
  const out: { l: number; e: number; v: number }[] = []
  for (let l = 0; l < LAYERS; l++)
    for (let e = 0; e < EXPERT_TOKENS.length; e += 2)
      for (let r = 0; r < 2; r++) out.push({ l, e, v: Math.floor(hash(l, e, r + 1) * VLM_TOKENS.length) })
  return out
})()

/** Quantise a lane value to the drawn bin ladder (8 bins over -1..1). */
export const BINS = 8
export const binOf = (v: number) => {
  const k = Math.min(BINS - 1, Math.max(0, Math.floor(((v + 1) / 2) * BINS)))
  return -1 + (2 * (k + 0.5)) / BINS
}

export function buildWorld(s: WorldState, pose: Pose) {
  const fade = screenFade(pose)
  const segs = new Segs(fade)
  const pts = new Pts(fade)
  const glows: GlowSpec[] = []
  const zf = STACK.z + STACK.depth / 2
  const zb = STACK.z - STACK.depth / 2

  // ---- the language model's stack: 18 plates, image and word tokens on each ----
  if (s.vlm > 0.003) {
    for (let l = 0; l < LAYERS; l++) {
      const y = plateY(l)
      const wave = s.vlmWave >= 0 ? Math.exp(-(((l / (LAYERS - 1) - s.vlmWave) / 0.09) ** 2)) : 0
      const k = s.vlm * (0.11 + 0.12 * s.vlmLit + 0.6 * wave)
      const c = mixc(PLATE, COL.ink, s.vlmLit * 0.6 + wave)
      segs.add([VLM.x0, y, zf], [VLM.x1, y, zf], c, k)
      segs.add([VLM.x0, y, zb], [VLM.x1, y, zb], c, k * 0.45)
      segs.add([VLM.x0, y, zb], [VLM.x0, y, zf], c, k * 0.6)
      segs.add([VLM.x1, y, zb], [VLM.x1, y, zf], c, k * 0.6)
      for (const tk of VLM_TOKENS) {
        const tc = tk.kind === 'word' ? COL.ink : mixc(COL.ink, COL.muted, 0.35)
        pts.add([tk.x, y, zf], 0.03, tc, s.vlm * (0.14 + 0.3 * s.vlmLit + 0.9 * wave))
      }
    }
    if (s.vlmLit > 0.01) glows.push({ at: [(VLM.x0 + VLM.x1) / 2, plateY(LAYERS / 2), STACK.z], k: 0.045 * s.vlmLit * s.vlm, w: 3.2, color: COL.ink })
  }

  // ---- the action expert's stack: half the width, assembled bottom up ----
  if (s.expert > 0.003) {
    for (let l = 0; l < LAYERS; l++) {
      const appear = clamp((s.build * (LAYERS + 3) - l) / 3)
      if (appear <= 0) continue
      const y = plateY(l) + (1 - appear) * 0.25
      const pulse = s.pulse >= 0 ? Math.exp(-(((l / (LAYERS - 1) - s.pulse) / 0.08) ** 2)) : 0
      const k = s.expert * appear * (0.2 + 0.85 * pulse)
      const c = mixc(mixc(COL.flow, COL.muted, 0.35), HOT, pulse)
      segs.add([EXPERT.x0, y, zf], [EXPERT.x1, y, zf], c, k)
      segs.add([EXPERT.x0, y, zb], [EXPERT.x1, y, zb], c, k * 0.45)
      segs.add([EXPERT.x0, y, zb], [EXPERT.x0, y, zf], c, k * 0.6)
      segs.add([EXPERT.x1, y, zb], [EXPERT.x1, y, zf], c, k * 0.6)
      for (const tk of EXPERT_TOKENS) {
        const tc = tk.kind === 'state' ? COL.ink : COL.flow
        pts.add([tk.x, y, zf], 0.024, tc, s.expert * appear * (0.16 + 0.8 * pulse))
      }
    }
    if (s.pulse >= 0) glows.push({ at: [(EXPERT.x0 + EXPERT.x1) / 2, plateY(s.pulse * (LAYERS - 1)), zf], k: 0.2 * s.expert, w: 1.3, color: COL.flow })
  }

  // ---- attention: the expert's tokens read the language model's tokens at every layer (never the reverse) ----
  if (s.threads > 0.003 && s.expert > 0.003 && s.vlm > 0.003) {
    for (const r of READS) {
      const appear = clamp((s.build * (LAYERS + 3) - r.l) / 3)
      if (appear <= 0) continue
      const y = plateY(r.l)
      const a: V3 = [VLM_TOKENS[r.v].x, y, zf]
      const b: V3 = [EXPERT_TOKENS[r.e].x, y, zf]
      const path = quad(a, b, 0.07 + 0.12 * hash(r.l, r.e, 7), 11)
      const pulse = s.pulse >= 0 ? Math.exp(-(((r.l / (LAYERS - 1) - s.pulse) / 0.1) ** 2)) : 0
      const base = 0.022 * s.threads * appear
      const lit = s.read * pulse
      // light travels from the language model's token (u = 0) to the expert's (u = 1): the expert reads
      segs.line(path, (u) => base + 0.32 * lit * Math.exp(-(((u - (0.15 + 0.7 * s.read)) / 0.25) ** 2)), (u) => mixc(COL.ink, COL.flow, u))
    }
  }

  // ---- the fan: action tokens down to the band's slots ----
  if (s.fan > 0.003 || s.actTokens > 0.003) {
    const y0 = plateY(0)
    for (let i = 0; i < H; i++) {
      const e = EXPERT_TOKENS[i + 1]
      const a: V3 = [e.x, y0, zf]
      const b: V3 = [slotX(i), BAND.y1 + 0.05, BAND.z]
      if (s.actTokens > 0.003) pts.add(a, 0.04, HOT, 0.9 * s.actTokens)
      if (s.fan > 0.003) {
        const pulse = s.fanPulse >= 0 ? s.fanPulse : -9
        segs.line([a, lerp3(a, b, 0.5), b], (u) => s.fan * (0.05 + 0.6 * Math.exp(-(((u - pulse) / 0.16) ** 2))), (u) => mixc(COL.flow, COL.noise, 0.3 * (1 - u)))
      }
    }
  }

  // ---- the band: lanes, then noise, flow threads, curves or tokens, and the playhead ----
  if (s.lanes > 0.003) {
    for (let d = 0; d < DIMS; d++) {
      const y = laneY(d)
      segs.add([BAND.x0 - 0.12, y, BAND.z], [BAND.x0 - 0.02, y, BAND.z], PLATE, 0.35 * s.lanes)
      if (d === 7) segs.add([BAND.x0 - 0.2, y + LANE_H / 2, BAND.z], [BAND.x1 + 0.1, y + LANE_H / 2, BAND.z], PLATE, 0.09 * s.lanes) // between the two arms
    }
    // one-second frame: ticks at 0 and 1 s and every 0.1 s
    for (let k = 0; k <= 10; k++) {
      const x = lerp(BAND.x0, BAND.x1, k / 10)
      const h = k % 5 === 0 ? 0.07 : 0.035
      segs.add([x, BAND.y0 - 0.04, BAND.z], [x, BAND.y0 - 0.04 - h, BAND.z], PLATE, 0.22 * s.lanes)
    }
  }
  const drawFlow = (states: number[][][], k: number, fogK: number, trails: number, D: number, curves: number) => {
    const k0 = Math.min(STEPS - 1, Math.floor(k))
    const w = clamp(k - k0)
    const e = w * w * (3 - 2 * w)
    const prog = k / STEPS
    const col = mixc(COL.noise, COL.flow, prog ** 1.3)
    const zAt = (q: number) => BAND.z - (k - q) * (D / STEPS)
    for (let d = 0; d < DIMS; d++) {
      const line: V3[] = []
      for (let i = 0; i < H; i++) {
        const v = lerp(states[k0][i][d], states[k0 + 1][i][d], e)
        const p = bandPoint(i, d, v)
        line.push(p)
        pts.add(p, 0.037 - 0.015 * prog, col, fogK * (0.8 + 0.16 * prog))
        if (trails > 0.003 && k > 0.01) {
          // the straight thread this value has travelled, with a bead at each finished step
          const p0 = bandPoint(i, d, states[0][i][d], zAt(0))
          segs.add(p0, p, COL.noise, 0.04 * trails * fogK, 0.1 * trails * fogK, col)
          for (let q = 1; q <= k0 + (w >= 0.999 ? 1 : 0) && q < STEPS; q++) pts.add(bandPoint(i, d, states[q][i][d], zAt(q)), 0.014, mixc(COL.noise, COL.flow, q / STEPS), 0.32 * trails * fogK)
        }
      }
      // the lane's curve: no line while it is noise, a clean line once resolved
      segs.line(line, () => fogK * (0.62 * prog ** 5 + 0.45 * curves), () => col)
      // cross-sections of earlier states, when flow time is drawn as depth
      if (D > 0.01 && trails > 0.003)
        for (let q = 0; q <= k0; q++) {
          const z = zAt(q)
          const cq = mixc(COL.noise, COL.flow, (q / STEPS) ** 1.3)
          segs.line(Array.from({ length: H }, (_, i) => bandPoint(i, d, states[q][i][d], z)), () => trails * fogK * (q === 0 ? 0.16 : 0.06), () => cq)
        }
    }
  }
  if (s.flow && s.fog > 0.003) drawFlow(s.flow.states, s.flow.k, s.fog, s.trails, s.depth, s.curves)
  if (s.next && s.next.fog > 0.003) drawFlow(s.next.states, s.next.k, s.next.fog, 0, 0, 0)
  if (s.slots > 0.003) for (let i = 0; i < H; i++) for (let d = 0; d < DIMS; d++) pts.add(bandPoint(i, d, 0), 0.016, PLATE, 0.32 * s.slots)
  if (s.tokens > 0.003) {
    const n = Math.floor(s.tokens)
    const frac = s.tokens - n
    const cols = Math.ceil(s.tokens / DIMS) + 1
    if (s.bins > 0.003)
      for (let i = 0; i < Math.min(H, cols + 1); i++)
        for (let d = 0; d < DIMS; d++)
          for (let b = 0; b <= BINS; b++) {
            const v = -1 + (2 * b) / BINS
            const p = bandPoint(i, d, v)
            segs.add([p[0] - 0.025, p[1], p[2]], [p[0] + 0.025, p[1], p[2]], COL.tokens, 0.05 * s.bins)
          }
    for (let q = 0; q <= n && q < H * DIMS; q++) {
      const i = Math.floor(q / DIMS)
      const d = q % DIMS
      const p = bandPoint(i, d, binOf(TARGET[i][d]))
      if (q < n) pts.add(p, 0.05, COL.tokens, 0.9 * s.tokenK)
      else if (s.tokenK > 0.99) {
        // the newest token falls from the language model's top
        const top: V3 = [(VLM.x0 + VLM.x1) / 2, plateY(LAYERS - 1) + 0.12, STACK.z + STACK.depth / 2]
        const u = frac
        const at = lerp3(top, p, u * u)
        pts.add(at, 0.06, mixc(COL.tokens, COL.ink, 0.5), 1.1)
        glows.push({ at, k: 0.25, w: 0.5, color: COL.tokens })
      }
    }
  }
  if (s.playhead >= 0) {
    const x = slotX(Math.min(H - 1, s.playhead))
    segs.add([x, BAND.y0 - 0.1, BAND.z], [x, BAND.y1 + 0.08, BAND.z], COL.ink, 0.75)
    glows.push({ at: [x, BAND.y1 + 0.1, BAND.z], k: 0.22, w: 0.35, color: COL.ink })
    // where the head meets each resolved curve
    if (s.flow && s.flow.k >= STEPS - 0.01) {
      const i = Math.round(Math.min(H - 1, s.playhead))
      for (let d = 0; d < DIMS; d++) pts.add(bandPoint(i, d, s.flow.states[STEPS][i][d]), 0.07, HOT, 0.9)
    }
  }

  // ---- the body: table hairlines, the shirt, two arms ----
  if (s.body > 0.003) {
    const tc = mixc(PLATE, COL.slate, 0.5)
    for (let k = 0; k <= 8; k++) {
      const z = lerp(TABLE.z0, TABLE.z1, k / 8)
      segs.line(cut([TABLE.x0, 0, z], [TABLE.x1, 0, z]), () => 0.05 * s.body, () => tc)
    }
    for (let k = 0; k <= 10; k++) {
      const x = lerp(TABLE.x0, TABLE.x1, k / 10)
      segs.line(cut([x, 0, TABLE.z0], [x, 0, TABLE.z1]), () => 0.035 * s.body, () => tc)
    }
    const out = shirtOutline()
    segs.line(closed(out), () => 0.75 * s.body, () => COL.coral)
    for (const seam of shirtSeams()) segs.line(seam, () => 0.3 * s.body, () => COL.coral)
    s.arms.forEach((q, arm) => drawArm(segs, pts, arm, q, s.body))
  }

  return { segs, pts, glows }
}

function drawArm(segs: Segs, pts: Pts, arm: number, q: Joints, k: number) {
  const P = fk(arm, q)
  const c = mixc(COL.ink, COL.muted, 0.15)
  const link = (a: V3, b: V3, w: number) => {
    const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const L = Math.hypot(...d)
    // the perpendicular in the arm's vertical plane
    const n: V3 = [(-d[1] / L) * P.u[0], (d[0] * P.u[0] + d[2] * P.u[2]) / L, (-d[1] / L) * P.u[2]]
    for (const sg of [-1, 1]) segs.add([a[0] + n[0] * w * sg, a[1] + n[1] * w * sg, a[2] + n[2] * w * sg], [b[0] + n[0] * w * sg, b[1] + n[1] * w * sg, b[2] + n[2] * w * sg], c, 0.8 * k)
  }
  // base: a short column and a foot
  const b = P.base
  for (const sx of [-1, 1]) segs.add([b[0] + 0.06 * sx, 0, b[2]], [b[0] + 0.045 * sx, P.S[1], b[2]], c, 0.6 * k)
  segs.add([b[0] - 0.11, 0.002, b[2]], [b[0] + 0.11, 0.002, b[2]], c, 0.6 * k)
  link(P.S, P.E, 0.034)
  link(P.E, P.W, 0.027)
  link(P.W, P.G, 0.02)
  // fingers
  segs.add(P.f[0], P.f[1], c, 0.95 * k)
  segs.add(P.f[2], P.f[3], c, 0.95 * k)
  segs.add(P.f[0], P.f[2], c, 0.95 * k)
  for (const j of [P.S, P.E, P.W]) pts.add(j, 0.05, mixc(COL.ink, COL.flow, 0.25), 0.8 * k)
}

/** The DeepStage with the world inside it. */
export const WorldStage: React.FC<{ state: WorldState; pose: Pose; bloom?: number }> = ({ state, pose, bloom = 1.1 }) => {
  const b = buildWorld(state, pose)
  return (
    <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={bloom}>
      <CameraRig pose={pose} />
      <DynSegments buf={b.segs} />
      <DynPoints buf={b.pts} fov={pose.fov} />
      {b.glows.map((g, i) => (
        <Glow key={i} {...g} />
      ))}
    </DeepStage>
  )
}
