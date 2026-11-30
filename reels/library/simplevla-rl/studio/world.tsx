/**
 * The SimpleVLA-RL world for one frame: a table in perspective drawn in hairlines, the coral can and
 * pot, the dashed goal ring, the gripper, the blue demonstration, the policy cloud (possible tries),
 * and the drawn tries with their endings. The caller resolves every quantity; this file only draws.
 * Everything goes into three additive buffers (hairlines, strokes, soft points), so hundreds of
 * paths cost three draw calls. Nothing in the world is drawn below KEEP_PX: a vertex fade and a CSS
 * mask keep the caption band clear.
 */
import { hex, palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { CAM, CAN, type Cam, type CloudSeed, cloudTokens, GOAL, GRIP_Y, type Policy, POT, projector, type Rgb, START, TABLE, type Try, tryPath, U, type V3 } from './geometry'
import { Lines, PtBuf, SegBuf, Sprites, StrokeBuf, Strokes } from './gl'

export const KEEP_PX = 1292 // nothing in the world below this (the caption band starts at 1346)
const KEEP_Y = (960 - KEEP_PX) / 120

export const mixRgb = (a: Rgb, b: Rgb, u: number): Rgb => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
export const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]

export const C = {
  demo: hex(palette.field),
  ember: hex(palette.ember),
  gold: hex(palette.diffusion),
  slate: hex('#5E6987'),
  fresh: hex('#F4EADB'), // a try not yet scored: warm white; the reward gives it its colour
  coral: hex(palette.object),
  ink: hex(palette.ink),
  muted: hex(palette.muted),
  hair: hex('#2E3A55'),
}
const CLOUD = mixRgb(C.fresh, C.ember, 0.45) // possible tries, unscored: pale amber
export const SHADOW = `0 0 14px ${palette.ground}, 0 0 4px ${palette.ground}`

export type TryDraw = {
  tr: Try
  reveal: number // fraction of the path drawn (0..1)
  head: number | null // a bright head at this fraction
  color: Rgb
  glow: number // core intensity
  width: number // px
  end: number // ending marker intensity
  endColor?: Rgb // defaults to gold for a success, slate for a failure
  flood?: { to: Rgb; front: number } // the reward's colour, filled from the end back to `front` (1 none, 0 all)
  hair?: boolean // draw as a 1-px hairline only (fast groups)
  ghost?: number // carry a ghost can with the head, at this intensity
}

export type CloudDraw = {
  pol: Policy
  T: number
  seeds: CloudSeed[]
  amount: number
  tint: number // 0 ember (unscored), 1 gold for paths that succeed and slate for the rest
  pushFocus: number // brighten the slides along the table, dim the rest
  liftFocus: number // brighten the lifted arcs
  reveal?: number // fraction of each path drawn
  ends?: number // ending dots
}

export type WorldFrame = {
  cam?: Cam
  alpha: number
  table: number // grid, objects, ring
  can?: number // the can at its start (dims while a ghost carries it)
  grip?: number // the gripper waiting at the start
  gripAt?: V3 | null // draw the gripper here instead (it carries the demonstration)
  demo: { amount: number; reveal: number; head: number | null; ghost?: number; dashed?: number }
  cloud: CloudDraw | null
  tries: TryDraw[]
  ringFlash: number
  sparks?: { x: number; y: number; c: Rgb; s: number }[] // screen-space glints in px
  ripples?: number[] // rings spreading from the goal on a success, each a progress 0..1
}

/** A circle on the table (or at height y) as a closed polyline. */
const circle = (c: V3, r: number, y: number, n = 48): V3[] => Array.from({ length: n + 1 }, (_, i) => [c[0] + r * Math.cos((2 * Math.PI * i) / n), y, c[2] + r * Math.sin((2 * Math.PI * i) / n)])

export const World: React.FC<{ f: WorldFrame; children?: React.ReactNode }> = ({ f, children }) => {
  const P = projector(f.cam ?? CAM)
  const A = f.alpha
  const keep = (y: number) => Math.min(1, Math.max(0, (y - KEEP_Y) / 0.2))
  const S = (p: V3): [number, number, number] => {
    const s = P(p)
    return [s[0], s[1], 0]
  }
  const segs = new SegBuf(30000)
  const strokes = new StrokeBuf(9000)
  const pts = new PtBuf(800)
  const line = (a: V3, b: V3, c: Rgb, cb: Rgb = c) => {
    const sa = S(a)
    const sb = S(b)
    segs.seg(sa, sb, k3(c, keep(sa[1])), k3(cb, keep(sb[1])))
  }
  const poly = (pp: V3[], color: (u: number) => Rgb) => {
    const sp = pp.map(S)
    segs.poly(sp, (u) => {
      const i = Math.min(sp.length - 1, Math.round(u * (sp.length - 1)))
      return k3(color(u), keep(sp[i][1]))
    })
  }
  const cyl = (c: V3, r: number, h: number, k: number, ribs: number, base: number) => {
    if (k <= 0.003) return
    const col = k3(C.coral, k)
    poly(circle(c, r, c[1]), () => k3(col, base))
    poly(circle(c, r, c[1] + h), () => col)
    for (let i = 0; i < ribs; i++) {
      const a = (2 * Math.PI * i) / ribs
      line([c[0] + r * Math.cos(a), c[1], c[2] + r * Math.sin(a)], [c[0] + r * Math.cos(a), c[1] + h, c[2] + r * Math.sin(a)], k3(col, 0.35))
    }
  }

  // ---- the table: a hairline grid that fades toward its edges ----
  if (f.table > 0) {
    const cx = (TABLE.x0 + TABLE.x1) / 2
    const cz = (TABLE.z0 + TABLE.z1) / 2
    const fall = (x: number, z: number) => Math.max(0, 1 - (((x - cx) / ((TABLE.x1 - TABLE.x0) / 2)) ** 2 + ((z - cz) / ((TABLE.z1 - TABLE.z0) / 2)) ** 2) ** 1.6)
    const step = 0.5
    const k = 1.2 * f.table * A
    for (let x = TABLE.x0; x <= TABLE.x1 + 1e-6; x += step)
      for (let z = TABLE.z0; z < TABLE.z1 - 1e-6; z += step / 2) line([x, 0, z], [x, 0, z + step / 2], k3(C.hair, k * fall(x, z)), k3(C.hair, k * fall(x, z + step / 2)))
    for (let z = TABLE.z0; z <= TABLE.z1 + 1e-6; z += step)
      for (let x = TABLE.x0; x < TABLE.x1 - 1e-6; x += step / 2) line([x, 0, z], [x + step / 2, 0, z], k3(C.hair, k * fall(x, z)), k3(C.hair, k * fall(x + step / 2, z)))

    // ---- the can and the pot: wireframe cylinders in coral ----
    cyl(CAN.c, CAN.r, CAN.h, 1.5 * (f.can ?? 1) * f.table * A, 10, 0.6)
    cyl(POT.c, POT.r, POT.h, 1.15 * f.table * A, 18, 0.6)
    poly(circle(POT.c, POT.r * 0.86, POT.h), () => k3(C.coral, 0.65 * f.table * A)) // inner rim
    for (const s of [-1, 1]) {
      const h0: V3 = [POT.c[0] + s * POT.r, POT.h * 0.8, POT.c[2]]
      poly([h0, [h0[0] + s * 0.16, POT.h * 0.85, h0[2]], [h0[0] + s * 0.16, POT.h * 0.95, h0[2]], [h0[0], POT.h, h0[2]]], () => k3(C.coral, 1.0 * f.table * A))
    }

    // ---- the goal ring beside the pot: dashed, ink ----
    const ring = circle(GOAL.c, GOAL.r, 0, 64)
    for (let i = 0; i < 64; i += 2) line(ring[i], ring[i + 1], k3(C.ink, (0.5 + 0.9 * f.ringFlash) * f.table * A))
    if (f.ringFlash > 0.01) pts.add(S(GOAL.c), k3(C.gold, 0.45 * f.ringFlash * A), 90)
    for (const u of f.ripples ?? []) {
      if (u <= 0 || u >= 1) continue
      const k = (1 - u) ** 2 * f.table * A
      poly(circle(GOAL.c, GOAL.r * (1.1 + 2.6 * u), 0, 72), () => k3(C.gold, 0.9 * k))
    }

    // ---- the gripper waiting at the start: stem, palm, two fingers ----
    const gk = (f.gripAt ? 1 : (f.grip ?? 1)) * f.table * A
    if (gk > 0.003) {
      const g = k3(C.ink, 0.95 * gk)
      const [x, y, z] = f.gripAt ? [f.gripAt[0], f.gripAt[1] + 0.2, f.gripAt[2]] : START
      const a: V3 = [U[0] * 0.21, 0, U[2] * 0.21] // the fingers open along the carry direction
      const bar = (p: V3, q: V3, w: number) => strokes.poly([S(p), S(q)], w, () => k3(g, 0.8))
      bar([x, y + 0.7, z], [x, y + 0.12, z], 3.0)
      bar([x - a[0] * 1.1, y + 0.12, z - a[2] * 1.1], [x + a[0] * 1.1, y + 0.12, z + a[2] * 1.1], 3.0)
      bar([x - a[0], y + 0.12, z - a[2]], [x - a[0] * 0.8, y - 0.22, z - a[2] * 0.8], 2.6)
      bar([x + a[0], y + 0.12, z + a[2]], [x + a[0] * 0.8, y - 0.22, z + a[2] * 0.8], 2.6)
      pts.add(S([x, y + 0.12, z]), k3(C.ink, 0.35 * gk), 10)
    }
  }

  // ---- the policy cloud: possible tries, faint, additive ----
  if (f.cloud && f.cloud.amount > 0.003) {
    const cl = f.cloud
    const rv = cl.reveal ?? 1
    cl.seeds.forEach((cs) => {
      const tk = cloudTokens(cl.pol, cl.T, cs)
      const tr = tryPath(tk, 0.1, cs.seed, 54)
      const push = 1 - Math.min(1, Math.max(0, tk.carry / 0.9)) // 1 for a slide along the table
      const base = tr.ok ? mixRgb(CLOUD, C.gold, cl.tint) : mixRgb(CLOUD, C.slate, cl.tint)
      const focus = 1 + cl.pushFocus * (2.4 * push - 0.8) + cl.liftFocus * (1.4 * (1 - push) - 0.6)
      const k = cl.amount * A * (tr.ok ? 0.085 : 0.055 * (1 - 0.45 * cl.tint)) * Math.max(0.12, focus)
      const path = rv >= 1 ? tr.path : tr.path.slice(0, Math.max(2, Math.round(tr.path.length * rv)))
      poly(path, (u) => k3(base, k * (0.3 + 0.7 * Math.min(1, u * 3 * (path.length / tr.path.length)))))
      if ((cl.ends ?? 0) > 0.003 && rv > 0.97) {
        const e = S(tr.end)
        const ek = (cl.ends ?? 0) * A * keep(e[1]) * Math.max(0.15, focus)
        if (tr.ok) pts.add(e, k3(C.gold, 0.75 * ek), 10)
        else pts.add(e, k3(C.slate, 0.6 * ek), 8)
      }
    })
  }

  // ---- the demonstration: a luminous blue arc, optionally carrying the can ----
  if (f.demo.amount > 0.003) {
    const demo = tryPath({ contact: 4, carry: 4, px: 4, pz: 4 }, 0, 0, 96)
    const sp = demo.path.map(S)
    const n = Math.max(2, Math.round(sp.length * f.demo.reveal))
    const part = sp.slice(0, n)
    const keepK = (u: number) => keep(part[Math.min(part.length - 1, Math.round(u * (part.length - 1)))][1])
    // dashed (a recorded demonstration in the background) or solid (being shown)
    const dsh = f.demo.dashed ?? 0
    strokes.poly(part, 12, (u) => k3(C.demo, 0.12 * f.demo.amount * A * keepK(u) * (1 - 0.6 * dsh)))
    if (dsh < 0.999) strokes.poly(part, 3.0, (u) => k3(C.demo, 0.85 * f.demo.amount * A * keepK(u) * (1 - dsh)))
    if (dsh > 0.001) {
      // dashes of equal screen length
      const L: number[] = [0]
      for (let i = 1; i < part.length; i++) L.push(L[i - 1] + Math.hypot(part[i][0] - part[i - 1][0], part[i][1] - part[i - 1][1]))
      const DASH = 0.13
      let i = 0
      while (i < part.length - 1) {
        const k = Math.floor(L[i] / DASH)
        let j = i
        while (j < part.length - 1 && Math.floor(L[j + 1] / DASH) === k) j++
        if (k % 2 === 0 && j > i) {
          const seg = part.slice(i, j + 2)
          strokes.poly(seg, 3.2, () => k3(C.demo, 0.95 * f.demo.amount * A * dsh * keep(seg[0][1])))
        }
        i = j + 1
      }
    }
    if (f.demo.head !== null) {
      const i = Math.min(demo.path.length - 1, Math.round(f.demo.head * (demo.path.length - 1)))
      pts.add(sp[i], k3(C.demo, 1.2 * f.demo.amount * A), 18)
      const g = (f.demo.ghost ?? 0) * A
      if (g > 0.003 && f.demo.head >= demo.contactU) {
        const p = demo.path[i]
        cyl([p[0], Math.max(0, p[1] - GRIP_Y), p[2]], CAN.r, CAN.h, 1.4 * g, 10, 0.6)
      }
    }
  }

  // ---- the tries ----
  for (const d of f.tries) {
    if (d.glow <= 0.003 && d.end <= 0.003 && d.head === null) continue
    const sp = d.tr.path.map(S)
    const n = Math.max(2, Math.round(sp.length * d.reveal))
    const part = sp.slice(0, n)
    const keepK = (u: number) => keep(part[Math.min(part.length - 1, Math.round(u * (part.length - 1)))][1])
    if (d.glow > 0.003 && d.reveal > 0.01) {
      const span = (part.length - 1) / Math.max(1, sp.length - 1) // fraction of the whole path in `part`
      const col = (u: number): Rgb => {
        if (!d.flood) return d.color
        const w = u * span // position along the whole path
        const m = Math.min(1, Math.max(0, (w - d.flood.front) / 0.05 + 0.5))
        return mixRgb(d.color, d.flood.to, m)
      }
      if (d.hair) segs.poly(part, (u) => k3(col(u), 0.5 * d.glow * A * keepK(u)))
      else {
        strokes.poly(part, d.width * 3.6, (u) => k3(col(u), 0.1 * d.glow * A * keepK(u)))
        strokes.poly(part, d.width, (u) => k3(col(u), 0.9 * d.glow * A * keepK(u)))
      }
    }
    if (d.head !== null && d.head > 0 && d.head < 1) {
      const i = Math.min(sp.length - 1, Math.round(d.head * (sp.length - 1)))
      pts.add(sp[i], k3(C.ink, 1.0 * A), 12)
      const g = (d.ghost ?? 0) * A
      if (g > 0.003 && !d.tr.missed && d.head >= d.tr.contactU) {
        const p = d.tr.path[i]
        const c: V3 = d.tr.push ? [p[0] + U[0] * CAN.r * 0.9, 0, p[2] + U[2] * CAN.r * 0.9] : [p[0], Math.max(0, p[1] - GRIP_Y), p[2]]
        cyl(c, CAN.r, CAN.h, 1.1 * g, 8, 0.5)
      }
    }
    if (d.end > 0.003) {
      const e = S(d.tr.end)
      const ec = d.endColor ?? (d.tr.ok ? C.gold : C.slate)
      if (d.tr.ok) pts.add(e, k3(ec, 1.1 * d.end * A * keep(e[1])), 20)
      else pts.add(e, k3(ec, 0.75 * d.end * A * keep(e[1])), 10)
    }
  }

  // ---- screen-space glints (px) ----
  for (const s of f.sparks ?? []) pts.add([(s.x - 540) / 120, (960 - s.y) / 120, 0], k3(s.c, A), s.s)

  return (
    <div style={{ position: 'absolute', inset: 0, WebkitMaskImage: `linear-gradient(to bottom, black ${KEEP_PX - 30}px, transparent ${KEEP_PX}px)`, maskImage: `linear-gradient(to bottom, black ${KEEP_PX - 30}px, transparent ${KEEP_PX}px)` }}>
      <FlatStage bloom={0.9} threshold={0.2}>
        <Lines buf={segs} />
        <Strokes buf={strokes} />
        <Sprites buf={pts} />
      </FlatStage>
      {children}
    </div>
  )
}

/** Where a world point lands on screen, in px. */
export function screenOf(cam: Cam, p: V3): [number, number] {
  const s = projector(cam)(p)
  return [540 + s[0] * 120, 960 - s[1] * 120]
}
