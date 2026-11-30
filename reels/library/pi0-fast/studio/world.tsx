/**
 * The FAST world for one frame. Everything is resolved by the caller (the reel or a styleframe);
 * this file only draws:
 *   panel      one second of the elbow (dashed target, beads at the sampling rate, the ember line the
 *              model predicts) over a time axis, the shoulder faint behind it
 *   tape       per-step bin tokens of the elbow as fine blue ticks in the band; twelve of them open
 *              into numerals, and their copies test 'same as last'
 *   waterfall  the motion peeled into cosine lanes receding in depth, lane j = frequency j / 2 of
 *              joint j % 2, the flattening order front to back; rounding darkens the zero lanes
 *   band       survivors rise as integers, then fold into seven pale-cyan capsules
 *   arm        a fine-line two-link arm that follows the ember line
 */
import { FONT } from '@lineage/fonts'
import { hex, palette } from '@lineage/palette'
import { FlatStage, GlowLine } from '@lineage/three'
import React from 'react'
import {
  BAND, CAPSULES, LANES, PANEL, type Rgb, type V2, armPose, armStand, bins, capsulePts, capsuleSlots, circlePts, clamp01, elbow,
  flattened, JOINTS, laneOf, lerp, numeralSlots, partial, place, smooth, spectra, toPx,
} from './geometry'
import { Fills, Lines, PtBuf, SegBuf, Sprites, TriBuf } from './gl'

export const FAST_CYAN = '#A3EDFF' // site: --rep-tokens-learned-stroke (compressed tokens)
export const C = {
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  ember: hex(palette.ember),
  bins: hex(palette.tokens), // site: --rep-tokens-discrete-stroke (per-step bins)
  fast: hex(FAST_CYAN),
  fastFill: hex('#7CC6F0'), // site: --rep-tokens-learned (the same family, more saturated)
  hair: hex('#2A3550'),
  ground: hex(palette.ground),
}
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const mixRgb = (a: Rgb, b: Rgb, u: number): Rgb => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]

export type WorldFrame = {
  alpha: number // whole-world fade (the chart replaces the drawing)
  tilt: number // 0 flat panel, 1 waterfall
  axis: number
  target: number
  rate: number // samples per second
  beads: number
  pred: { amount: number; collapse: number; kMax: number | null; ghosts: number }
  playhead: number // motion time in [0, 1]
  playheadAlpha: number
  tape: number
  tapeFill: number // fraction of the tape written (left to right)
  zoom: { open: number; ghost: number; rings: number }
  peel: number
  rounding: number
  laneAlpha: number
  rise: number
  merge: number
  capsules: number
  lit: number // capsules lit so far (fractional)
  arm: number
  armQ: [number, number] // shoulder, elbow
}

/** Twelve consecutive elbow tokens at 800 a second with exactly three changes: the problem's close-up. */
export const ZOOM_N = 12
const ZOOM_RATE = 800
export const zoomWindow = (() => {
  const b = bins(elbow, ZOOM_RATE)
  for (let i = 560; i < b.length - ZOOM_N; i++) {
    let changes = 0
    for (let j = i + 1; j < i + ZOOM_N; j++) if (b[j] !== b[j - 1]) changes++
    if (changes === 3) return { start: i, tokens: b.slice(i, i + ZOOM_N) }
  }
  return { start: 560, tokens: b.slice(560, 560 + ZOOM_N) }
})()

const ZOOM_SLOTS: V2[] = Array.from({ length: ZOOM_N }, (_, i) => [lerp(BAND.x0 + 0.25, BAND.x1 - 0.25, i / (ZOOM_N - 1)), BAND.y])

/** The ember line's value for joint j at time t. */
export function predicted(f: WorldFrame, joint: number, t: number): number {
  const x = JOINTS[joint](t)
  if (f.pred.kMax !== null) return partial(joint, t, f.pred.kMax)
  const c = f.pred.collapse
  if (c <= 0) return x
  const x0 = JOINTS[joint](0.5 / ZOOM_RATE)
  // a degraded fit on the way to a flat copy of the first value
  const wobble = 0.22 * c * (1 - c) * Math.sin(2 * Math.PI * (1.3 * t + 0.15 * joint))
  return x0 + (x - x0) * (1 - c) + wobble
}

export const FastWorld: React.FC<{ f: WorldFrame; overlay?: React.ReactNode; gl?: React.ReactNode }> = ({ f, overlay, gl }) => {
  const A = clamp01(f.alpha)
  const segs = new SegBuf() // on top
  const deep = new SegBuf() // waterfall strands, hidden behind nearer skirts
  const tris = new TriBuf()
  const pts = new PtBuf()
  const S = spectra()
  const u = f.tilt
  const NT = 120 // samples per drawn curve
  const P3 = (t: number, v: number, d: number, z = 2): [number, number, number] => {
    const p = place(t, v, d, u)
    return [p[0], p[1], z]
  }

  // ---- time axis ----
  const axisA = f.axis * A * (1 - u)
  if (axisA > 0.003) {
    const y = PANEL.axis
    segs.seg([PANEL.x0, y, 2], [PANEL.x1, y, 2], k3(C.hair, 2.4 * axisA))
    for (let i = 0; i <= 10; i++) {
      const x = lerp(PANEL.x0, PANEL.x1, i / 10)
      const h = i % 5 === 0 ? 0.09 : 0.045
      segs.seg([x, y, 2], [x, y + h, 2], k3(C.hair, 2.4 * axisA))
    }
  }

  // ---- target curves (dashed) ----
  const tgt = f.target * A
  if (tgt > 0.003) {
    for (const joint of [1, 0]) {
      const line = Array.from({ length: 161 }, (_, i) => P3(i / 160, JOINTS[joint](i / 160), 0, 2.1))
      const k = joint === 0 ? 0.62 + 0.3 * u : 0.22 * (1 - u)
      if (k > 0.003) segs.dashed(line, () => k3(C.ink, k * tgt), 2, 2)
      // while the view tilts, the elbow's second of motion itself becomes the luminous subject
      if (joint === 0 && u > 0.01) segs.poly(line, () => k3(C.ink, 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.15)) ** 0.7 * (1 - 0.6 * f.peel) * tgt))
    }
  }

  // ---- beads at the sampling rate ----
  const beadA = f.beads * A
  if (beadA > 0.003) {
    const n = Math.round(f.rate)
    const grow = Math.log(f.rate / 50) / Math.log(16)
    const size = lerp(8.5, 2.6, clamp01(grow))
    const k = Math.min(1, Math.pow(50 / f.rate, 0.55)) * 0.9 * beadA
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      pts.add(P3(t, elbow(t), 0, 2.2), k3(C.ink, k), size)
    }
  }

  // ---- the ember line: what the model predicts ----
  const pa = f.pred.amount * A
  if (pa > 0.003) {
    if (f.pred.kMax !== null && f.pred.ghosts > 0) {
      // filigree: every earlier, coarser rebuild stays as a faint line
      for (let m = 1; m < Math.floor(f.pred.kMax); m++) {
        const line = Array.from({ length: NT + 1 }, (_, i) => P3(i / NT, partial(0, i / NT, m), 0, 2.05))
        segs.poly(line, () => k3(C.ember, 0.16 * f.pred.ghosts * pa))
      }
    }
    const line = Array.from({ length: NT + 1 }, (_, i) => P3(i / NT, predicted(f, 0, i / NT), 0, 2.3))
    segs.poly(line, () => k3(C.ember, 0.95 * pa))
    // the same line, a hair thicker
    segs.poly(line.map(([x, y, z]) => [x, y + 0.009, z] as [number, number, number]), () => k3(C.ember, 0.45 * pa))
    if (f.playheadAlpha > 0) {
      const t = f.playhead
      const p = P3(t, predicted(f, 0, t), 0, 2.4)
      pts.add(p, k3(C.ember, 1.0 * pa * f.playheadAlpha), 15)
      const q = P3(t, 0, 0, 2)
      segs.seg([q[0], PANEL.axis, 2], [q[0], p[1] - 0.08, 2], k3(C.ember, 0.18 * pa * f.playheadAlpha * (1 - u)))
    }
  }

  // ---- the tape of per-step bin tokens ----
  const tapeA = f.tape * A
  const zoomOpen = smooth(f.zoom.open)
  if (tapeA > 0.003) {
    const n = Math.round(f.rate)
    const written = Math.floor(n * clamp01(f.tapeFill))
    const zStart = Math.round((zoomWindow.start / ZOOM_RATE) * n)
    const tb = bins(elbow, n)
    // a token that differs from the one before it is bright; a repeat is barely there
    const dimTick = 0.05 * Math.pow(50 / n, 0.2)
    for (let i = 0; i < written; i++) {
      const x = lerp(BAND.x0, BAND.x1, (i + 0.5) / n)
      const inZoom = n === ZOOM_RATE && i >= zStart && i < zStart + ZOOM_N
      if (inZoom && zoomOpen > 0) continue
      const dim = 1 - 0.97 * zoomOpen
      const news = i === 0 || tb[i] !== tb[i - 1]
      segs.seg([x, BAND.y - BAND.h, 2], [x, BAND.y + BAND.h, 2], k3(C.bins, (news ? 0.62 : dimTick) * tapeA * dim))
    }
    // the twelve opening ticks travel to their numeral slots
    if (zoomOpen > 0 && n === ZOOM_RATE) {
      for (let i = 0; i < ZOOM_N; i++) {
        const x0 = lerp(BAND.x0, BAND.x1, (zStart + i + 0.5) / n)
        const x = lerp(x0, ZOOM_SLOTS[i][0], zoomOpen)
        const h = BAND.h * (1 - 0.65 * zoomOpen)
        const yOff = -0.46 * zoomOpen
        segs.seg([x, BAND.y - h + yOff, 2], [x, BAND.y + h + yOff, 2], k3(C.bins, (0.9 - 0.5 * zoomOpen) * tapeA))
      }
      // a fan from the twelve samples on the curve to their tokens
      for (let i = 0; i < ZOOM_N; i++) {
        const t = (zoomWindow.start + i + 0.5) / ZOOM_RATE
        const a = P3(t, elbow(t), 0, 2)
        const b: [number, number, number] = [ZOOM_SLOTS[i][0], BAND.y - 0.72, 2]
        const fan = Array.from({ length: 13 }, (_, s) => [lerp(a[0], b[0], s / 12), lerp(a[1], b[1], s / 12), 2] as [number, number, number])
        segs.poly(fan, (q) => k3(C.bins, (0.05 + 0.2 * q) * zoomOpen * tapeA))
      }
      // rings under the slots where 'same as last' is right
      if (f.zoom.rings > 0) {
        for (let i = 1; i < ZOOM_N; i++) {
          if (zoomWindow.tokens[i] !== zoomWindow.tokens[i - 1]) continue
          const r = smooth((f.zoom.rings * ZOOM_N - (i - 1) * 0.6) / 1.2)
          if (r <= 0) continue
          const c: V2 = [ZOOM_SLOTS[i][0], BAND.y - 0.04]
          segs.poly2(circlePts(c, 0.3 + 0.08 * (1 - r), 40), 2, () => k3(C.ink, 0.55 * r * tapeA))
        }
      }
    }
  }

  // ---- the waterfall of cosine lanes ----
  const peel = f.peel
  if (peel > 0.001 && f.laneAlpha * A > 0.003) {
    const LA = f.laneAlpha * A
    const maxRaw = Math.max(...S.map((s) => Math.max(...s.raw.map(Math.abs))))
    // the motion's own skirt (depth 0) hides lanes passing behind it
    if (u > 0.02) {
      const sk = 0.5 * u
      for (let i = 0; i < NT; i++) {
        const a = P3(i / NT, elbow(i / NT), 0, 1.0)
        const b = P3((i + 1) / NT, elbow((i + 1) / NT), 0, 1.0)
        tris.quad([a[0], a[1], 1.0], [b[0], b[1], 1.0], [b[0], b[1] - sk, 1.0], [a[0], a[1] - sk, 1.0], C.ground)
      }
    }
    for (let j = LANES - 1; j >= 0; j--) {
      const { k, joint } = laneOf(j)
      const stag = clamp01((peel - (j / LANES) * 0.55) / 0.45)
      const pj = smooth(stag)
      if (pj <= 0.001) continue
      const raw = S[joint].raw[k]
      const isZero = S[joint].ints[k] === 0
      // rounding sweeps from the far lanes to the near ones
      const at = 1 - j / LANES
      const r = smooth((f.rounding - at * 0.7) / 0.3)
      const amp = lerp(S[joint].amp[k], S[joint].ampRounded[k], r)
      const d = (j + 1) * pj
      const before = 0.07 + 0.85 * Math.pow(Math.abs(raw) / maxRaw, 0.42)
      const after = isZero ? 0.018 : 0.32 + 0.68 * Math.pow(Math.abs(raw) / maxRaw, 0.35)
      const bright = lerp(before, after, r) * (joint === 0 ? 1 : 0.62) * LA
      const color = mixRgb(C.ink, isZero ? C.hair : C.fastFill, r)
      const z = 1 - 0.012 * d
      const line: [number, number, number][] = []
      for (let i = 0; i <= NT; i++) {
        const t = i / NT
        const v = lerp(JOINTS[joint](t), amp * Math.cos(Math.PI * k * t), pj)
        line.push(P3(t, v, d, z + 0.004))
      }
      if (joint === 0) deep.poly(line, () => k3(color, bright))
      else deep.dashed(line, () => k3(color, bright), 1, 2)
      // skirt under the lane, in the ground colour
      if (u > 0.02) {
        const s = place(0.5, 0, d, u)[2]
        const sk = 0.42 * s * u * pj
        for (let i = 0; i < NT; i++) {
          const a = line[i]
          const b = line[i + 1]
          tris.quad([a[0], a[1] - 0.004, z], [b[0], b[1] - 0.004, z], [b[0], b[1] - sk, z], [a[0], a[1] - sk, z], C.ground)
        }
      }
      // the coefficient's bead at the lane's left end
      const beadPos = P3(-0.035, 0, d, z + 0.006)
      const big = Math.sqrt(Math.abs(lerp(raw, S[joint].ints[k], r)) / maxRaw)
      const flyFrom = beadPos
      if (!isZero && f.rise > 0) {
        // survivors fly up into the band in lane order
        const slots = numeralSlots(flattened().length + 1)
        const fr = smooth((f.rise - (j / 12) * 0.5) / 0.5)
        const to = slots[j]
        const p: [number, number, number] = [lerp(flyFrom[0], to[0], fr), lerp(flyFrom[1], to[1] - 0.02, fr) + 0.5 * Math.sin(Math.PI * fr), 2.5]
        if (fr < 0.98) pts.add(p, k3(color, (0.5 + 0.5 * bright) * (1 - fr * 0.6)), lerp(5 + 16 * big, 8, fr))
      } else {
        pts.add([beadPos[0], beadPos[1], 2.4], k3(color, Math.max(0.05, bright) * (isZero ? 1 - 0.85 * r : 1)), (4 + 18 * big) * place(0, 0, d, u)[2] ** 0.5)
      }
    }
  }

  // ---- the flattened integers fold into capsules ----
  const flat = flattened()
  const slots = numeralSlots(flat.length + 1)
  const caps = capsuleSlots()
  const merge = smooth(f.merge)
  const capA = f.capsules * A
  if (capA > 0.003) {
    caps.forEach((cs, i) => {
      // during the merge a capsule forms around its group, then slides to its slot
      const group = CAPSULES[i]
      const gx = group.length ? group.reduce((s, g) => s + slots[g][0], 0) / group.length : slots[flat.length][0] + 0.14
      const gw = group.length === 2 ? Math.abs(slots[group[1]][0] - slots[group[0]][0]) + 0.48 : group.length === 1 ? 0.48 : 0.78
      const form = f.merge >= 1 || f.merge <= 0 ? 1 : smooth((f.merge - i * 0.05) / 0.45)
      const slide = f.merge <= 0 ? 1 : smooth((f.merge - 0.45 - i * 0.03) / 0.45)
      const c: V2 = [lerp(gx, cs.c[0], slide), cs.c[1]]
      const w = lerp(gw, cs.w, slide)
      const lit = clamp01(f.lit - i)
      const glow = 0.55 + 0.45 * lit
      const outline = capsulePts(c, w, 0.4, 8)
      segs.poly2(outline, 2.6, () => k3(C.fast, glow * form * capA))
      // inner line: a capsule that has been read glows twice
      if (lit > 0) segs.poly2(capsulePts(c, w - 0.08, 0.32, 8), 2.6, () => k3(C.fast, 0.6 * lit * capA))
      // three fine strokes inside, the same for every capsule (no fake ids)
      for (let s = -1; s <= 1; s++) segs.seg([c[0] + s * 0.12, c[1] - 0.07, 2.6], [c[0] + s * 0.12, c[1] + 0.07, 2.6], k3(C.fast, (0.25 + 0.35 * lit) * form * capA * slide))
      // a read capsule sends light down to the motion
      if (lit > 0 && lit < 1) {
        const yTop = c[1] - 0.22
        const yBot = place(0.5, 0, 0, u)[1] + 0.95
        const head = lerp(yTop, yBot, smooth(lit))
        segs.seg([c[0], yTop, 2.5], [c[0], head, 2.5], k3(C.fast, 0.45 * (1 - lit) * capA), k3(C.fast, 0.9 * (1 - lit) * capA))
      }
    })
  }

  // ---- the arm ----
  const armA = f.arm * A
  const pose = armPose(f.armQ[0], f.armQ[1])
  const glow = (line: V2[], color: string, width: number, opacity: number, key: string) =>
    opacity > 0.003 ? <GlowLine key={key} points={line.map(([x, y]) => [x, y, 3] as [number, number, number])} color={color} width={width} opacity={clamp01(opacity)} /> : null
  if (armA > 0.003) {
    pts.add([pose.shoulder[0], pose.shoulder[1], 3.2], k3(C.ink, 0.8 * armA), 13)
    pts.add([pose.elbow[0], pose.elbow[1], 3.2], k3(C.ember, 0.95 * armA), 14)
    pts.add([pose.wrist[0], pose.wrist[1], 3.2], k3(C.ink, 0.7 * armA), 10)
  }

  // ---- overlays (HTML) ----
  const html: React.ReactNode[] = []
  if (axisA > 0.01) {
    for (const [t, s] of [[0, '0 s'], [1, '1 s']] as const) {
      const [x, y] = toPx(lerp(PANEL.x0, PANEL.x1, t), PANEL.axis)
      html.push(<div key={`ax${s}`} style={{ position: 'absolute', left: x - 40, width: 80, top: y + 12, textAlign: 'center', fontFamily: FONT, fontSize: 24, fontWeight: 480, fontStretch: '82%', color: palette.muted, opacity: axisA }}>{s}</div>)
    }
  }
  if (zoomOpen > 0.01 && tapeA > 0.01) {
    const g = smooth(f.zoom.ghost)
    zoomWindow.tokens.forEach((v, i) => {
      const [x, y] = toPx(ZOOM_SLOTS[i][0], ZOOM_SLOTS[i][1])
      const same = i > 0 && v === zoomWindow.tokens[i - 1]
      html.push(<div key={`zn${i}`} style={{ position: 'absolute', left: x - 34, width: 68, top: y - 20, textAlign: 'center', fontFamily: FONT, fontSize: 31, fontWeight: 560, fontStretch: '86%', fontVariantNumeric: 'tabular-nums', color: palette.ink, opacity: zoomOpen * tapeA, textShadow: `0 0 10px ${palette.ground}` }}>{v}</div>)
      // the copy guess: each token's ghost slides one place right
      if (g > 0 && i < ZOOM_N - 1) {
        const [x2] = toPx(ZOOM_SLOTS[i + 1][0], 0)
        const gx = lerp(x, x2, g)
        html.push(<div key={`zg${i}`} style={{ position: 'absolute', left: gx - 34, width: 68, top: y - 74, textAlign: 'center', fontFamily: FONT, fontSize: 26, fontWeight: 480, fontStretch: '86%', fontVariantNumeric: 'tabular-nums', color: palette.muted, opacity: 0.85 * Math.min(1, g * 2) * tapeA }}>{v}</div>)
      }
      void same
    })
  }
  if (f.rise > 0 && capA < 1.01) {
    const show = clamp01(f.rise * 2 - 0.2) * (1 - smooth((f.merge - 0.35) / 0.35)) * A
    if (show > 0.01) {
      flat.forEach((e, i) => {
        const fr = smooth((f.rise - (i / 12) * 0.5) / 0.5)
        if (fr < 0.6) return
        const [x, y] = toPx(slots[i][0], slots[i][1])
        html.push(<div key={`fv${i}`} style={{ position: 'absolute', left: x - 36, width: 72, top: y - 20, textAlign: 'center', fontFamily: FONT, fontSize: 29, fontWeight: e.joint === 0 ? 600 : 460, fontStretch: '84%', fontVariantNumeric: 'tabular-nums', color: e.joint === 0 ? palette.ink : palette.muted, opacity: show * clamp01((fr - 0.6) / 0.4) }}>{e.value < 0 ? `−${-e.value}` : e.value}</div>)
      })
      const zr = smooth((f.rise - 0.75) / 0.25)
      if (zr > 0) {
        const [x, y] = toPx(slots[flat.length][0], slots[flat.length][1])
        html.push(<div key="fz" style={{ position: 'absolute', left: x - 18, width: 104, top: y - 18, fontFamily: FONT, fontSize: 25, fontWeight: 460, fontStretch: '80%', color: palette.muted, opacity: show * zr, whiteSpace: 'nowrap' }}>0 0 0 …</div>)
      }
    }
  }

  return (
    <>
      <FlatStage bloom={0.95} threshold={0.16}>
        <Fills buf={tris} cap={12000} color={palette.ground} />
        <Lines buf={deep} cap={9000} depth />
        <Lines buf={segs} cap={9000} />
        <Sprites buf={pts} cap={1000} />
        {armA > 0.003 && armStand().map((l, i) => glow(l, palette.muted, 1.4, (i === 1 ? 0.35 : 0.6) * armA, `st${i}`))}
        {glow([pose.shoulder, pose.elbow], palette.ink, 2.6, 0.9 * armA, 'l1')}
        {glow([pose.elbow, pose.wrist], palette.ink, 2.2, 0.9 * armA, 'l2')}
        {pose.fingers.map((l, i) => glow(l, palette.ink, 1.8, 0.85 * armA, `f${i}`))}
        {gl}
      </FlatStage>
      {html}
      {overlay}
    </>
  )
}
