/**
 * The SayCan world for one frame: the woven say-times-can surface with its skill beads, the threads
 * of say (from the request) and can (from the robot's camera), and the fine-line kitchen below.
 * Everything is resolved by the caller (the reel or a styleframe); this file only draws.
 */
import { FONT } from '@lineage/fonts'
import { hex, palette } from '@lineage/palette'
import { FlatStage, GlowLine } from '@lineage/three'
import React from 'react'
import {
  APPLE_R, type Cam, CAN_AT, COUNTER, FLOOR, type Pose, type Rgb, SPONGE, type V2, type V3, YOU_X,
  circlePts, clamp01, contour, kitchenLines, onFloor, onSurface, projector, robotLines, toPx,
} from './geometry'
import { Lines, PtBuf, SegBuf, Sprites } from './gl'

export const C = {
  say: hex(palette.ember),
  can: hex(palette.field),
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  object: hex(palette.object),
  hair: hex('#2A3550'),
}
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
const rgbCss = (c: Rgb, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`

export type Side = 'r' | 'l' | 'a' | 'b' | 'b2' | 'bl' | 'ar'
export type Bead = { say: number; can: number; alpha: number; color: Rgb; size: number; label?: string; labelAlpha?: number; side?: Side }
export type WorldFrame = {
  cam: Cam
  lift: number // 0 flat, 1 at product height
  grid: number // visibility of the threads
  reveal: number // 1 the whole square; 0 folded into its top edge (can = 1), the language model's line
  line: number // the top edge drawn as the say line
  weave: number // 0 uniform grid, 1 brightness follows the product
  contours: number
  frame: number // square outline and axes
  sayAxis: number // emphasis on the say axis (front edge)
  canAxis: number // emphasis on the can axis (left edge)
  beads: Bead[]
  dims: { say: number; can: number; alpha: number }[]
  stems: number
  ring: { bead: number; amount: number; flash: number } | null
  trace: { n: number; alpha: number } // visible plan points (fractional n fades the last one)
  tracePts: V2[]
  sayRays: { amount: number; phase: number }
  canRays: { amount: number; phase: number }
  request: V2 // px point the say threads leave from
  pose: Pose
  eye: number // robot camera light
  ghost: number // dashed apple at an empty gripper
  appleRing: number // dashed ring around the real apple
  kitchen: number
  alpha: number // whole-world fade (the chart replaces the drawing)
  overlay?: React.ReactNode
}

/** Dashed circle as separate short polylines. */
function dashedCircle(c: V2, r: number, dashes = 14): V2[][] {
  const out: V2[][] = []
  for (let i = 0; i < dashes; i++) {
    const a0 = (2 * Math.PI * i) / dashes
    const a1 = a0 + (Math.PI / dashes) * 1.1
    out.push(Array.from({ length: 5 }, (_, j) => [c[0] + r * Math.cos(a0 + ((a1 - a0) * j) / 4), c[1] + r * Math.sin(a0 + ((a1 - a0) * j) / 4)] as V2))
  }
  return out
}

export const SayCanWorld: React.FC<{ f: WorldFrame }> = ({ f }) => {
  const project = projector(f.cam)
  const P = (p: V3): [number, number, number] => {
    const s = project(p)
    return [s[0], s[1], 0]
  }
  const A = f.alpha
  const segs = new SegBuf()
  const pts = new PtBuf()
  const N = 34

  // ---- the woven surface: straight threads of equal say (warm) and equal can (cool) ----
  if (f.grid > 0 && f.reveal > 0.001) {
    const M = 10 // each straight thread in pieces, so its light can follow the product
    const lo = 1 - f.reveal
    for (let i = 0; i <= N; i++) {
      const v = i / N
      const edge = i === 0 || i === N ? 1.7 : 1
      const glowAt = (prod: number) => (0.04 + f.weave * 1.25 * prod ** 1.6) * edge * f.grid * A
      const show = clamp01((v - lo) / 0.06)
      for (let j = 0; j < M; j++) {
        const u0 = Math.max(lo, j / M)
        const u1 = (j + 1) / M
        // equal say (warm): can runs from the revealed edge to 1
        if (u1 > u0) segs.seg(P(onSurface(v, u0, f.lift)), P(onSurface(v, u1, f.lift)), k3(C.say, glowAt(v * u0)), k3(C.say, glowAt(v * u1)))
        // equal can (cool): say runs 0 -> 1, once its row is revealed
        if (show > 0) {
          const a0 = j / M
          const a1 = (j + 1) / M
          segs.seg(P(onSurface(a0, v, f.lift)), P(onSurface(a1, v, f.lift)), k3(C.can, glowAt(a0 * v) * show), k3(C.can, glowAt(a1 * v) * show))
        }
      }
    }
  }
  // ---- contours of equal product ----
  if (f.contours > 0) {
    for (let k = 1; k <= 9; k++) {
      const c = k / 10
      const line = contour(c).map(([x, y]) => P(onSurface(x, y, f.lift)))
      const b = (0.08 + 0.62 * c * c) * f.contours * A
      segs.poly(line, () => k3(C.ink, b))
    }
  }
  // ---- square outline and axes on the floor ----
  if (f.frame > 0) {
    const fl = (sv: number, c: number) => P(onFloor(sv, c))
    const lo = 1 - f.reveal
    const under = 1 - 0.8 * f.lift // the floor's far edges lie under the surface once it rises
    const hair = k3(C.hair, 2.2 * f.frame * A * under)
    if (f.reveal > 0.001) {
      segs.seg(fl(1, lo), fl(1, 1), hair)
      segs.seg(fl(0, 1), fl(1, 1), hair)
      segs.seg(fl(0, lo), fl(0, 1), k3(C.can, (0.28 + 0.7 * f.canAxis) * f.frame * A))
    }
    const front = clamp01((f.reveal - 0.94) / 0.06)
    if (front > 0) segs.seg(fl(0, 0), fl(1, 0), k3(C.say, (0.28 + 0.7 * f.sayAxis) * f.frame * A * front))
  }
  if (f.line > 0) {
    const a = P(onSurface(0, 1, f.lift))
    const b = P(onSurface(1, 1, f.lift))
    segs.seg(a, b, k3(C.say, 0.75 * f.line * A))
    for (let i = 0; i <= 20; i++) {
      const q = P(onSurface(i / 20, 1, f.lift))
      const tick = i % 5 === 0 ? 0.09 : 0.045
      segs.seg([q[0], q[1] - tick, 0], [q[0], q[1] + tick, 0], k3(C.say, 0.45 * f.line * A))
    }
  }
  // ---- threads of say (from the words) and can (from the camera) reach every skill ----
  const eyePt: V2 = robotLines(f.pose).eye
  const reqPt: V2 = [(f.request[0] - 540) / 120, (960 - f.request[1]) / 120]
  const thread = (from: V2, to: [number, number, number], color: Rgb, amt: number, phase: number, k: number) => {
    if (amt <= 0.002) return
    const n = 22
    const line: [number, number, number][] = Array.from({ length: n + 1 }, (_, i) => [from[0] + (to[0] - from[0]) * (i / n), from[1] + (to[1] - from[1]) * (i / n), 0.1])
    segs.poly(line, (u) => {
      const pulse = Math.exp(-(((u - phase) / 0.09) ** 2))
      return k3(color, (0.06 + 0.5 * pulse) * amt * k * A)
    })
  }
  // ---- dim beads: the rest of the robot's skills ----
  for (const d of f.dims) {
    if (d.alpha <= 0) continue
    const p = P(onSurface(d.say, d.can, f.lift))
    pts.add([p[0], p[1], 0.2], k3(C.muted, 0.55 * d.alpha * A), 9)
    if (f.stems > 0 && f.lift > 0.02) segs.seg(p, P(onFloor(d.say, d.can)), k3(C.muted, 0.1 * f.stems * d.alpha * A))
    thread(reqPt, p, C.say, f.sayRays.amount, f.sayRays.phase, 0.45 * d.alpha)
    thread([eyePt[0], eyePt[1] + 0.02], p, C.can, f.canRays.amount, f.canRays.phase, 0.45 * d.alpha)
  }
  // ---- named beads and their stems ----
  const beadScreen: V2[] = []
  f.beads.forEach((b) => {
    const p = P(onSurface(b.say, b.can, f.lift))
    beadScreen.push([p[0], p[1]])
    if (b.alpha <= 0) return
    if (f.stems > 0 && f.lift > 0.02) segs.seg(p, P(onFloor(b.say, b.can)), k3(C.ink, 0.42 * f.stems * b.alpha * A))
    if (f.stems > 0 && f.lift > 0.02) pts.add(P(onFloor(b.say, b.can)), k3(C.ink, 0.35 * f.stems * b.alpha * A), 6)
    pts.add([p[0], p[1], 0.5], k3(b.color, b.alpha * A), b.size)
    thread(reqPt, p, C.say, f.sayRays.amount, f.sayRays.phase, b.alpha)
    thread([eyePt[0], eyePt[1] + 0.02], p, C.can, f.canRays.amount, f.canRays.phase, b.alpha)
  })
  // ---- the plan's trace: each step's winner where it stood ----
  const tracePx = f.tracePts.map(([s, c]) => {
    const p = P(onSurface(s, c, f.lift))
    return [p[0], p[1]] as V2
  })
  const nT = Math.min(4, f.trace.n)
  tracePx.forEach((q, i) => {
    const a = clamp01(nT - i) * f.trace.alpha * A
    if (a <= 0) return
    pts.add([q[0], q[1], 0.6], k3(C.ink, 0.9 * a), 15)
  })

  // ---- kitchen (screen units) ----
  const K = f.kitchen * A
  const robot = robotLines(f.pose)
  const kit = kitchenLines()
  const glow = (line: V2[], color: string, width: number, opacity: number, key: string, dashed = false) =>
    opacity > 0.003 ? <GlowLine key={key} points={line.map(([x, y]) => [x, y, 1] as [number, number, number])} color={color} width={width} opacity={clamp01(opacity)} dashed={dashed} dash={0.09} gap={0.07} /> : null
  const ring = f.ring && f.ring.amount > 0 ? beadScreen[f.ring.bead] : null
  const traceLine = tracePx.slice(0, Math.ceil(nT))

  return (
    <>
      <FlatStage bloom={0.95} threshold={0.16}>
        <Lines buf={segs} cap={6000} />
        <Sprites buf={pts} cap={80} />
        {traceLine.length > 1 && glow(traceLine.map((q, i) => (i === traceLine.length - 1 && nT % 1 > 0 ? lerpV(traceLine[i - 1], q, nT % 1) : q)), palette.ink, 1.6, 0.55 * f.trace.alpha * A, 'trace')}
        {ring && glow(circlePts(ring, 0.2 + 0.25 * (1 - f.ring!.amount) + 0.06 * f.ring!.flash, 48), palette.ink, 2.4 + 2 * f.ring!.flash, f.ring!.amount * A, 'ring')}
        {/* kitchen */}
        {glow(kit.floor, palette.muted, 1.2, 0.35 * K, 'floor')}
        {kit.counter.map((l, i) => glow(l, palette.muted, 1.6, 0.8 * K, `ct${i}`))}
        {glow(kit.sponge.concat([kit.sponge[0]]), palette.object, 1.4, 0.4 * K, 'sponge')}
        {glow(kit.can.concat([kit.can[0]]), palette.object, 1.4, 0.4 * K, 'can')}
        {kit.you.map((l, i) => glow(l, palette.ink, 1.6, 0.7 * K, `you${i}`))}
        {robot.body.map((l, i) => glow(l, palette.ink, 1.8, 0.78 * K, `rb${i}`))}
        {robot.arm.map((l, i) => glow(l, palette.ink, i === 0 ? 2.4 : 2, 0.9 * K, `ra${i}`))}
        {glow(circlePts(robot.eye, 0.035, 16), palette.field, 2, (0.25 + 0.75 * f.eye) * K, 'eye')}
        {glow(circlePts(f.pose.apple, APPLE_R, 32), palette.object, 2.6, K, 'apple')}
        {glow([[f.pose.apple[0], f.pose.apple[1] + APPLE_R - 0.01], [f.pose.apple[0] + 0.03, f.pose.apple[1] + APPLE_R + 0.07]], palette.object, 2, K, 'stem')}
        {f.ghost > 0 && dashedCircle([robotLines(f.pose).arm[0][2][0] + 0.13 * f.pose.dir, robotLines(f.pose).arm[0][2][1]], APPLE_R, 10).map((l, i) => glow(l, palette.object, 1.8, 0.8 * f.ghost * K, `gh${i}`))}
        {f.appleRing > 0 && dashedCircle(f.pose.apple, 0.24, 16).map((l, i) => glow(l, palette.object, 1.6, 0.85 * f.appleRing * K, `ar${i}`))}
      </FlatStage>
      {/* bead labels */}
      {f.beads.map((b, i) => {
        const la = (b.labelAlpha ?? 0) * b.alpha * A
        if (!b.label || la <= 0.01) return null
        const [x, y] = toPx(beadScreen[i][0], beadScreen[i][1])
        const side = b.side ?? 'r'
        const style: React.CSSProperties = { position: 'absolute', fontFamily: FONT, fontSize: 27, fontWeight: 500, fontStretch: '82%', color: rgbCss(b.color), opacity: la, whiteSpace: 'nowrap', textShadow: `0 0 10px ${palette.ground}, 0 0 3px ${palette.ground}` }
        if (side === 'r') Object.assign(style, { left: x + 18, top: y - 18 })
        if (side === 'l') Object.assign(style, { right: 1080 - x + 18, top: y - 18 })
        if (side === 'a') Object.assign(style, { left: x - 12, top: y - 52 })
        if (side === 'ar') Object.assign(style, { left: x + 10, top: y - 48 })
        if (side === 'b') Object.assign(style, { left: x - 12, top: y + 14 })
        if (side === 'b2') Object.assign(style, { left: x - 12, top: y + 50 })
        if (side === 'bl') Object.assign(style, { right: 1080 - x - 12, top: y + 14 })
        return <div key={`lb${i}`} style={style}>{b.label}</div>
      })}
      {/* 'you' */}
      {K > 0.01 && (
        <div style={{ position: 'absolute', left: toPx(YOU_X, 0)[0] - 40, width: 80, top: toPx(0, FLOOR)[1] - 66, textAlign: 'center', fontFamily: FONT, fontSize: 26, fontWeight: 500, fontStretch: '82%', color: palette.muted, opacity: K }}>you</div>
      )}
      {/* trace numbers */}
      {tracePx.map((q, i) => {
        const a = clamp01(nT - i) * f.trace.alpha * A
        if (a <= 0.01) return null
        const [x, y] = toPx(q[0], q[1])
        const off: V2[] = [[36, -16], [-8, -58], [-8, -58], [-50, -16]] // opposite each winner's own label, clear of its ring
        return <div key={`tn${i}`} style={{ position: 'absolute', left: x + off[i][0], top: y + off[i][1], fontFamily: FONT, fontSize: 26, fontWeight: 600, color: palette.ink, opacity: a, fontVariantNumeric: 'tabular-nums', textShadow: `0 0 10px ${palette.ground}` }}>{i + 1}</div>
      })}
      {f.overlay}
    </>
  )
}
const lerpV = (a: V2, b: V2, u: number): V2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]

/** Unused-variable guard for constants other modules read through this file. */
export const KITCHEN = { COUNTER, SPONGE, CAN_AT }
