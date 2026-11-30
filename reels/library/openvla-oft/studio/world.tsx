/**
 * The OpenVLA-OFT world, drawn from one state so the reel and the styleframes show the same thing:
 *   grid       the chunk's slots in the plane z = 0 (8 steps by 7 numbers)
 *   plan       the one-pass answer: continuous values as dots on smooth row curves (regression mint)
 *   corridor   token-by-token decoding: one thin frame per sequential pass, slot k at depth -k * DZ,
 *              each written token (tokens blue) linked to the next by the feedback thread
 *   filaments  every slot attends to every other (bidirectional attention), arcs between all pairs
 *   pass       the single forward pass, a frame sweeping through the plane
 *   demo       demonstration markers and L1 distance segments (sky blue, hollow, dashed)
 *   gripper    a fine-line gripper above the table line, its eight-step path and a coral object
 */
import { palette } from '@lineage/palette'
import { FlatStage } from '@lineage/three'
import React from 'react'
import { COLS, CELL, FIRST, GH, GW, OBJECT, PATH, PLAN, type Pose, type Proj, ROWS, SLOTS, TABLE_Y, type V3, colX, depthOf, lerp3, order, projector, rng, rowY, slotPos, spline } from './geometry'
import { hexRgb, Ink, InkLayer, mixc, type P2, type Rgb } from './gl'

export const COL = {
  mint: hexRgb(palette.regression),
  blue: hexRgb(palette.tokens),
  demo: hexRgb(palette.field),
  ink: hexRgb(palette.ink),
  muted: hexRgb(palette.muted),
  coral: hexRgb(palette.object),
}

export type WorldState = {
  t: number
  grid: number // slot cell hairlines in the plane
  plan: number // the continuous plan (dots and row curves)
  grade: number // 0: the pass's first answer, 1: graded onto the demonstration
  slots: number // empty slot rings (OFT)
  fill: number // 0..1 how far the single pass has filled the slots (all at once: a flash)
  filaments: number // attention filaments between all slots
  passZ: number // depth of the single pass frame
  pass: number // its intensity
  demo: number // demonstration markers and distance segments
  corridor: number // the corridor of sequential passes (frames)
  active: number // flash of the pass being run (visible even face-on, where every frame coincides)
  depth: number // 1: full corridor depth, 0: folded into the plane
  written: number // tokens written so far (0..56, fractional: the current token is being chosen)
  tokens: number // visibility of written tokens
  thread: number // the feedback thread between consecutive tokens
  hist: number // per-token bin histogram flash while a token is chosen
  table: number
  object: number
  grip: { u: number; open: number; k: number } // u: position along the path, 0 (now) .. 8
  path: number // the path's visibility
  lit: number // how many waypoints are lit (0..8)
  links: number // column-to-waypoint hairlines
}

export const REST: WorldState = {
  t: 0, grid: 1, plan: 0, grade: 1, slots: 0, fill: 1, filaments: 0, passZ: 0, pass: 0, demo: 0,
  corridor: 0, active: 0, depth: 1, written: 0, tokens: 0, thread: 0, hist: 0,
  table: 1, object: 1, grip: { u: 0, open: 1, k: 1 }, path: 0, lit: 0, links: 0,
}

/** The opening and closing picture: the plan, its path lit, the gripper waiting at the start. */
export const LOOP: WorldState = { ...REST, plan: 1, path: 1, lit: 8 }

const smooth = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const PATH_FINE = spline(PATH, 12)
export const pathAt = (u: number): V3 => {
  const f = Math.max(0, Math.min(COLS, u)) * 12
  const k = Math.min(PATH_FINE.length - 2, Math.floor(f))
  return lerp3(PATH_FINE[k], PATH_FINE[k + 1], f - k)
}

// Filament pairs, revealed in a fixed random order.
const PAIRS: { a: number; b: number; tau: number }[] = (() => {
  const r = rng(56)
  const out: { a: number; b: number; tau: number }[] = []
  for (let a = 0; a < SLOTS; a++) for (let b = a + 1; b < SLOTS; b++) out.push({ a, b, tau: r() })
  return out
})()
const slotCentre = (k: number, z = 0): V3 => {
  const { j, i } = order(k)
  return [colX(j), rowY(i), z]
}

/** Rectangle around the grid at depth z. */
function frame(ink: Ink, P: Proj, z: number, c: Rgb, inten: number, pad = 0.16) {
  const x0 = -GW / 2 - pad
  const x1 = GW / 2 + pad
  const y0 = -GH / 2 - pad
  const y1 = GH / 2 + pad
  const q = [P([x0, y0, z]), P([x1, y0, z]), P([x1, y1, z]), P([x0, y1, z])]
  for (let m = 0; m < 4; m++) ink.line(q[m], q[(m + 1) % 4], c, inten)
}

function ring(ink: Ink, P: Proj, c: V3, r: number, col: Rgb, inten: number, n = 16) {
  let prev = P([c[0] + r, c[1], c[2]])
  for (let m = 1; m <= n; m++) {
    const a = (2 * Math.PI * m) / n
    const p = P([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a), c[2]])
    ink.line(prev, p, col, inten)
    prev = p
  }
}

export function drawWorld(s: WorldState, pose: Pose): Ink {
  const ink = new Ink()
  const P = projector(pose)
  const k = pose.s / 118 // glyphs scale with the camera
  const vals = (i: number, j: number) => FIRST[i][j] + (PLAN[i][j] - FIRST[i][j]) * smooth(s.grade)

  // ---- the table line and the object -------------------------------------------------------------
  if (s.table > 0.01) {
    const T = TABLE_Y
    const xs = [-GW / 2 - 0.5, GW / 2 + 0.5]
    const zs = [-0.75, 0.75]
    const c = mixc(COL.muted, COL.ink, 0.25)
    ink.line(P([xs[0], T, zs[1]]), P([xs[1], T, zs[1]]), c, 0.5 * s.table)
    ink.line(P([xs[0], T, zs[0]]), P([xs[1], T, zs[0]]), c, 0.22 * s.table)
    ink.line(P([xs[0], T, zs[0]]), P([xs[0], T, zs[1]]), c, 0.22 * s.table)
    ink.line(P([xs[1], T, zs[0]]), P([xs[1], T, zs[1]]), c, 0.22 * s.table)
    for (let m = 1; m < 12; m++) {
      const x = xs[0] + ((xs[1] - xs[0]) * m) / 12
      ink.line(P([x, T, zs[0]]), P([x, T, zs[1]]), c, 0.07 * s.table)
    }
  }
  if (s.object > 0.01) {
    const [cx, cy, cz] = OBJECT.c
    const [hx, hy, hz] = OBJECT.h
    const V = (a: number, b: number, d: number): P2 => P([cx + a * hx, cy + b * hy, cz + d * hz])
    const e: [P2, P2][] = []
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      e.push([V(-1, a, b), V(1, a, b)], [V(a, -1, b), V(a, 1, b)], [V(a, b, -1), V(a, b, 1)])
    }
    for (const [a, b] of e) ink.line(a, b, COL.coral, 0.9 * s.object)
    ink.quad(V(-1, -1, 1), V(1, -1, 1), V(1, 1, 1), V(-1, 1, 1), COL.coral, 0.16 * s.object)
    ink.quad(V(-1, 1, -1), V(1, 1, -1), V(1, 1, 1), V(-1, 1, 1), COL.coral, 0.1 * s.object)
    ink.point(P(OBJECT.c), 46 * k, COL.coral, 0.18 * s.object)
  }

  // ---- the path, its waypoints and the links down to the columns -------------------------------
  if (s.path > 0.01) {
    const pts = PATH_FINE.map((p) => P(p))
    const litU = s.lit / COLS
    ink.stroke(pts, 1.6 * k + 0.4, (u) => s.path * (u <= litU ? 0.75 : 0.18), (u) => (u <= litU ? COL.mint : COL.muted))
    for (let j = 1; j <= COLS; j++) {
      const on = smooth((s.lit - (j - 1)) / 1)
      const q = P(PATH[j])
      ink.point(q, (10 + 6 * on) * k, on > 0.5 ? COL.mint : COL.muted, s.path * (0.25 + 0.75 * on))
    }
  }
  if (s.links > 0.01) {
    for (let j = 0; j < COLS; j++) {
      const top = P([colX(j), rowY(0) + CELL * 0.5, 0])
      const wp = P(PATH[j + 1])
      ink.dashed(top, wp, COL.mint, 0.35 * s.links, 4, 6)
    }
  }

  // ---- the gripper ---------------------------------------------------------------------------------
  if (s.grip.k > 0.01) {
    const g = pathAt(s.grip.u)
    const w = 0.07 + 0.13 * s.grip.open
    const L = (a: V3, b: V3, width = 2.2) => ink.stroke([P(a), P(b)], width * k + 0.3, () => 0.85 * s.grip.k, () => COL.ink)
    const bar = g[1] + 0.36
    L([g[0], bar + 0.42, g[2]], [g[0], bar, g[2]])
    L([g[0] - 0.24, bar, g[2]], [g[0] + 0.24, bar, g[2]])
    for (const sgn of [-1, 1]) {
      const x0 = g[0] + sgn * Math.min(0.22, w + 0.04)
      L([x0, bar, g[2]], [g[0] + sgn * w, bar - 0.1, g[2]])
      L([g[0] + sgn * w, bar - 0.1, g[2]], [g[0] + sgn * w, g[1] - 0.04, g[2]])
    }
    ink.point(P([g[0], bar + 0.42, g[2]]), 9 * k, COL.ink, 0.5 * s.grip.k)
  }

  // ---- the plane's cells ---------------------------------------------------------------------------
  if (s.grid > 0.01) {
    const c = mixc(COL.muted, COL.ink, 0.15)
    for (let j = 0; j <= COLS; j++) {
      const x = -GW / 2 + j * CELL
      ink.line(P([x, -GH / 2, 0]), P([x, GH / 2, 0]), c, (j === 0 || j === COLS ? 0.32 : 0.1) * s.grid)
    }
    for (let i = 0; i <= ROWS; i++) {
      const y = -GH / 2 + i * CELL
      ink.line(P([-GW / 2, y, 0]), P([GW / 2, y, 0]), c, (i === 0 || i === ROWS ? 0.32 : 0.1) * s.grid)
    }
  }

  // ---- the corridor of sequential passes --------------------------------------------------------------
  if (s.corridor > 0.01 || s.active > 0.01) {
    const cur = Math.floor(s.written)
    for (let kk = 0; kk < SLOTS; kk++) {
      const z = depthOf(kk) * s.depth
      const active = Math.max(0, 1 - Math.abs(s.written - 0.5 - kk) / 0.9)
      const done = kk < cur ? 1 : 0
      const inten = s.corridor * (0.032 + 0.05 * done) + s.active * 0.7 * active
      if (inten > 0.004) frame(ink, P, z, mixc(COL.ink, COL.blue, 0.35 * done + 0.5 * active), inten, 0.16)
    }
  }
  if (s.tokens > 0.01 || s.thread > 0.01) {
    const n = Math.min(SLOTS, s.written)
    const cur = Math.floor(n)
    const pos = (kk: number): V3 => {
      const { j, i } = order(kk)
      return slotPos(j, i, PLAN[i][j], depthOf(kk) * s.depth)
    }
    // feedback thread: each written token feeds the next
    if (s.thread > 0.01 && n > 0) {
      // written tokens 0..cur-1, then the feed into the token being chosen, growing with its pass
      const pts: P2[] = []
      for (let kk = 0; kk < Math.min(SLOTS, cur); kk++) pts.push(P(pos(kk)))
      if (cur >= 1 && cur < SLOTS) pts.push(P(lerp3(pos(cur - 1), pos(cur), Math.min(1, (n - cur) / 0.6))))
      if (pts.length > 1) ink.stroke(pts, 1.3, () => 0.5 * s.thread, () => COL.blue)
    }
    for (let kk = 0; kk < cur; kk++) {
      const { j, i } = order(kk)
      const p = pos(kk)
      const q = P(p)
      const age = Math.max(0, Math.min(1, (n - kk - 1) / 1.2))
      ink.point(q, 17 * k, COL.blue, s.tokens * (1.1 - 0.25 * age))
      ink.point(q, 5.5 * k, COL.ink, s.tokens * 0.85)
      // the token's cell at its own depth
      const z = p[2]
      const x0 = colX(j) - CELL / 2 + 0.05
      const x1 = colX(j) + CELL / 2 - 0.05
      const y0 = rowY(i) - CELL / 2 + 0.05
      const y1 = rowY(i) + CELL / 2 - 0.05
      const c = [P([x0, y0, z]), P([x1, y0, z]), P([x1, y1, z]), P([x0, y1, z])]
      for (let m = 0; m < 4; m++) ink.line(c[m], c[(m + 1) % 4], COL.blue, s.tokens * 0.32)
    }
    // the token being chosen: a histogram over bins collapses onto one bin
    if (cur < SLOTS && s.hist > 0.01) {
      const { j, i } = order(cur)
      const phase = n - cur
      const v = PLAN[i][j]
      const z = depthOf(cur) * s.depth
      const bins = 11
      for (let b = 0; b < bins; b++) {
        const bv = -1 + (2 * b) / (bins - 1)
        const near = Math.exp(-((bv - v) ** 2) / (2 * (0.42 - 0.38 * smooth(phase)) ** 2))
        const len = CELL * 0.42 * near
        const y = rowY(i) + bv * (CELL * 0.4)
        ink.line(P([colX(j) - len / 2, y, z]), P([colX(j) + len / 2, y, z]), COL.blue, s.hist * (0.25 + 0.75 * near) * (1 - 0.6 * smooth((phase - 0.7) / 0.3)))
      }
      ink.point(P(pos(cur)), 26 * k, COL.blue, s.hist * 0.5 * smooth(phase / 0.8))
    }
  }

  // ---- empty slots, filaments and the single pass ------------------------------------------------------
  if (s.slots > 0.01) {
    for (let kk = 0; kk < SLOTS; kk++) ring(ink, P, slotCentre(kk), 0.085, COL.mint, 0.55 * s.slots, 14)
  }
  if (s.filaments > 0.01) {
    const c = mixc(COL.ink, COL.mint, 0.45)
    for (const pr of PAIRS) {
      const on = smooth((s.filaments * 1.25 - pr.tau) / 0.25)
      if (on <= 0.01) continue
      const a = slotCentre(pr.a)
      const b = slotCentre(pr.b)
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      const h = 0.8 * d + 0.1
      let prev = P(a)
      const N = 12
      for (let m = 1; m <= N; m++) {
        const u = m / N
        const lift = h * 4 * u * (1 - u)
        const p: V3 = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.18 * lift, lift]
        const q = P(p)
        ink.line(prev, q, c, 0.038 * on)
        prev = q
      }
    }
  }
  if (s.pass > 0.01) {
    frame(ink, P, s.passZ, COL.ink, 0.95 * s.pass, 0.22)
    const pad = 0.22
    const z = s.passZ
    ink.quad(P([-GW / 2 - pad, -GH / 2 - pad, z]), P([GW / 2 + pad, -GH / 2 - pad, z]), P([GW / 2 + pad, GH / 2 + pad, z]), P([-GW / 2 - pad, GH / 2 + pad, z]), COL.ink, 0.014 * s.pass)
  }

  // ---- the continuous plan: dots on smooth row curves ------------------------------------------------
  if (s.plan > 0.01) {
    const f = s.fill
    for (let i = 0; i < ROWS; i++) {
      const pts: V3[] = []
      for (let j = 0; j < COLS; j++) pts.push(slotPos(j, i, vals(i, j)))
      const curve = spline(pts, 8).map((p) => P(p))
      ink.stroke(curve, 2.4 * k + 0.4, () => 0.66 * s.plan * f, () => COL.mint)
      for (let j = 0; j < COLS; j++) {
        const q = P(pts[j])
        ink.point(q, 17 * k, COL.mint, 1.0 * s.plan * f)
        ink.point(q, 5.5 * k, COL.ink, 0.8 * s.plan * f)
      }
    }
  }

  // ---- demonstrations and L1 distances ---------------------------------------------------------------
  if (s.demo > 0.01) {
    for (let i = 0; i < ROWS; i++) {
      const dem: V3[] = []
      for (let j = 0; j < COLS; j++) dem.push(slotPos(j, i, PLAN[i][j]))
      const curve = spline(dem, 8).map((p) => P(p))
      for (let m = 0; m < curve.length - 1; m += 2) ink.line(curve[m], curve[m + 1], COL.demo, 0.5 * s.demo)
      for (let j = 0; j < COLS; j++) {
        ring(ink, P, dem[j], 0.085, COL.demo, 1.0 * s.demo, 14)
        const pred = slotPos(j, i, vals(i, j))
        if (Math.abs(pred[1] - dem[j][1]) * pose.s > 3) ink.stroke([P(pred), P(dem[j])], 2.2, () => 0.85 * s.demo, () => COL.demo)
      }
    }
  }

  return ink
}

export const WorldStage: React.FC<{ state: WorldState; pose: Pose; bloom?: number }> = ({ state, pose, bloom = 0.95 }) => (
  <FlatStage bloom={bloom} threshold={0.2}>
    <InkLayer ink={drawWorld(state, pose)} />
  </FlatStage>
)

