/**
 * The Decision Transformer world for one frame: the three rooms in fine drafting lines, the dataset
 * of random runs (RunField), walkers replaying the runs, the generated path and its prompt.
 * The caller (reel or styleframe) resolves every quantity; this file only draws.
 */
import { FONT } from '@lineage/fonts'
import { hex, palette } from '@lineage/palette'
import { FlatStage, GlowLine } from '@lineage/three'
import React from 'react'
import { type FieldState, Lines, PtBuf, RunField, SegBuf, Sprites } from './gl'
import {
  type Cam, CELL, COLS, cellAt, clamp01, DOOR, ENTRY, KEY, LIFT, lerp3, PATH_RUN, projector, type Rgb, ROOM_D, ROOM_W, ROWS, type Run, roomLeft, roomTop,
  roomStarts, runLength, runPoint, toPx, type V2, type V3,
} from './geometry'

export const C = {
  lav: mixRgb(hex(palette.noise), hex(palette.muted), 0.35),
  gold: hex(palette.diffusion),
  cyan: hex(palette.field),
  white: hex(palette.ink),
  coral: hex(palette.object),
  muted: hex(palette.muted),
  hair: hex('#3A4766'),
}
function mixRgb(a: Rgb, b: Rgb, u: number): Rgb {
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
}
export const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]
export const SHADOW = `0 0 14px ${palette.ground}, 0 0 4px ${palette.ground}`

export type WorldFrame = {
  cam: Cam
  field: Omit<FieldState, 'cam'>
  rooms: number // walls, cells, entries
  key: number // key glyph brightness (1 normal, more when it glints)
  door: number // door glyph brightness
  walkers: { tau: number; amount: number } | null // replay clock in steps
  path: { upto: number; drop: number; alpha: number } // steps written, fall at the door (0..1)
  prompt: number // the prompt bead and its 1
  pulse: number // extra light on the prompt
  ticks: number // the 0 / 1 height scale
  ghost: number // room outlines repeated at the return-to-go = 1 height (the upper layer as a plane)
  alpha: number
}

/**
 * The generated path up to step `upto` at layer height h: solid inside rooms, dashed where the agent
 * is placed into the next room, plus the fall to 0 at the door.
 */
export function pathParts(upto: number, h: number, drop: number): { solid: V3[][]; dashed: V3[][]; head: V3 | null } {
  const L = runLength(PATH_RUN)
  const u = Math.min(upto, L)
  const st = roomStarts(PATH_RUN)
  const spans: [number, number, boolean][] = []
  for (let k = 0; k < 3; k++) {
    const n = PATH_RUN.rooms[k].length - 1
    spans.push([st[k], st[k] + n, true])
    if (k < 2) spans.push([st[k] + n, st[k + 1], false])
  }
  const solid: V3[][] = []
  const dashed: V3[][] = []
  for (const [a, b, inRoom] of spans) {
    if (u <= a) break
    const e = Math.min(b, u)
    const pts: V3[] = []
    for (let s = a; s < e; s += 0.25) pts.push(runPoint(PATH_RUN, s, h).p)
    pts.push(runPoint(PATH_RUN, e, h).p)
    if (pts.length > 1) (inRoom ? solid : dashed).push(pts)
  }
  if (drop > 0 && upto >= L && solid.length) {
    const d = runPoint(PATH_RUN, L, h).p
    solid[solid.length - 1].push([d[0], h * (1 - drop), d[2]])
  }
  return { solid, dashed, head: u > 0 && u < L ? runPoint(PATH_RUN, u, h).p : null }
}

/** The key, in plan: a ring, a shaft and two teeth, lying on the floor of room 0. */
function keyGlyph(): V3[][] {
  const c = cellAt(0, KEY)
  const r = 0.11
  const cx = c[0] - 0.14
  const ring: V3[] = Array.from({ length: 29 }, (_, i) => {
    const a = (2 * Math.PI * i) / 28
    return [cx + r * Math.cos(a), 0, c[2] + r * Math.sin(a)]
  })
  const x0 = cx + r
  const x1 = c[0] + 0.25
  return [ring, [[x0, 0, c[2]], [x1, 0, c[2]]], [[x1, 0, c[2]], [x1, 0, c[2] + 0.1]], [[x1 - 0.09, 0, c[2]], [x1 - 0.09, 0, c[2] + 0.075]]]
}

/** The door, drawn as an architectural swing: hinge on the bottom wall of room 2, leaf and arc outside. */
function doorGlyph(): V3[][] {
  const zWall = roomTop(2) + ROOM_D
  const x0 = roomLeft + DOOR[0] * CELL
  const x1 = x0 + CELL
  const leaf: V3[] = [[x0, 0, zWall], [x0, 0, zWall - CELL]] // swings into the room, so nothing drawn crosses toward the captions
  const arc: V3[] = Array.from({ length: 17 }, (_, i) => {
    const a = (Math.PI / 2) * (i / 16)
    return [x0 + CELL * Math.sin(a), 0, zWall - CELL * Math.cos(a)]
  })
  return [leaf, arc, [[x0, 0, zWall], [x1, 0, zWall]]]
}
const KEY_LINES = keyGlyph()
const DOOR_LINES = doorGlyph()

export const DTWorld: React.FC<{ f: WorldFrame; runs: Run[]; children?: React.ReactNode }> = ({ f, runs, children }) => {
  const project = projector(f.cam)
  const S = (p: V3): [number, number, number] => {
    const s = project(p)
    return [s[0], s[1], 0]
  }
  const A = f.alpha
  const h = LIFT * f.field.lift
  const segs = new SegBuf(1200)
  const pts = new PtBuf(1400)

  // ---- rooms: hairline walls (a gap for the door), faint cell marks, entry rings ----
  if (f.rooms > 0) {
    const wall = k3(C.hair, 1.7 * f.rooms * A)
    for (let k = 0; k < 3; k++) {
      const t = roomTop(k)
      const l = roomLeft
      const r = roomLeft + ROOM_W
      const b = t + ROOM_D
      segs.seg(S([l, 0, t]), S([r, 0, t]), wall)
      segs.seg(S([l, 0, t]), S([l, 0, b]), wall)
      segs.seg(S([r, 0, t]), S([r, 0, b]), wall)
      if (k === 2) {
        const x0 = roomLeft + DOOR[0] * CELL
        segs.seg(S([l, 0, b]), S([x0, 0, b]), wall)
        segs.seg(S([x0 + CELL, 0, b]), S([r, 0, b]), wall)
      } else segs.seg(S([l, 0, b]), S([r, 0, b]), wall)
      for (let i = 0; i < COLS; i++)
        for (let j = 0; j < ROWS; j++) {
          const p = S(cellAt(k, [i, j]))
          pts.add([p[0], p[1], 0], k3(C.hair, 1.1 * f.rooms * A), 3)
        }
      // entry: a small ring where the agent is placed
      const e = cellAt(k, ENTRY[k])
      const ring: [number, number, number][] = Array.from({ length: 17 }, (_, i) => {
        const a = (2 * Math.PI * i) / 16
        return S([e[0] + 0.13 * Math.cos(a), 0, e[2] + 0.13 * Math.sin(a)])
      })
      segs.poly(ring, () => k3(C.muted, 0.55 * f.rooms * A))
    }
  }
  // ---- the upper layer as a plane: room outlines repeated at return-to-go = 1 ----
  if (f.ghost > 0 && h > 0.01) {
    const g = k3(C.gold, 0.32 * f.ghost * A)
    for (let k = 0; k < 3; k++) {
      const t = roomTop(k)
      const l = roomLeft
      const r = roomLeft + ROOM_W
      const b = t + ROOM_D
      const c: V3[] = [[l, h, t], [r, h, t], [r, h, b], [l, h, b], [l, h, t]]
      segs.poly(c.map(S), () => g)
    }
  }
  // ---- a dashed stem from the key up to the layer, where the path reaches it ----
  if (f.ghost > 0 && h > 0.01) {
    const kc = cellAt(0, KEY)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * h
      const b = a + 0.55 * (h / 8)
      segs.seg(S([kc[0], a, kc[2]]), S([kc[0], b, kc[2]]), k3(C.coral, 0.5 * f.ghost * A))
    }
  }
  // ---- key and door (physical objects, coral) ----
  for (const l of KEY_LINES) segs.poly(l.map(S), () => k3(C.coral, 1.6 * f.key * A))
  for (const l of DOOR_LINES) segs.poly(l.map(S), () => k3(C.coral, 1.15 * f.door * A))
  if (f.key > 1.02) {
    const p = S(cellAt(0, KEY))
    pts.add([p[0], p[1], 0], k3(C.coral, 0.5 * (f.key - 1) * A), 30)
  }
  if (f.door > 1.02) {
    const p = S([roomLeft + (DOOR[0] + 0.5) * CELL, 0, roomTop(2) + ROOM_D])
    pts.add([p[0], p[1], 0], k3(C.gold, 0.45 * (f.door - 1) * A), 40)
  }

  // ---- the 0 / 1 scale: a hairline at the key room's far-left corner ----
  const tickBase: V3 = [roomLeft - 0.45, 0, roomTop(0) + 0.2]
  if (f.ticks > 0) {
    const a = S(tickBase)
    const b = S([tickBase[0], LIFT * f.field.lift, tickBase[2]])
    segs.seg(a, b, k3(C.muted, 0.7 * f.ticks * A), k3(C.gold, 0.9 * f.ticks * A))
    segs.seg([a[0] - 0.05, a[1], 0], [a[0] + 0.05, a[1], 0], k3(C.muted, 0.8 * f.ticks * A))
    segs.seg([b[0] - 0.05, b[1], 0], [b[0] + 0.05, b[1], 0], k3(C.gold, 0.9 * f.ticks * A))
  }

  // ---- walkers: one dot per run, replaying it; a gold flash where a run earned the reward ----
  if (f.walkers && f.walkers.amount > 0) {
    const tau = f.walkers.tau
    runs.forEach((run) => {
      const len = runLength(run)
      if (tau < 0) return
      const q = runPoint(run, tau, 0)
      const p = S(q.p)
      if (tau <= len) pts.add([p[0], p[1], 0], k3(C.white, 0.5 * f.walkers!.amount * A), 4)
      else if (run.success) {
        const flash = Math.exp(-(tau - len) / 9)
        pts.add([p[0], p[1], 0], k3(C.gold, 1.1 * flash * f.walkers!.amount * A), 6 + 16 * flash)
      } else {
        const fade = Math.exp(-(tau - len) / 4)
        if (fade > 0.05) pts.add([p[0], p[1], 0], k3(C.white, 0.5 * fade * f.walkers!.amount * A), 4)
      }
    })
  }

  // ---- the highlighted run's head ----
  const hi = f.field.hi
  if (hi.run >= 0 && hi.amount > 0 && runs[hi.run]) {
    const q = runPoint(runs[hi.run], hi.head, h)
    const p = S(q.p)
    pts.add([p[0], p[1], 0], k3(C.white, 0.9 * hi.amount * A), 13)
  }

  // ---- the generated path, its prompt bead ----
  const parts = f.path.alpha > 0.003 && f.path.upto > 0 ? pathParts(f.path.upto, h, f.path.drop) : { solid: [], dashed: [], head: null }
  const start = S(runPoint(PATH_RUN, 0, h).p)
  if (f.prompt > 0) pts.add([start[0], start[1], 0], k3(C.gold, (0.9 + 0.8 * f.pulse) * f.prompt * A), 15 + 10 * f.pulse)
  if (parts.head) {
    const e = S(parts.head)
    pts.add([e[0], e[1], 0], k3(C.white, 1.1 * f.path.alpha * A), 12)
  }
  const startPx = toPx(start[0], start[1])

  return (
    <>
      <FlatStage bloom={0.85} threshold={0.2}>
        <RunField runs={runs} state={{ ...f.field, cam: f.cam, alpha: f.field.alpha * A }} colors={{ lav: C.lav, gold: C.gold, cyan: C.cyan, white: C.white }} />
        <Lines buf={segs} />
        <Sprites buf={pts} />
        {parts.solid.map((l, i) => <GlowLine key={`ps${i}`} points={l.map(S)} color={palette.ink} width={3.2} opacity={clamp01(0.95 * f.path.alpha * A)} />)}
        {parts.dashed.map((l, i) => <GlowLine key={`pd${i}`} points={l.map(S)} color={palette.ink} width={1.6} opacity={clamp01(0.55 * f.path.alpha * A)} dashed dash={0.07} gap={0.07} />)}
      </FlatStage>
      {/* the prompt's 1, beside its bead */}
      {f.prompt > 0.01 && (
        <div style={{ position: 'absolute', right: 1080 - startPx[0] + 16, top: startPx[1] - 24, fontFamily: FONT, fontSize: 34, fontWeight: 620, color: palette.diffusion, opacity: clamp01(f.prompt * A), textShadow: SHADOW, fontVariantNumeric: 'tabular-nums' }}>1</div>
      )}
      {/* the scale's labels */}
      {f.ticks > 0.01 &&
        (() => {
          const a = toPx(...(S(tickBase).slice(0, 2) as [number, number]))
          const b = toPx(...(S([tickBase[0], LIFT * f.field.lift, tickBase[2]]).slice(0, 2) as [number, number]))
          const st: React.CSSProperties = { position: 'absolute', fontFamily: FONT, fontSize: 30, fontWeight: 600, opacity: clamp01(f.ticks * A), textShadow: SHADOW, fontVariantNumeric: 'tabular-nums' }
          return (
            <>
              <div style={{ ...st, right: 1080 - a[0] + 14, top: a[1] - 20, color: palette.muted }}>0</div>
              <div style={{ ...st, right: 1080 - b[0] + 14, top: b[1] - 20, color: palette.diffusion }}>1</div>
            </>
          )
        })()}
      {children}
    </>
  )
}

/** Screen position (px) of a world point under a camera. */
export function px(cam: Cam, p: V3): V2 {
  const s = projector(cam)(p)
  return toPx(s[0], s[1])
}
export { lerp3 }
