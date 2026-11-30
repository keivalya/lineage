/**
 * The GR00T N1 world for one frame, drawn from a plain state object: the floor of film (human video
 * in every lane, running off into the dark), the action slot in every gap (empty, recorded, inferred),
 * the hero pair and its encoder threads, the latent action that blooms between the two frames and the
 * decoder's redraw, the robot arm strip that makes the same move, and the far end: the humanoid's own
 * short strip, one ring per body (the per-embodiment encoders) and the humanoid that every ring feeds.
 * Reel.tsx animates the state; styleframes.tsx poses it. Everything is projected on the CPU into a
 * handful of packed buffers (gl.tsx), one draw call each.
 */
import { hex, palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import {
  ARCHIVE, ASPECT, BARS, CORE_PT, FD, type Frame, FW, GAP, HGAP, GRIP_FRAMES, GRIP_LANE, HERO_CLIP, HERO_J0, HERO_LANE, HUMANOID_AT, HUMANOID_FRAMES, HUMANOID_SCALE,
  J_FAR, J_NEAR, LANE, LANES, MARGIN, PAIR_K, PITCH, type Pose, RING_R, RINGS, type Rgb, type V3,
  clamp01, clipSeg, frameToWorld, gapZ, hash, humanoidGap, humanoidPolys, keyPoints, latentCode, lerp, lerp3, projector, recordedCode, risePath, smooth, subjectPolys,
} from './geometry'
import { Dots, DotMesh, FillMesh, Fills, Hair, HairMesh, type Px, StrokeMesh, Strokes } from './gl'

export const COL = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  human: hex('#EDE2CF'),
  robot: hex('#7CCBF2'),
  recorded: hex(palette.field),
  object: hex(palette.object),
  gold: hex('#F0E442'), // the site's latent-action family colour
  film: hex('#56627D'),
  hair: hex('#2B3550'),
}
export const mixc = (a: Rgb, b: Rgb, u: number): Rgb => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]

export type WorldState = {
  t: number
  T: number
  alpha: number // whole-stage fade (the chart replaces the drawing)
  gold: number // inferred latent actions in every human gap
  wave: number // -1 none; else 0..1, a front of inferred actions spreading from the hero gap
  heroGold: number // the hero gap's latent action (the opening and closing frame)
  empty: number // dashed empty slots in human gaps
  recorded: number // recorded actions on robot strips
  dim: number // 0..1 everything but the pair recedes
  focus: number // extra light on the hero clip
  open: number // the hero and robot strips part at the pair's gap
  threads: number // encoder threads, hero pair
  point: number // the latent action, a point between the frames
  bloom: number // the point unfolds into its code
  ghost: number // -1 none; else 0..1 the decoder redraws the later frame from the earlier one and the code
  grip: number // the robot arm strip slides in over the next lane
  gripThreads: number
  gripPoint: number
  gripBloom: number
  gripLen: number // 0 the pair's clip only; 1 the whole strip
  same: number // a hairline joining the two codes
  humanoidStrip: number
  ringVideo: number
  ringHumanoid: number
  ringArm: number
  riseVideo: number // inferred actions rise from the human gaps into the video ring
  riseHumanoid: number
  riseArm: number
  humanoid: number
  glow: number
}

export const REST: Omit<WorldState, 't' | 'T'> = {
  alpha: 1, gold: 0, wave: -1, heroGold: 0, empty: 1, recorded: 1, dim: 0, focus: 0, open: 0, threads: 0, point: 0, bloom: 0, ghost: -1,
  grip: 0, gripThreads: 0, gripPoint: 0, gripBloom: 0, gripLen: 0, same: 0,
  humanoidStrip: 0, ringVideo: 0, ringHumanoid: 0, ringArm: 0, riseVideo: 0, riseHumanoid: 0, riseArm: 0, humanoid: 1, glow: 0,
}

const OPEN_DZ = 0.95 // how far the strips part at the pair's gap
const HUMANOID = humanoidPolys()
const HERO_SLOT_Z = gapZ(HERO_J0 + PAIR_K)

/** Rising paths: one per gap of the far rows (human), per humanoid gap and per robot-arm gap. */
const RISE = (() => {
  const video: { pts: V3[]; phase: number }[] = []
  for (const f of ARCHIVE.frames) {
    if (!f.slotAfter || f.lane === GRIP_LANE || f.j > -3 || Math.abs(f.lane) > 4) continue
    if (hash(f.lane, f.j, 61) > 0.62) continue
    video.push({ pts: risePath([f.c[0], 0, gapZ(f.j)], RINGS.video), phase: hash(f.lane, f.j, 62) })
  }
  const humanoid = [0, 1].map((k) => ({ pts: risePath(humanoidGap(k), RINGS.humanoid), phase: k / 2 }))
  const arm = GRIP_FRAMES.filter((f) => f.slotAfter && f.j <= -3).map((f) => ({ pts: risePath([GRIP_LANE * LANE, 0, gapZ(f.j)], RINGS.arm), phase: hash(f.j, 3, 63) }))
  return { video, humanoid, arm }
})()

export type Built = { back: Strokes; hair: Hair; dots: Dots; fills: Fills; front: Strokes; frontHair: Hair; frontDots: Dots }

export function buildWorld(s: WorldState, pose: Pose): Built {
  const { px, depth, scale } = projector(pose)
  const back = new Strokes(90000)
  const hair = new Hair(40000)
  const dots = new Dots(12000)
  const fills = new Fills(400)
  const front = new Strokes(30000)
  const frontHair = new Hair(20000)
  const frontDots = new Dots(4000)
  const out = { back, hair, dots, fills, front, frontHair, frontDots }
  const A = s.alpha
  if (A <= 0.003) return out
  const T = s.T
  const camD = Math.hypot(pose.pos[0] - pose.target[0], pose.pos[1] - pose.target[1], pose.pos[2] - pose.target[2])
  const fog = (p: V3) => clamp01(1.2 - 0.055 * (depth(p) - camD))
  const W = (p: V3, base: number, lo = 0.6, hi = 3.6) => Math.min(hi, Math.max(lo, scale(p) * base))

  // ---- the floor: a faint dotted grid between the lanes ----
  for (let i = -LANES; i <= LANES + 1; i++)
    for (let j = J_NEAR + 1; j >= J_FAR - 4; j--) {
      const p: V3 = [(i - 0.5) * LANE, 0, gapZ(j)]
      const k = 0.22 * fog(p) * clamp01(1 - Math.abs(i - 0.5) / (LANES + 1.5))
      if (k > 0.01) dots.add(px(p), 2.4, COL.film, k * A)
    }

  // ---- the strips part at the pair's gap ----
  const partZ = (lane: number, jj: number) => {
    if (s.open <= 0.001 || (lane !== HERO_LANE && lane !== GRIP_LANE)) return 0
    const e = smooth(s.open) * OPEN_DZ * 0.5
    return jj <= HERO_J0 + PAIR_K ? -e : e
  }

  // ---- a frame: outline, film margins with sprocket holes, the drawn picture ----
  const drawFrame = (f: Frame, c: V3, sc: Strokes, sh: Hair, inten: number, ghost?: { k: number; inten: number }) => {
    const toW = frameToWorld(c)
    const apparent = scale(c) * FW
    const robot = f.source !== 'human'
    const across = f.source === 'humanoid' // the humanoid's strip runs along x
    const fc = robot ? mixc(COL.film, COL.robot, 0.55) : mixc(COL.film, COL.human, 0.25)
    const span = across ? FW + HGAP : PITCH
    if (inten > 0.003) {
      const corners = [toW([0, 0]), toW([ASPECT, 0]), toW([ASPECT, 1]), toW([0, 1])].map(px)
      const fw = W(c, 0.0028, 0.5, 1.8)
      for (let i = 0; i < 4; i++) sc.seg(corners[i], corners[(i + 1) % 4], fw, fc, 0.6 * inten)
      // film margins: edge lines and sprocket holes
      const edges: [V3, V3][] = across
        ? [[[c[0] - span / 2, 0, c[2] - FD / 2 - MARGIN], [c[0] + span / 2, 0, c[2] - FD / 2 - MARGIN]], [[c[0] - span / 2, 0, c[2] + FD / 2 + MARGIN], [c[0] + span / 2, 0, c[2] + FD / 2 + MARGIN]]]
        : [[[c[0] - FW / 2 - MARGIN, 0, c[2] - PITCH / 2], [c[0] - FW / 2 - MARGIN, 0, c[2] + PITCH / 2]], [[c[0] + FW / 2 + MARGIN, 0, c[2] - PITCH / 2], [c[0] + FW / 2 + MARGIN, 0, c[2] + PITCH / 2]]]
      for (const [a, b] of edges) sh.seg(px(a), px(b), fc, 0.5 * inten)
      if (apparent > 70) {
        const hk = 0.42 * inten * clamp01((apparent - 70) / 80)
        const hw = 0.028
        const hd = 0.046
        for (let side = 0; side < 2; side++)
          for (let q = 0; q < 4; q++) {
            const along = -span / 2 + (span * (q + 0.5)) / 4
            const ctr: V3 = across ? [c[0] + along, 0, c[2] + (side ? 1 : -1) * (FD / 2 + MARGIN / 2)] : [c[0] + (side ? 1 : -1) * (FW / 2 + MARGIN / 2), 0, c[2] + along]
            const [ex, ez] = across ? [hd, hw] : [hw, hd]
            const P = [px([ctr[0] - ex, 0, ctr[2] - ez]), px([ctr[0] + ex, 0, ctr[2] - ez]), px([ctr[0] + ex, 0, ctr[2] + ez]), px([ctr[0] - ex, 0, ctr[2] + ez])]
            for (let i = 0; i < 4; i++) sc.seg(P[i], P[(i + 1) % 4], W(c, 0.0022, 0.5, 1.4), fc, hk)
          }
      }
    }
    if (apparent < 16) return
    const detail = clamp01((apparent - 16) / 40)
    const sw = W(c, 0.004, 0.55, 2.8)
    if (inten > 0.003) {
      const subjCol = robot ? COL.robot : COL.human
      for (const p of subjectPolys(f.subject, f.obj, f.motion, f.k)) {
        if (p.part === 'detail' && apparent < 90) continue
        const col = p.part === 'object' ? COL.object : p.part === 'table' ? COL.film : subjCol
        const k = (p.part === 'detail' ? 0.6 : p.part === 'table' ? 0.5 : 0.92) * inten * (p.part === 'table' ? 1 : 0.5 + 0.5 * detail)
        for (let i = 0; i < p.pts.length - 1; i++) {
          const cl = clipSeg(p.pts[i], p.pts[i + 1])
          if (!cl) continue
          sc.seg(px(toW(cl[0])), px(toW(cl[1])), p.part === 'detail' || p.part === 'table' ? sw * 0.7 : sw, col, k)
        }
      }
    }
    if (ghost && ghost.inten > 0.003) {
      // the decoder's redraw: the earlier frame's picture, carried by the code onto the later pose (dashed)
      for (const p of subjectPolys(f.subject, f.obj, f.motion, ghost.k)) {
        if (p.part === 'detail' || p.part === 'table') continue
        for (let i = 0; i < p.pts.length - 1; i++) {
          if (i % 2 === 1) continue
          const cl = clipSeg(p.pts[i], p.pts[i + 1])
          if (!cl) continue
          front.seg(px(toW(cl[0])), px(toW(cl[1])), sw * 1.1, COL.gold, 0.95 * ghost.inten)
        }
      }
    }
  }

  /**
   * A slot glyph centred at c: empty (a dashed rule), recorded (blue bars on a solid rule) or inferred
   * (a gold code: stems with beads and the envelope through them). `across` lays it along z.
   */
  const slot = (c: V3, kind: 'empty' | 'recorded' | 'latent', vals: number[], inten: number, sc: Strokes, sh: Hair, sd: Dots, grow = 1, across = false, halfW = 0.36) => {
    if (inten <= 0.003) return
    const half = across ? FD * 0.42 : halfW
    const ppu = scale(c)
    const at = (a: number, b: number): V3 => (across ? [c[0] + b, 0, c[2] + a] : [c[0] + a, 0, c[2] - b])
    if (kind === 'empty') {
      const n = 11
      for (let i = 0; i < n; i++) {
        const a0 = -half + (2 * half * i) / n
        sc.seg(px(at(a0, 0)), px(at(a0 + half / n, 0)), W(c, 0.003, 0.5, 2), COL.muted, 0.6 * inten)
      }
      return
    }
    const col = kind === 'recorded' ? COL.recorded : COL.gold
    const maxL = GAP * 0.34
    if (kind === 'recorded') {
      sc.seg(px(at(-half, -maxL * 0.55)), px(at(half, -maxL * 0.55)), W(c, 0.004, 0.6, 2.4), col, 0.8 * inten)
      for (let i = 0; i < BARS; i++) {
        const a = -half * 0.88 + (2 * half * 0.88 * i) / (BARS - 1)
        sc.seg(px(at(a, -maxL * 0.55)), px(at(a, -maxL * 0.55 + maxL * 1.25 * vals[i])), W(c, 0.02, 0.9, 9), col, 0.85 * inten)
      }
      return
    }
    sh.seg(px(at(-half, 0)), px(at(half, 0)), col, 0.45 * inten)
    const tips: Px[] = []
    for (let i = 0; i < BARS; i++) {
      const a = -half * 0.88 + (2 * half * 0.88 * i) / (BARS - 1)
      const tip = px(at(a, maxL * vals[i] * grow))
      sc.seg(px(at(a, 0)), tip, W(c, 0.0045, 0.6, 2.2), col, 0.8 * inten)
      sd.add(tip, Math.max(2.5, Math.min(14, ppu * 0.022)), col, 0.95 * inten)
      tips.push(tip)
    }
    // the envelope: a smooth line through the beads (Catmull-Rom)
    for (let i = 0; i < tips.length - 1; i++) {
      const p0 = tips[Math.max(0, i - 1)]
      const p1 = tips[i]
      const p2 = tips[i + 1]
      const p3 = tips[Math.min(tips.length - 1, i + 2)]
      let prev = p1
      for (let k = 1; k <= 6; k++) {
        const t = k / 6
        const t2 = t * t
        const t3 = t2 * t
        const q: Px = [0, 1].map((d) => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)) as Px
        sc.seg(prev, q, W(c, 0.0035, 0.5, 1.8), col, 0.55 * inten)
        prev = q
      }
    }
  }

  // ---- the archive of human video ----
  const playOf = (lane: number, j: number) => {
    const ph = J_FAR - 4 + ((s.t / (T / 6) + hash(lane, 2, 2)) % 1) * (J_NEAR - J_FAR + 8)
    return Math.exp(-((j - ph) ** 2) / 1.6)
  }
  const gripX = GRIP_LANE * LANE + (1 - smooth(s.grip)) * 4.6
  const gripRange = () => [lerp(HERO_J0, J_FAR, smooth(s.gripLen)), lerp(HERO_J0 + 3, J_NEAR, smooth(s.gripLen))]
  const pairActive = s.point > 0.001 || s.bloom > 0.001
  for (const f of ARCHIVE.frames) {
    const hero = f.clip === HERO_CLIP.id
    const pair = hero && (f.k === PAIR_K || f.k === PAIR_K + 1)
    const c: V3 = [f.c[0], 0, f.c[2] + partZ(f.lane, f.j)]
    const dimK = pair ? 1 : hero ? 1 - 0.5 * s.dim : 1 - 0.82 * s.dim
    const boost = hero ? s.focus * (pair ? 0.5 : 0.22) : 0
    const base = (0.34 + 0.3 * playOf(f.lane, f.j) + boost) * fog(c) * dimK * A
    drawFrame(f, c, back, hair, base)
    if (!f.slotAfter) continue
    const isHeroSlot = hero && f.k === PAIR_K
    const gp: V3 = [f.c[0], 0, gapZ(f.j) + (isHeroSlot ? 0 : partZ(f.lane, f.j + 0.5))]
    const sk = fog(gp) * dimK * A
    let g = s.gold
    if (s.wave >= 0) {
      const d = Math.hypot(f.c[0], (gapZ(f.j) - HERO_SLOT_Z) * 0.8)
      g = Math.max(g, clamp01((s.wave * 20 - d) / 2.4))
    }
    if (isHeroSlot) {
      g = Math.max(g, s.heroGold)
      if (pairActive) continue // drawn with the pair below
    }
    const e = smooth(g)
    slot(gp, 'empty', [], s.empty * (1 - e) * sk, back, hair, dots)
    if (e > 0.003) slot(gp, 'latent', latentCode(f.motion.kind, isHeroSlot ? -1 : f.clip), e * sk * (isHeroSlot ? 1 : 0.85), back, hair, dots, 0.3 + 0.7 * e)
  }

  // ---- a pair: encoder threads to a point between the frames, the code, the decoder's redraw ----
  const pairOf = (frames: Frame[], x: number, threads: number, point: number, bloom: number, withGhost: boolean, inten: number) => {
    const fa = frames[PAIR_K]
    const fb = frames[PAIR_K + 1]
    const ca: V3 = [x, 0, fa.c[2] + partZ(fa.lane, fa.j)]
    const cb: V3 = [x, 0, fb.c[2] + partZ(fb.lane, fb.j)]
    const P: V3 = [x, 0, gapZ(fa.j)]
    const ta = frameToWorld(ca)
    const tb = frameToWorld(cb)
    const ka = keyPoints(fa.subject, fa.obj, fa.motion, fa.k)
    const kb = keyPoints(fb.subject, fb.obj, fb.motion, fb.k)
    const subj = fa.source === 'human' ? COL.human : COL.robot
    if (threads > 0.003) {
      // string art: the whole of both pictures is read (a grid of samples, faint) and squeezed to one point;
      // the samples on the moving body, where the pictures differ, carry the light
      for (let side = 0; side < 2; side++) {
        const ks = side === 0 ? ka : kb
        const tw = side === 0 ? ta : tb
        const samples: { q: [number, number]; body: boolean }[] = []
        for (let gu = 0; gu < 9; gu++) for (let gv = 0; gv < 6; gv++) samples.push({ q: [0.1 + ((ASPECT - 0.2) * gu) / 8, 0.1 + (0.8 * gv) / 5], body: false })
        ks.forEach((q) => samples.push({ q, body: true }))
        samples.forEach(({ q, body }, i) => {
          const a = tw(q)
          const lag = 0.5 * hash(i, 7, side + (fa.source === 'human' ? 0 : 5))
          const reach = clamp01((threads - lag) / (1 - lag))
          if (reach <= 0) return
          const ctrl: V3 = [lerp(a[0], P[0], 0.7), 0, lerp(a[2], P[2], 0.45)]
          const steps = 14
          const k0 = (body ? 0.4 : 0.11) * inten * A
          let prev = px(a)
          for (let k = 1; k <= steps; k++) {
            const u = (k / steps) * reach
            const w0 = (1 - u) * (1 - u)
            const w1 = 2 * u * (1 - u)
            const w2 = u * u
            const p = px([w0 * a[0] + w1 * ctrl[0] + w2 * P[0], 0, w0 * a[2] + w1 * ctrl[2] + w2 * P[2]])
            const u0 = ((k - 1) / steps) * reach
            const c0 = body ? mixc(subj, COL.gold, u0) : mixc(COL.film, COL.gold, u0 * u0)
            const c1 = body ? mixc(subj, COL.gold, u) : mixc(COL.film, COL.gold, u * u)
            frontHair.seg(prev, p, c0, k0, c1, k0)
            prev = p
          }
        })
      }
    }
    if (point > 0.003) {
      const p = px(P)
      frontDots.add(p, scale(P) * 0.11 * point * (1 - 0.7 * bloom), COL.gold, 0.35 * A * inten)
      frontDots.add(p, Math.max(6, scale(P) * 0.032), COL.gold, A * inten * point * (1 - 0.5 * bloom))
    }
    // the hero's code is exact (it is also the opening frame's); another body's is similar, not identical
    const code = fa.source === 'human' ? latentCode(fa.motion.kind) : latentCode(fa.motion.kind, 913, 0.42)
    if (bloom > 0.003) slot(P, 'latent', code, smooth(bloom) * A * inten, front, frontHair, frontDots, smooth(bloom))
    if (withGhost && s.ghost >= 0) {
      const gk = Math.sin(Math.PI * Math.min(1, s.ghost * 1.06))
      const gi = (0.3 + 0.7 * gk) * A * inten
      const kk = lerp(fa.k, fb.k, smooth(s.ghost))
      drawFrame(fb, cb, front, frontHair, 0, { k: kk, inten: gi })
      // the decoder reads the code: hairlines from the code into the redrawn picture
      keyPoints(fb.subject, fb.obj, fb.motion, kk).forEach((q, i) => {
        if (i % 3 !== 0) return
        frontHair.seg(px(P), px(tb(q)), COL.gold, 0.4 * gi * (1 - 0.6 * smooth(s.ghost)), COL.gold, 0.06 * gi)
      })
    }
    return P
  }
  const heroFrames = ARCHIVE.frames.filter((f) => f.clip === HERO_CLIP.id)
  const heroP = s.threads > 0.003 || pairActive || s.ghost >= 0 ? pairOf(heroFrames, 0, s.threads, s.point, s.bloom, true, 1) : null

  // ---- the robot arm strip, sliding in over the next lane (fills hide the lane beneath) ----
  let gripP: V3 | null = null
  if (s.grip > 0.003) {
    const ga = A * smooth(clamp01(s.grip * 1.6))
    const [lo, hi] = gripRange()
    for (const f of GRIP_FRAMES) {
      const vis = clamp01(Math.min(f.j - lo + 1, hi - f.j + 1))
      if (vis <= 0) continue
      const c: V3 = [gripX, 0, f.c[2] + partZ(GRIP_LANE, f.j)]
      const half = FW / 2 + MARGIN + 0.03
      const q = [[c[0] - half, 0, c[2] - PITCH / 2 - 0.012], [c[0] + half, 0, c[2] - PITCH / 2 - 0.012], [c[0] + half, 0, c[2] + PITCH / 2 + 0.012], [c[0] - half, 0, c[2] + PITCH / 2 + 0.012]].map((p) => px(p as V3))
      if (ga * vis > 0.45) fills.quad(q)
      const isPair = f.j === HERO_J0 + PAIR_K || f.j === HERO_J0 + PAIR_K + 1
      const dimK = isPair ? 1 : 1 - 0.5 * s.dim
      drawFrame(f, c, front, frontHair, (0.4 + 0.3 * playOf(GRIP_LANE, f.j)) * fog(c) * ga * vis * dimK)
      if (!f.slotAfter) continue
      const gp: V3 = [gripX, 0, gapZ(f.j) + partZ(GRIP_LANE, f.j + 0.5)]
      const isHeroSlot = f.j === HERO_J0 + PAIR_K
      const k = fog(gp) * ga * vis * dimK
      // the recorded command sits on the near side of the gap; its inferred code, when shown, on the far side
      slot([gp[0], 0, gp[2] + GAP * 0.2], 'recorded', recordedCode(f.j * 13 + 5), s.recorded * k * 0.9, front, frontHair, frontDots)
      if (!isHeroSlot && s.gold > 0.003) slot([gp[0], 0, gp[2] - GAP * 0.12], 'latent', latentCode(f.motion.kind, f.clip), 0.7 * smooth(s.gold) * k, front, frontHair, frontDots, 0.6)
    }
    const gf = GRIP_FRAMES.filter((f) => f.j >= HERO_J0 && f.j <= HERO_J0 + 3)
    if (s.gripThreads > 0.003 || s.gripPoint > 0.003 || s.gripBloom > 0.003) gripP = pairOf(gf, gripX, s.gripThreads, s.gripPoint, s.gripBloom, false, ga)
  }
  if (s.same > 0.003 && heroP && gripP) {
    // one move, two bodies: a dotted gold hairline joining their similar codes
    const a = px([heroP[0] + 0.42, 0, heroP[2]])
    const b = px([gripP[0] - 0.42, 0, gripP[2]])
    const n = 14
    for (let i = 0; i < n; i++) {
      if (i / n > s.same) break
      front.seg([lerp(a[0], b[0], i / n), lerp(a[1], b[1], i / n)], [lerp(a[0], b[0], (i + 0.45) / n), lerp(a[1], b[1], (i + 0.45) / n)], 1.8, COL.gold, 0.75 * A)
    }
  }

  // ---- the far end: the humanoid's own short strip of demonstrations ----
  if (s.humanoidStrip > 0.003) {
    const ha = A * s.humanoidStrip
    for (const f of HUMANOID_FRAMES) {
      drawFrame(f, f.c, back, hair, (0.6 + 0.25 * playOf(99, f.k * 3)) * fog(f.c) * ha)
      if (f.slotAfter) slot(humanoidGap(f.k), 'recorded', recordedCode(f.k * 7 + 1), s.recorded * fog(f.c) * ha, back, hair, dots, 1, false, 0.3)
    }
  }

  // ---- actions rise through their body's ring into the humanoid ----
  const rise = (list: { pts: V3[]; phase: number }[], col: Rgb, k: number, period: number) => {
    if (k <= 0.003) return
    for (const r of list) {
      const n = r.pts.length - 1
      const u = (((s.t / period + r.phase) % 1) + 1) % 1
      // the path itself, faint and brightening toward the ring, so the paths read as one gathering
      for (let i = 0; i < n; i++) {
        const v = i / n
        hair.seg(px(r.pts[i]), px(r.pts[i + 1]), col, 0.16 * v * v * k * A * fog(r.pts[i]))
      }
      const f = u * n
      const i = Math.min(n - 1, Math.floor(f))
      const p = lerp3(r.pts[i], r.pts[i + 1], f - i)
      const env = Math.sin(Math.PI * Math.min(1, u * 1.02)) * k * A * fog(p)
      dots.add(px(p), Math.max(3, Math.min(11, scale(p) * 0.045)), col, 0.9 * env)
      // a short trail behind the bead
      const back3 = lerp3(r.pts[Math.max(0, i - 2)], r.pts[i], f - i)
      hair.seg(px(back3), px(p), col, 0.1 * env, col, 0.6 * env)
    }
  }
  rise(RISE.video, COL.gold, s.riseVideo, T / 10)
  rise(RISE.humanoid, COL.recorded, s.riseHumanoid, T / 12)
  rise(RISE.arm, COL.recorded, s.riseArm, T / 10)
  const ring = (c: V3, col: Rgb, k: number) => {
    if (k <= 0.003) return
    const P: Px[] = []
    for (let i = 0; i <= 48; i++) {
      const a = Math.PI / 2 - (i / 48) * Math.PI * 2
      P.push(px([c[0] + RING_R * Math.cos(a), c[1] + RING_R * Math.sin(a), c[2]]))
    }
    const reach = clamp01(k * 1.15)
    back.poly(P, () => W(c, 0.018, 1, 3.6), () => col, (u) => (u <= reach ? 0.95 : 0) * A * fog(c))
    dots.add(px(c), scale(c) * 0.3 * k, col, 0.05 * k * A)
  }
  if (s.humanoid > 0.003) {
    const at = HUMANOID_AT
    const k = 0.75 * s.humanoid * fog(at) * A
    for (const poly of HUMANOID) {
      const P = poly.map(([x, y]) => px([at[0] + x * HUMANOID_SCALE, at[1] + y * HUMANOID_SCALE, at[2]]))
      back.poly(P, () => W(at, 0.0055, 0.7, 2.2), () => mixc(COL.robot, COL.ink, 0.55 + 0.3 * s.glow), () => k * (1 + 0.4 * s.glow))
    }
    if (s.glow > 0.003) {
      dots.add(px(CORE_PT), scale(CORE_PT) * 0.55, mixc(COL.gold, COL.ink, 0.4), 0.22 * s.glow * A)
      dots.add(px(CORE_PT), Math.max(6, scale(CORE_PT) * 0.07), COL.ink, 0.85 * s.glow * A)
    }
  }
  ring(RINGS.video, COL.gold, s.ringVideo)
  ring(RINGS.humanoid, COL.recorded, s.ringHumanoid)
  ring(RINGS.arm, COL.recorded, s.ringArm)
  return out
}

/** The world inside a FlatStage: back strokes, hairlines and dots; then fills; then the front layer. */
export const WorldStage: React.FC<{ state: WorldState; pose: Pose; bloom?: number }> = ({ state, pose, bloom = 1.0 }) => {
  const b = buildWorld(state, pose)
  return (
    <FlatStage bloom={bloom} threshold={0.22}>
      <HairMesh buf={b.hair} order={1} />
      <StrokeMesh buf={b.back} order={2} />
      <DotMesh buf={b.dots} order={3} />
      <FillMesh buf={b.fills} order={4} color={palette.ground} opacity={1} />
      <StrokeMesh buf={b.front} order={5} />
      <HairMesh buf={b.frontHair} order={6} />
      <DotMesh buf={b.frontDots} order={7} />
    </FlatStage>
  )
}

/** Screen positions of a few anchors, for labels. */
export function anchors(pose: Pose) {
  const { px } = projector(pose)
  return {
    heroCode: px([0, 0, HERO_SLOT_Z]),
    gripCode: px([GRIP_LANE * LANE, 0, HERO_SLOT_Z]),
    humanoidStrip: px([HUMANOID_FRAMES[2].c[0] + FW / 2 + 0.1, 0, HUMANOID_FRAMES[2].c[2]]),
    ringVideo: px(RINGS.video),
    ringArm: px(RINGS.arm),
    head: px([HUMANOID_AT[0], 2.0 * HUMANOID_SCALE, HUMANOID_AT[2]]),
    px,
  }
}
