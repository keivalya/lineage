/**
 * The PerAct world, drawn from a plain state object: the voxel grid and its patch lattice, the
 * drawn cabinet, the score cloud, detected voxels, the gripper, local windows and their crops, and
 * the Perceiver's latents with the attention filigree. Reel.tsx animates the state; styleframes.tsx
 * poses it. One renderer, so every frame of the reel and every styleframe draws the same science.
 */
import { hex, palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import React from 'react'
import { CameraRig, CubeMesh, Cubes, DynPoints, DynSegments, Glow, type GlowSpec, mixc, Pts, type Rgb, Segs } from './gl'
import { CAB, CELL, CELLS, type Cell, cellVox, DETECT1, HANDLES, hash3, inWindow, LATENT_C, LATENTS, MIDDLE, PATCH, PATCHES, patchScore, type Pose, projector, PULL, SCORE_CELLS, SCORES, SIDE, type V3, vw, W, WINDOW_HALF } from './geometry'

export const COL = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  coral: hex(palette.object),
  field: hex(palette.field),
  blue: hex(palette.tokens), // PerAct's action family on the site: discrete bins
  latent: hex(palette.noise),
  slate: hex('#3A4763'),
}
const LATTICE: Rgb = mixc(COL.ink, COL.field, 0.35)
const HOT: Rgb = mixc(COL.blue, COL.ink, 0.55)

export type Detect = { at: V3; k: number; cross: number }
export type WorldState = {
  t: number
  T: number
  frame: number // cube frame
  lattice: number // patch-lattice brightness
  scoreTint: number // patches tinted by score
  shape: [number, number, number] // weights of the local, whole and pull score shapes
  cloud: number // score cloud
  detects: Detect[]
  candidates: number // three equal lights, one per handle
  scene: number // cabinet and table
  drawer: number // middle drawer, 0 closed .. 1 open
  grip: { p: V3; open: number; k: number } | null
  path: { pts: V3[]; reveal: number; k: number } | null
  windows: [number, number, number]
  crops: number // the windows' contents lifted out and aligned
  latents: number
  spin: number
  attnIn: number // 0..1 progress of patches and words into the latents
  attnOut: number // 0..1 progress of latents back to every patch
  words: number
  wave: number // implication: -1 none, else 0..1 converging on the first detection
}

export const REST: Omit<WorldState, 't' | 'T'> = {
  frame: 1,
  lattice: 1,
  scoreTint: 0,
  shape: [0, 1, 0],
  cloud: 0,
  detects: [{ at: DETECT1, k: 1, cross: 1 }],
  candidates: 0,
  scene: 1,
  drawer: 0,
  grip: null,
  path: null,
  windows: [0, 0, 0],
  crops: 0,
  latents: 0,
  spin: 0,
  attnIn: 0,
  attnOut: 0,
  words: 0,
  wave: -1,
}

const VW = (v: V3): V3 => W(v[0], v[1], v[2])
const cellWorld = (c: V3, dz = 0): V3 => W(cellVox(c[0]), cellVox(c[1]), cellVox(c[2]) + dz)

/** Where each handle's crop goes when lifted: a row above the cabinet. */
export const cropTarget = (h: number): V3 => [50 + (1 - h) * 33, 90, 62]
const CROP_CELLS = [0, 1, 2].map((h) => CELLS.filter((c) => inWindow(c, h)))
/** The patch lattice: 20³ patch centres. */
const PATCH_PTS: V3[] = (() => {
  const out: V3[] = []
  for (let i = 0; i < PATCHES; i++) for (let j = 0; j < PATCHES; j++) for (let k = 0; k < PATCHES; k++) out.push([(i + 0.5) * PATCH, (j + 0.5) * PATCH, (k + 0.5) * PATCH])
  return out
})()
const PATCH_SCORE = {
  local: PATCH_PTS.map((v) => patchScore(v, 'local')),
  whole: PATCH_PTS.map((v) => patchScore(v, 'whole')),
  pull: PATCH_PTS.map((v) => patchScore(v, 'pull')),
}
const PATCH_W = PATCH_PTS.map(VW)
/** A deterministic sample of patches for the filigree (in and out use different samples). */
const sample = (n: number, seed: number) => Array.from({ length: n }, (_, i) => Math.floor(hash3(i, seed, 3.7) * PATCH_PTS.length))
const IN_PATCHES = sample(1300, 1)
const OUT_PATCHES = sample(1300, 2)
const WORD_ANCHORS: V3[] = [5.15, 4.65, 4.15, 3.65].map((y) => [-2.75, y, 1.0])
export { WORD_ANCHORS }

function quad(a: V3, b: V3, lift: number, n: number): V3[] {
  const m: V3 = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + lift, (a[2] + b[2]) / 2]
  return Array.from({ length: n }, (_, i) => {
    const u = i / (n - 1)
    const w0 = (1 - u) ** 2
    const w1 = 2 * u * (1 - u)
    const w2 = u * u
    return [w0 * a[0] + w1 * m[0] + w2 * b[0], w0 * a[1] + w1 * m[1] + w2 * b[1], w0 * a[2] + w1 * m[2] + w2 * b[2]] as V3
  })
}

/** The gripper as fine line art. p is the finger centre; it approaches along -z. */
function gripper(segs: Segs, p: V3, open: number, k: number) {
  const c = mixc(COL.ink, COL.muted, 0.2)
  const [x, y, z] = VW(p)
  const G = 1.6 // drawn larger than life so it reads on a phone
  const gap = (0.05 + 0.1 * open) * G
  for (const s of [-1, 1]) segs.box([x, y + s * gap, z + 0.13 * G], [0.035 * G, 0.018 * G, 0.13 * G], c, 0.95 * k)
  segs.box([x, y, z + 0.3 * G], [0.055 * G, gap + 0.05 * G, 0.04 * G], c, 0.95 * k)
  segs.box([x, y + 0.12 * G, z + 0.52 * G], [0.045 * G, 0.045 * G, 0.18 * G], c, 0.75 * k)
  segs.add([x, y + 0.12 * G, z + 0.7 * G], [x, y + 0.75 * G, z + 1.05 * G], c, 0.6 * k, 0.08 * k)
}

/** Nothing in the world draws into the caption band (CAPTION.top 1346) or behind the header. */
export const KEEP = { top0: 330, top1: 430, bottom1: 1236, bottom0: 1312 }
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

export function buildWorld(s: WorldState, pose: Pose) {
  const fade = screenFade(pose)
  const segs = new Segs(fade)
  const pts = new Pts(fade)
  const solid = new Cubes(9000, fade, true)
  const cloud = new Cubes(14000, fade)
  const glows: GlowSpec[] = []
  const cam = pose.pos
  const dist0 = Math.hypot(cam[0], cam[1], cam[2])
  const fog = (p: V3) => Math.max(0.15, Math.min(1, 1.15 - 0.09 * (Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2]) - dist0 + SIDE / 2)))
  const H = SIDE / 2

  // ---- the grid's frame: a one-metre cube in hairline ----
  if (s.frame > 0.003) {
    segs.box([0, 0, 0], [H, H, H], LATTICE, 0.13 * s.frame)
    // corner ticks a little brighter
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        for (const sz of [-1, 1]) {
          const c: V3 = [sx * H, sy * H, sz * H]
          segs.add(c, [c[0] - sx * 0.22, c[1], c[2]], COL.ink, 0.35 * s.frame)
          segs.add(c, [c[0], c[1] - sy * 0.22, c[2]], COL.ink, 0.35 * s.frame)
          segs.add(c, [c[0], c[1], c[2] - sz * 0.22], COL.ink, 0.35 * s.frame)
        }
  }

  // ---- the patch lattice, tinted by score; a wave converges on the detection in the implication ----
  const [wl, ww, wp] = s.shape
  const dWave = s.wave >= 0 ? (1 - s.wave) * 5.2 : -99
  const det0 = VW(DETECT1)
  for (let i = 0; i < PATCH_PTS.length; i++) {
    const p = PATCH_W[i]
    const sc = wl * PATCH_SCORE.local[i] + ww * PATCH_SCORE.whole[i] + wp * PATCH_SCORE.pull[i]
    const tint = Math.min(1, s.scoreTint * sc * 2.2)
    let k = (0.085 * s.lattice * (1 - 0.5 * s.scoreTint) + 0.55 * tint) * fog(p)
    let c = mixc(LATTICE, COL.blue, Math.min(1, s.scoreTint * 0.7 + tint * 1.5))
    let size = 0.042 + 0.03 * tint
    if (s.wave >= 0) {
      const d = Math.hypot(p[0] - det0[0], p[1] - det0[1], p[2] - det0[2])
      const band = Math.exp(-(((d - dWave) / 0.55) ** 2))
      k += 1.6 * band * fog(p)
      c = mixc(c, mixc(COL.blue, COL.ink, 0.45), band)
      size += 0.05 * band
    }
    pts.add(p, size, c, k)
  }

  // ---- the drawn scene: table and cabinet as shaded voxels ----
  const off = PULL * s.drawer
  const front = cellVox(CAB.z1) + RES_HALF
  const cellColor = (cell: Cell): [Rgb, number] => {
    switch (cell.kind) {
      case 'table':
        return [mixc(COL.slate, COL.field, 0.2), 0.3 * cell.table]
      case 'shell':
        return [COL.coral, 0.25]
      case 'seam':
        return [COL.coral, 0.05]
      case 'front':
        return [COL.coral, 0.34]
      case 'handle':
        return [mixc(COL.coral, COL.ink, 0.35), 0.8]
      case 'box':
        return [COL.coral, 0.22]
    }
  }
  if (s.scene > 0.003) {
    for (const cell of CELLS) {
      const moving = cell.drawer === MIDDLE && (cell.kind === 'front' || cell.kind === 'handle' || cell.kind === 'box')
      const dz = moving ? off : 0
      if (cell.kind === 'box' && cellVox(cell.c[2]) + dz < front) continue
      const [c, k] = cellColor(cell)
      solid.add(cellWorld(cell.c, dz), CELL * 0.72, c, k * s.scene)
    }
  }

  // ---- local windows and their lifted crops (problem beat) ----
  s.windows.forEach((wk, h) => {
    if (wk <= 0.003) return
    const [hx, hy, hz] = HANDLES[h]
    const half: V3 = [vw(WINDOW_HALF * 2) - vw(0), vw(WINDOW_HALF * 1.5) - vw(0), vw(5) - vw(0)]
    segs.box(W(hx, hy, hz), half, mixc(COL.ink, COL.field, 0.5), 0.6 * wk)
    if (s.crops > 0.003) {
      const tgt = cropTarget(h)
      const u = s.crops
      // first straight out toward the viewer, then up into the row: never overlapping the original
      const u1 = Math.min(1, u / 0.25)
      const u2 = Math.min(1, Math.max(0, (u - 0.18) / 0.82))
      const e2 = u2 * u2 * (3 - 2 * u2)
      const d: V3 = [(tgt[0] - hx) * e2, (tgt[1] - hy) * e2, 9 * u1 * (1 - e2) + (tgt[2] - hz) * e2]
      segs.box(W(hx + d[0], hy + d[1], hz + d[2]), half, mixc(COL.ink, COL.field, 0.5), 0.75 * wk * u)
      for (const cell of CROP_CELLS[h]) {
        const [c, k] = cellColor(cell)
        const v: V3 = [cellVox(cell.c[0]) + d[0], cellVox(cell.c[1]) + d[1], cellVox(cell.c[2]) + d[2]]
        solid.add(VW(v), CELL * 0.72, c, Math.min(1, k * 1.25) * Math.min(1, u * 4))
      }
    }
  })

  // ---- the score cloud: translucent blue voxels, size and light by score ----
  if (s.cloud > 0.003) {
    for (let i = 0; i < SCORE_CELLS.length; i++) {
      const q = (wl * SCORES.local[i] + ww * SCORES.whole[i] + wp * SCORES.pull[i]) * s.cloud
      if (q < 0.04) continue
      const v = SCORE_CELLS[i].v
      cloud.add(VW(v), CELL * (0.2 + 0.5 * Math.sqrt(Math.min(1, q))), COL.blue, 0.05 + 0.24 * Math.min(1, q))
    }
  }

  // ---- three equal candidates (hook split, problem) ----
  if (s.candidates > 0.003) {
    HANDLES.forEach((h) => {
      const p = W(h[0] + 1, h[1], h[2] + 1)
      glows.push({ at: p, k: 0.4 * s.candidates * fade(p), w: 0.7, color: COL.blue })
      solid.add(p, CELL * 1.05, HOT, 0.75 * s.candidates)
    })
  }

  // ---- detected voxels: a bright cell, a glow and crosshairs to the cube's faces ----
  for (const d of s.detects) {
    if (d.k <= 0.003) continue
    const p = VW(d.at)
    solid.add(p, CELL * 1.05, HOT, Math.min(1.3, 1.3 * d.k))
    glows.push({ at: p, k: 0.55 * d.k * fade(p), w: 0.9, color: COL.blue })
    glows.push({ at: p, k: 0.35 * d.k * fade(p), w: 0.28, color: COL.ink })
    if (d.cross > 0.003) {
      const k = 0.5 * d.cross * d.k
      const ends: V3[] = [[-H, p[1], p[2]], [H, p[1], p[2]], [p[0], -H, p[2]], [p[0], H, p[2]], [p[0], p[1], -H], [p[0], p[1], H]]
      for (const e of ends) {
        segs.dashed(p, e, mixc(COL.blue, COL.ink, 0.5), k)
        // a small square where the line meets the face
        const ax = e.findIndex((v, i) => Math.abs(Math.abs(v) - H) < 1e-6 && Math.abs(p[i]) < H - 1e-6)
        const r = 0.07
        const sq: V3[] = [0, 1, 2, 3, 4].map((q) => {
          const a = (q * Math.PI) / 2 + Math.PI / 4
          const o: V3 = [...e]
          const [i1, i2] = [0, 1, 2].filter((i) => i !== ax)
          o[i1] += r * Math.cos(a)
          o[i2] += r * Math.sin(a)
          return o
        })
        segs.line(sq, () => 1.4 * k, () => COL.ink)
      }
    }
  }

  // ---- the planner path and the gripper ----
  if (s.path && s.path.k > 0.003) {
    const P = s.path.pts.map(VW)
    for (let i = 0; i < P.length - 1; i++) {
      const u = i / (P.length - 1)
      if (u > s.path.reveal) break
      if (i % 2) continue
      segs.add(P[i], P[i + 1], mixc(COL.ink, COL.blue, 0.4), 0.85 * s.path.k)
    }
  }
  if (s.grip && s.grip.k > 0.003) gripper(segs, s.grip.p, s.grip.open, s.grip.k)

  // ---- the Perceiver: latents, attention in and out, word tokens ----
  if (s.latents > 0.003) {
    const ca = Math.cos(s.spin)
    const sa = Math.sin(s.spin)
    const rot = (p: V3): V3 => [LATENT_C[0] + (p[0] - LATENT_C[0]) * ca - (p[2] - LATENT_C[2]) * sa, p[1], LATENT_C[2] + (p[0] - LATENT_C[0]) * sa + (p[2] - LATENT_C[2]) * ca]
    const L = LATENTS.map(rot)
    L.forEach((p) => pts.add(p, 0.11, COL.latent, 0.75 * s.latents))
    // self-attention: chords across the ring
    for (let i = 0; i < L.length; i += 3) {
      const j = (i + 37 + Math.floor(hash3(i, 9, 2) * 90)) % L.length
      segs.add(L[i], L[j], COL.latent, 0.05 * s.latents)
    }
    glows.push({ at: LATENT_C, k: 0.07 * s.latents, w: 4.6, color: COL.latent })
    // cross-attention in: patches and words rise into the latents
    if (s.attnIn > 0.003) {
      const r = s.attnIn
      IN_PATCHES.forEach((pi, n) => {
        const a = PATCH_W[pi]
        const b = L[(n * 7) % L.length]
        const path = quad(a, b, 0.6, 22)
        const lag = 0.35 * hash3(n, 4, 1)
        const reach = Math.min(1, Math.max(0, (r - lag) / (1 - lag)))
        if (reach <= 0) return
        const k = 0.085 * (1 - 0.6 * Math.max(0, (r - 0.85) / 0.15))
        segs.line(path, (u) => (u <= reach ? k * (0.35 + 0.65 * u) : 0), (u) => mixc(LATTICE, COL.latent, u))
      })
      WORD_ANCHORS.forEach((a, wi) => {
        for (let m = 0; m < 26; m++) {
          const b = L[(wi * 61 + m * 9) % L.length]
          const path = quad(a, b, -0.2, 16)
          segs.line(path, (u) => (u <= r ? 0.12 * s.words : 0), (u) => mixc(COL.ink, COL.latent, u))
        }
      })
    }
    // cross-attention out: the latents send light back to every patch
    if (s.attnOut > 0.003) {
      const r = s.attnOut
      OUT_PATCHES.forEach((pi, n) => {
        const a = L[(n * 11) % L.length]
        const b = PATCH_W[pi]
        const path = quad(a, b, 0.4, 22)
        const lag = 0.35 * hash3(n, 5, 1)
        const reach = Math.min(1, Math.max(0, (r - lag) / (1 - lag)))
        if (reach <= 0) return
        const k = 0.075 * (1 - 0.7 * Math.max(0, (r - 0.8) / 0.2))
        segs.line(path, (u) => (u <= reach ? k * (1 - 0.5 * u) : 0), (u) => mixc(COL.latent, COL.blue, u))
        if (reach >= 1) pts.add(b, 0.07, COL.blue, 0.4 * (1 - r) + 0.12)
      })
    }
    if (s.words > 0.003) WORD_ANCHORS.forEach((a) => pts.add(a, 0.12, COL.ink, 0.8 * s.words))
  }

  return { segs, pts, solid, cloud, glows }
}
const RES_HALF = 1

/** The DeepStage with the world inside it. */
export const WorldStage: React.FC<{ state: WorldState; pose: Pose; bloom?: number }> = ({ state, pose, bloom = 1.15 }) => {
  const b = buildWorld(state, pose)
  return (
    <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={bloom}>
      <CameraRig pose={pose} />
      <CubeMesh buf={b.solid} />
      <CubeMesh buf={b.cloud} additive />
      <DynSegments buf={b.segs} />
      <DynPoints buf={b.pts} fov={pose.fov} />
      {b.glows.map((g, i) => (
        <Glow key={i} {...g} />
      ))}
    </DeepStage>
  )
}

