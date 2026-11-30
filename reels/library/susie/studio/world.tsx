/**
 * The SuSIE world, drawn from a plain state object: a corridor of time with the present picture
 * (solid line art) at the front and imagined pictures (dots) ahead of it, a thread from the real
 * gripper to its imagined twin, the field of tiny frames the editor was pretrained on, strips of
 * robot and human video, and the noise an imagined picture condenses from. Reel.tsx animates the
 * state; styleframes.tsx poses it. One renderer, so every frame draws the same science.
 */
import { hex, palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import React from 'react'
import { CameraRig, DynPoints, DynSegments, lerp3, mixc, Occluder, type Pose, projector, Pts, type Rgb, Segs, type V3 } from './gl'
import { clamp01, gripUV, hash, type Kind, lerpPane, onPane, type Pane, paneAt, paneCorners, picture, rng, type Scene, stipple, type Stroke, type V2 } from './geometry'

export const COL = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  coral: hex(palette.object),
  field: hex(palette.field),
  noise: hex(palette.noise),
  ember: hex(palette.ember),
  gold: hex(palette.diffusion),
}
/** Real pictures: solid lines. */
const SOLID: Record<Kind, { c: Rgb; k: number }> = {
  grid: { c: COL.field, k: 0.16 },
  pot: { c: COL.coral, k: 0.5 },
  bowl: { c: mixc(COL.ink, COL.field, 0.15), k: 0.55 },
  pepper: { c: COL.coral, k: 1.0 },
  arm: { c: mixc(COL.ink, COL.muted, 0.25), k: 0.55 },
  grip: { c: COL.ink, k: 0.95 },
}
/** Imagined pictures: dots, tinted toward the noise they came from. */
const IMAG = (k: Kind): Rgb => mixc(SOLID[k].c, COL.noise, k === 'pepper' ? 0.25 : 0.42)
const IMAG_K: Record<Kind, number> = { grid: 0.32, pot: 0.62, bowl: 0.62, pepper: 1.0, arm: 0.55, grip: 0.95 }

export type SolidPane = { scene: Scene; pane: Pane; k: number; border?: number; tint?: number }
/** An imagined picture: `denoise` 0 is pure noise, 1 the finished edit; `shimmer` lights the dots. */
export type Ghost = { scene: Scene; key: string; pane: Pane; denoise: number; k: number; shimmer?: number; front?: boolean }
export type Strip = { u: number; from: V3; to: V3; hand: boolean; seed: number }
export type WorldState = {
  t: number
  T: number
  present: SolidPane | null
  solids: SolidPane[] // other real pictures (the finished-task photo, the outgoing present)
  ghosts: Ghost[]
  conditioning: { scene: Scene; pane: Pane; k: number } | null // the present, given to the editor
  thread: { a: V3; b: V3; k: number; phase: number; reveal: number; taut: number } | null
  field: number // the pretraining field of tiny frames
  strips: Strip[]
  words: { anchor: V3; to: Pane; u: number; k: number } | null
  occlude: number // dark glass behind the present picture
}

export const EMPTY: Omit<WorldState, 't' | 'T'> = {
  present: null,
  solids: [],
  ghosts: [],
  conditioning: null,
  thread: null,
  field: 0,
  strips: [],
  words: null,
  occlude: 1,
}

// ----- caches (scenes are few and fixed, so their pictures and dots are computed once) -------------
const pictureCache = new Map<string, Stroke[]>()
const keyOf = (s: Scene) => [...s.g, s.open, ...s.pepper, s.tilt].map((v) => v.toFixed(4)).join(',')
export function pictureOf(s: Scene): Stroke[] {
  const k = keyOf(s)
  let p = pictureCache.get(k)
  if (!p) {
    p = picture(s)
    if (pictureCache.size > 400) pictureCache.clear()
    pictureCache.set(k, p)
  }
  return p
}
export type Dot = { uv: V2; kind: Kind; r0: V2; n: number }
const dotCache = new Map<string, Dot[]>()
export function dotsOf(key: string, s: Scene): Dot[] {
  let d = dotCache.get(key)
  if (!d) {
    const r = rng(key.length * 7919 + key.charCodeAt(0) * 31 + key.charCodeAt(key.length - 1))
    d = stipple(pictureOf(s)).map((p, i) => ({ ...p, r0: [r() * 2 - 1, r() * 2 - 1] as V2, n: i }))
    dotCache.set(key, d)
  }
  return d
}

/** The pretraining field: tiny frames scattered deep behind the corridor (drawn, not data). */
const FIELD: { c: V3; s: number; tw: number }[] = (() => {
  const r = rng(2310)
  return Array.from({ length: 2200 }, () => {
    const z = -40 - r() * 50
    const spread = 0.6 * (40 - z)
    return { c: [r() * spread * 0.95 - spread * 0.35, r() * spread * 1.2 - spread * 0.3, z] as V3, s: 0.12 + 0.3 * r() ** 2.5, tw: r() }
  })
})()

/** Nothing in the world draws into the caption band (CAPTION.top 1346) or behind the header. */
export const KEEP = { top0: 330, top1: 420, bottom1: 1238, bottom0: 1312 }
export function screenFade(pose: Pose) {
  const proj = projector(pose)
  return (p: V3) => {
    const [x, y] = proj(p)
    if (y >= KEEP.bottom0 || y <= KEEP.top0 || x < -40 || x > 1120) return 0
    if (y > KEEP.bottom1) return (KEEP.bottom0 - y) / (KEEP.bottom0 - KEEP.bottom1)
    if (y < KEEP.top1) return (y - KEEP.top0) / (KEEP.top1 - KEEP.top0)
    return 1
  }
}

export function border(segs: Segs, pane: Pane, c: Rgb, k: number, dotted = false, pts?: Pts) {
  const cs = paneCorners(pane)
  if (dotted && pts) {
    for (let e = 0; e < 4; e++) {
      const a = cs[e]
      const b = cs[(e + 1) % 4]
      for (let i = 0; i < 36; i++) pts.add(lerp3(a, b, i / 36), 0.05, c, 0.55 * k)
    }
  } else
    for (let e = 0; e < 4; e++) {
      const a = cs[e]
      const b = cs[(e + 1) % 4]
      segs.add(a, b, c, 0.22 * k)
    }
  // corner ticks, a little brighter: the picture is a camera frame
  const tick = 0.16
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    const o = onPane(pane, [sx * 1.04, sy * 1.04])
    segs.add(o, onPane(pane, [sx * (1.04 - tick), sy * 1.04]), c, 0.75 * k)
    segs.add(o, onPane(pane, [sx * 1.04, sy * (1.04 - tick)]), c, 0.75 * k)
  }
}

export function drawSolid(segs: Segs, sp: SolidPane) {
  if (sp.k <= 0.003) return
  for (const st of pictureOf(sp.scene)) {
    const style = SOLID[st.kind]
    const c = sp.tint ? mixc(style.c, COL.noise, sp.tint) : style.c
    const W = st.pts.map((uv) => onPane(sp.pane, uv))
    for (let i = 0; i < W.length - 1; i++) segs.add(W[i], W[i + 1], c, style.k * sp.k)
  }
  border(segs, sp.pane, mixc(COL.ink, COL.muted, 0.3), sp.k * (sp.border ?? 1))
}

/** DDIM-like steps: positions move in 50 discrete steps from noise to the edit (an illustration). */
export function drawGhost(pts: Pts, segs: Segs, g: Ghost, t: number) {
  if (g.k <= 0.003) return
  const s = clamp01(g.denoise)
  const step = Math.floor(s * 50) / 50
  const e = 1 - (1 - step) ** 2.2
  const sigma = 0.32 * (1 - step) ** 1.6
  const dots = dotsOf(g.key, g.scene)
  const sh = g.shimmer ?? 0
  for (const d of dots) {
    const jx = sigma * Math.sin(step * 9.4 + 6.283 * hash(d.n, 1))
    const jy = sigma * Math.cos(step * 7.9 + 6.283 * hash(d.n, 2))
    const uv: V2 = [d.r0[0] + (d.uv[0] - d.r0[0]) * e + jx, d.r0[1] + (d.uv[1] - d.r0[1]) * e + jy]
    if (Math.abs(uv[0]) > 1.02 || Math.abs(uv[1]) > 1.02) continue
    const c = mixc(COL.noise, IMAG(d.kind), Math.pow(step, 0.6))
    const tw = sh > 0 ? 1 + sh * 0.9 * Math.max(0, Math.sin(t * 7 + d.n * 1.7)) ** 6 : 1
    const kk = (0.3 + 0.7 * step) * (d.kind === 'grid' ? IMAG_K.grid + 0.5 * (1 - step) : IMAG_K[d.kind])
    pts.add(onPane(g.pane, uv), d.kind === 'pepper' ? 0.055 : 0.048, c, g.k * kk * tw)
  }
  // leftover noise thins out as the picture forms
  const left = (1 - step) ** 1.4
  if (left > 0.01) {
    for (let i = 0; i < 700; i++) {
      const uv: V2 = [hash(i, 3.3, step * 50) * 2 - 1, hash(i, 7.1, step * 50) * 2 - 1]
      pts.add(onPane(g.pane, uv), 0.045, COL.noise, 0.55 * g.k * left)
    }
  }
  border(segs, g.pane, mixc(COL.noise, COL.ink, 0.4), g.k * (0.45 + 0.55 * step), true, pts)
}

function glyph(segs: Segs, pane: Pane, hand: boolean, x: number, k: number) {
  const c = mixc(COL.ink, COL.noise, 0.3)
  const L = (pts: V2[]) => {
    const W = pts.map((p) => onPane(pane, p))
    for (let i = 0; i < W.length - 1; i++) segs.add(W[i], W[i + 1], c, k)
  }
  if (hand) {
    // palm and four fingers, thumb out: a person's hand
    L([[x - 0.3, -0.55], [x - 0.3, 0.05], [x + 0.32, 0.05], [x + 0.32, -0.55]])
    for (const f of [-0.22, -0.06, 0.1, 0.25]) L([[x + f, 0.05], [x + f, 0.55 - Math.abs(f) * 0.5]])
    L([[x - 0.3, -0.15], [x - 0.6, 0.15]])
  } else {
    // a parallel gripper from above
    L([[x - 0.05, 0.75], [x - 0.05, 0.25], [x + 0.05, 0.25], [x + 0.05, 0.75]])
    L([[x - 0.42, 0.25], [x + 0.42, 0.25]])
    L([[x - 0.42, 0.25], [x - 0.42, -0.45]])
    L([[x + 0.42, 0.25], [x + 0.42, -0.45]])
  }
}

export function buildWorld(s: WorldState, pose: Pose) {
  const fade = screenFade(pose)
  const back = new Segs(fade)
  const front = new Segs(fade)
  const backPts = new Pts(fade)
  const frontPts = new Pts(fade)
  const quads: V3[][] = []

  // ---- the pretraining field ----
  if (s.field > 0.003) {
    const tick = (c: V3, h: number, k: number) => {
      const a: V3 = [c[0] - h, c[1] - h, c[2]]
      const b: V3 = [c[0] + h, c[1] - h, c[2]]
      const d: V3 = [c[0] + h, c[1] + h, c[2]]
      const e: V3 = [c[0] - h, c[1] + h, c[2]]
      const col = mixc(COL.noise, COL.ink, 0.35)
      back.add(a, b, col, k)
      back.add(b, d, col, k)
      back.add(d, e, col, k)
      back.add(e, a, col, k)
    }
    for (const f of FIELD) {
      const tw = 0.55 + 0.45 * Math.sin(s.t * 1.3 + f.tw * 40)
      tick(f.c, f.s, (0.05 + 0.12 * f.tw) * tw * s.field)
    }
  }

  // ---- strips of robot and human video, streaming toward the slot ahead ----
  for (const st of s.strips) {
    if (st.u <= 0 || st.u >= 1) continue
    const e = st.u * st.u * (3 - 2 * st.u)
    const lift = Math.sin(Math.PI * e) * 1.4
    const c = lerp3(st.from, st.to, e)
    c[1] += lift
    const scale = 0.72 * (1 - 0.45 * e)
    const k = Math.min(1, st.u * 6) * Math.min(1, (1 - st.u) * 5)
    for (let f = 0; f < 3; f++) {
      const pane: Pane = { c: [c[0] + (f - 1) * scale * 2.25, c[1], c[2]], r: [1, 0, 0], u: [0, 1, 0], hs: scale }
      border(back, pane, mixc(COL.ink, COL.noise, 0.4), 0.9 * k)
      glyph(back, pane, st.hand, -0.25 + 0.25 * f + 0.08 * (hash(st.seed, f) - 0.5), 0.55 * k)
    }
  }

  // ---- other real pictures (behind the present) ----
  for (const sp of s.solids) drawSolid(back, sp)

  // ---- imagined pictures ----
  for (const g of s.ghosts) if (!g.front) drawGhost(backPts, back, g, s.t)

  // ---- the present, given to the editor as its input picture ----
  if (s.conditioning && s.conditioning.k > 0.003) drawSolid(back, { scene: s.conditioning.scene, pane: s.conditioning.pane, k: s.conditioning.k, border: 0.6, tint: 0.55 })

  // ---- the words, fed into the edit ----
  if (s.words && s.words.k > 0.003) {
    const { anchor, to, u, k } = s.words
    for (let i = 0; i < 18; i++) {
      const target = onPane(to, [hash(i, 4) * 1.6 - 0.8, hash(i, 5) * 1.4 - 0.6])
      const mid: V3 = [(anchor[0] + target[0]) / 2 - 0.6, Math.max(anchor[1], target[1]) + 0.6, (anchor[2] + target[2]) / 2]
      const n = 24
      let prev = anchor
      for (let j = 1; j <= n; j++) {
        const v = j / n
        if (v > u * 1.2 - 0.2 * hash(i, 9)) break
        const p: V3 = [(1 - v) ** 2 * anchor[0] + 2 * v * (1 - v) * mid[0] + v * v * target[0], (1 - v) ** 2 * anchor[1] + 2 * v * (1 - v) * mid[1] + v * v * target[1], (1 - v) ** 2 * anchor[2] + 2 * v * (1 - v) * mid[2] + v * v * target[2]]
        back.add(prev, p, mixc(COL.ink, COL.noise, v), 0.16 * k * (1 - 0.5 * v))
        prev = p
      }
    }
  }

  // ---- dark glass behind the present, so pictures further up the corridor pass behind it ----
  if (s.present && s.occlude > 0.003) quads.push(paneCorners(s.present.pane, 1.06))

  // ---- the present ----
  if (s.present) drawSolid(front, s.present)
  // an arriving imagined picture passes in front of the dark glass and settles onto the present
  for (const g of s.ghosts) if (g.front) drawGhost(frontPts, front, g, s.t)

  // ---- the thread: from the real gripper to where the imagined picture puts it ----
  if (s.thread && s.thread.k > 0.003) {
    const { a, b, k, phase, reveal, taut } = s.thread
    front.dashed(a, b, mixc(COL.ember, COL.ink, 0.15 * taut), (0.55 + 0.45 * taut) * k, 0.16, 0.12 - 0.05 * taut, phase, reveal)
    // beads along the thread, drifting toward the imagined gripper
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const nb = Math.max(2, Math.floor(L / 0.42))
    for (let i = 0; i < nb; i++) {
      const u = (i + (((phase % 1) + 1) % 1)) / nb
      if (u > reveal) continue
      frontPts.add(lerp3(a, b, u), 0.085, COL.ember, (0.55 + 0.35 * taut) * k)
    }
    frontPts.add(a, 0.16, COL.ember, 0.9 * k)
    if (reveal >= 0.999) frontPts.add(b, 0.14, mixc(COL.ember, COL.noise, 0.4), 0.8 * k)
  }

  return { back, front, backPts, frontPts, quads }
}

/** The DeepStage with the world inside it. */
export const WorldStage: React.FC<{ state: WorldState; pose: Pose; bloom?: number }> = ({ state, pose, bloom = 1.05 }) => {
  const b = buildWorld(state, pose)
  return (
    <DeepStage position={pose.pos} target={pose.target} fov={pose.fov} bloom={bloom}>
      <CameraRig pose={pose} />
      <DynSegments buf={b.back} order={1} />
      <DynPoints buf={b.backPts} fov={pose.fov} order={2} />
      <Occluder quads={b.quads} color={palette.ground} opacity={0.94 * state.occlude} />
      <DynSegments buf={b.front} order={4} />
      <DynPoints buf={b.frontPts} fov={pose.fov} order={5} />
    </DeepStage>
  )
}

/** World position of the gripper in a picture standing at a pane. */
export const gripAt = (scene: Scene, pane: Pane): V3 => onPane(pane, gripUV(scene))
export { lerpPane, paneAt }
