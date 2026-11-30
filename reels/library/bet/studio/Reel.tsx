/**
 * Behavior Transformers, composed in Remotion. Visual language: a constellation of moves and the
 * stones that round it.
 *   hook         a dandelion of demonstrated moves around a robot; every move snaps to its stone
 *   problem      two fans of good moves; regression's copies converge on their mean, an empty point
 *   core         stones fall and ripple; where ripples meet, cell walls stay (Voronoi); Lloyd steps
 *                settle them; each move folds into its stone along a fine offset; light rises over the
 *                two fork stones and pools in their cells while the seam between them stays dark;
 *                one stone is sampled and its offset reaches the exact move
 *   evidence     the field leaves; Table 1, Block push, column P2
 *   implication  two runs, two modes; the moves unfold along their offsets back into the opening frame
 * Every time comes from out/props.json (measured narration); geometry is geometry.ts.
 */
import { Frame, type Honesty } from '@lineage/Frame'
import { FONT } from '@lineage/fonts'
import { SAFE, STAGE } from '@lineage/layout'
import { type ChartSpec, Label } from '@lineage/overlays'
import { hex, mix, palette } from '@lineage/palette'
import { DeepStage } from '@lineage/three'
import { clamp01, easeIn, easeInOut, easeOut, linear, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React, { useMemo } from 'react'
import { Audio, staticFile, useVideoConfig } from 'remotion'
import { CameraRig, GlowPoints, GroundGlow, Hairlines, type P3, PointWriter, type Pose, type Rgb, SegWriter, ThickLines, posePosition, project } from './gl'
import { RADIUS, type V2, build, edgeSegment, rippleArcs, rng, voronoiEdges } from './geometry'

type Props = {
  poster?: boolean
  header: { title: string; credit: string }
  honesty: Honesty[]
  timing: Timing
  events: Record<string, Span>
  chart: ChartSpec
  labels: Record<string, string[]>
  audio: string | null
}

// ----- colour ------------------------------------------------------------------------------------
// The stage renders in linear light and encodes to sRGB at the end, so hex colours are linearised
// here and intensities are linear (a perceived level L needs about L^2.2).
const toLin = (c: Rgb): Rgb => [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2]
const lin = (c: string): Rgb => toLin(hex(c))
const MOVE = toLin(mix(palette.ink, palette.field, 0.62)) // demonstrated moves: pale field light
const STONE = lin(palette.tokens) // BeT's discrete tokens: the site's tokens colour
const STONE_CORE = toLin(mix(palette.ink, palette.tokens, 0.35))
const WALL = toLin(mix(palette.tokens, palette.ink, 0.3))
const MINT = lin(palette.regression)
const EMBER = lin(palette.ember)
const INK = lin(palette.ink)
const GRID = toLin(mix(palette.muted, palette.field, 0.35))
const k3 = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k]

// ----- space ---------------------------------------------------------------------------------------
const WALL0 = 0.03 // the faint lattice of the opening (and closing) frame
const STONE0 = 0.16 // the faint stones of the opening (and closing) frame
/** Light fades out under the header and dims behind the captions, so text always reads. */
const STAGE_MASK = 'linear-gradient(to bottom, transparent 300px, black 470px, black 1290px, rgba(0,0,0,0.16) 1390px, rgba(0,0,0,0.16) 1920px)'
const W3 = (p: V2, y = 0): P3 => [p[0], y, -p[1]] // move space lies on the ground; forward is away
const lerp2 = (a: V2, b: V2, u: number): V2 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]
const smoothstep = (x: number) => x * x * (3 - 2 * x)

const P_OPEN: Pose = { target: [0, 0, -0.3], elev: 57, azim: 0, dist: 19.5, fov: 36 }
const P_HOOK: Pose = { target: [0, 0, -0.45], elev: 54, azim: 0, dist: 18.2, fov: 36 }
const P_FORK: Pose = { target: [0, 0, -1.05], elev: 50, azim: 0, dist: 17.6, fov: 36 }
const P_TOP: Pose = { target: [0, 0, -0.1], elev: 66, azim: -6, dist: 19.8, fov: 36 }
const P_CELL: Pose = { target: [-0.8, 0, -1.4], elev: 60, azim: -6, dist: 12, fov: 36 }
const P_LOW: Pose = { target: [0, 0.85, -1.0], elev: 20, azim: 18, dist: 16.5, fov: 36 }
const P_LOW2: Pose = { target: [0, 0.85, -1.0], elev: 23, azim: 30, dist: 16, fov: 36 }
const P_SAMPLE: Pose = { target: [-1.0, 0.35, -1.6], elev: 36, azim: 70, dist: 9, fov: 36 } // side-on, so the offset lies across the frame
const P_RUNS: Pose = { target: [0, 0.55, -0.8], elev: 33, azim: 5, dist: 17, fov: 36 }

function lerpPose(a: Pose, b: Pose, u: number): Pose {
  const l = (x: number, y: number) => x + (y - x) * u
  return { target: [l(a.target[0], b.target[0]), l(a.target[1], b.target[1]), l(a.target[2], b.target[2])], elev: l(a.elev, b.elev), azim: l(a.azim, b.azim), dist: l(a.dist, b.dist), fov: l(a.fov, b.fov) }
}

function useScene() {
  return useMemo(() => {
    const s = build()
    const r = rng(71)
    const phase = s.points.map(() => r.next() * Math.PI * 2)
    // Lloyd steps that actually move, so each hop reads as one iteration.
    const steps = s.steps.filter((st, i) => i === 0 || Math.max(...st.map((p, j) => Math.hypot(p[0] - s.steps[i - 1][j][0], p[1] - s.steps[i - 1][j][1]))) > 1e-3)
    // Order stones by angle, counter-clockwise from forward-left; the centre stone last.
    const ang = (p: V2) => ((Math.atan2(p[1], p[0]) * 180) / Math.PI - 100 + 720) % 360
    const order = s.stones.map((_, i) => i).sort((a, b) => (Math.hypot(...s.stones[a]) < 0.4 ? 1 : 0) - (Math.hypot(...s.stones[b]) < 0.4 ? 1 : 0) || ang(s.stones[a]) - ang(s.stones[b]))
    const rank = s.stones.map((_, i) => order.indexOf(i))
    const pmax = Math.max(...s.probs)
    // The two fork stones (highest probability), left one first.
    const forkStones = s.probs.map((p, i) => [p, i] as const).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => i).sort((a, b) => s.stones[a][0] - s.stones[b][0])
    // Pools: concentric arcs inside each converged cell.
    const pools = s.stones.map((_, i) => Array.from({ length: 17 }, (_, k) => ({ r: 0.1 + k * 0.095, arcs: rippleArcs(s.stones, i, 0.1 + k * 0.095) })))
    // Light shafts: fine vertical filaments around each stone.
    const shafts = s.stones.map(() => Array.from({ length: 48 }, () => {
      const a = r.next() * Math.PI * 2
      const d = 0.13 * Math.sqrt(r.next())
      return { dx: d * Math.cos(a), dz: d * Math.sin(a), h: 0.55 + 0.45 * r.next(), w: 0.6 + 0.4 * r.next() }
    }))
    // An example move for the offset close-up: a fork move in the left fork cell with a clear offset.
    const left = forkStones[0]
    const cands = s.points.map((p, n) => [n, Math.hypot(p[0] - s.stones[left][0], p[1] - s.stones[left][1])] as const).filter(([n]) => s.fork[n] && s.label[n] === left).sort((a, b) => a[1] - b[1])
    const example = cands[cands.length - 2][0] // an outer one, so its tag sits in clear space
    return { s, phase, steps, rank, pmax, forkStones, pools, shafts, example }
  }, [])
}

// ----- the reel ------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  const { events: ev, timing } = props
  const live = useTime()
  const T = timing.duration
  // The poster still loads props.json, which drops `poster: true`; its composition id still says so.
  const poster = !!props.poster || useVideoConfig().id.endsWith('-poster')
  const t = poster ? (ev.score.end + ev.sample.start) / 2 : live
  const G = useScene()
  const { s } = G
  const scene = (id: string) => timing.scenes.find((w) => w.id === id)!
  const labels = props.labels

  // ----- phase weights ---------------------------------------------------------------------------
  const round = ramp(t, ev.round.start, ev.round.end) * (1 - ramp(t, ev.unround.start, ev.unround.end))
  const focus = ramp(t, ev.fork.start, ev.fork.end) * (1 - ramp(t, ev.drop.start - 0.3, ev.drop.start + 0.3))
  const avg = ramp(t, ev.average.start, ev.average.end, easeInOut)
  const mintOn = (t >= ev.average.start ? 1 : 0) * (1 - ramp(t, ev.drop.start - 0.35, ev.drop.start + 0.2))
  const empty = ramp(t, ev.empty.start, ev.empty.end) * (1 - ramp(t, ev.drop.start - 0.35, ev.drop.start + 0.2))
  const core = t >= ev.drop.start
  const ripple = ramp(t, ev.ripple.start - 0.3, ev.ripple.start) * (1 - ramp(t, ev.lloyd.start, ev.lloyd.start + 0.5))
  const lloydU = ramp(t, ev.lloyd.start, ev.lloyd.end, linear) * (G.steps.length - 1)
  const offsetsGrow = ramp(t, ev.offsets.start, ev.offsets.end, easeOut)
  const fold = ramp(t, ev.fold.start, ev.fold.end) * (1 - ramp(t, ev.unfold.start, ev.unfold.end - 0.3))
  const score = ramp(t, ev.score.start, ev.score.end, easeOut)
  const sample = ramp(t, ev.sample.start, ev.sample.end)
  const offGrow = ramp(t, ev.offset.start, ev.offset.end, easeOut)
  const moveGrow = ramp(t, ev.move.start, ev.move.end, easeInOut)
  const impl = t >= ev.return.start
  const runs = ramp(t, ev.runs.start, ev.runs.end, easeInOut)
  const unfold = ramp(t, ev.unfold.start, ev.unfold.end, easeInOut)
  const settle = ramp(t, ev.unfold.start + 0.2, ev.loop.end, easeInOut) // everything returns to the opening levels
  const stage = clamp01(1 - ramp(t, ev.chart.start - 0.2, ev.chart.start + 0.15) + ramp(t, ev.return.start, ev.return.end))
  const shaftsUp = impl ? 1 - unfold : score
  const poolsOn = impl ? 0.75 * (1 - unfold) : score
  const drain = !impl ? ramp(t, ev.sample.start + 0.1, ev.offset.start + 0.15) : 0 // the sampled shaft condenses into its stone

  // ----- camera ----------------------------------------------------------------------------------
  let pose = P_OPEN
  pose = lerpPose(pose, P_HOOK, ramp(t, 0, ev.unround.start)) // eased from rest, so the loop joins smoothly
  pose = lerpPose(pose, P_FORK, ramp(t, ev.fork.start - 0.3, ev.fork.start + 1.5))
  pose = lerpPose(pose, P_TOP, ramp(t, ev.drop.start - 0.5, ev.lloyd.start))
  pose = lerpPose(pose, P_CELL, ramp(t, ev.offsets.start - 0.35, ev.offsets.end + 0.25))
  pose = lerpPose(pose, P_LOW, ramp(t, ev.tilt.start, ev.tilt.end))
  pose = lerpPose(pose, P_LOW2, ramp(t, ev.tilt.end, ev.sample.start, linear))
  pose = lerpPose(pose, P_SAMPLE, ramp(t, ev.sample.start - 0.1, ev.offset.start + 0.3))
  pose = lerpPose(pose, P_RUNS, ramp(t, ev.chart.start + 0.6, ev.return.start))
  pose = lerpPose(pose, P_OPEN, ramp(t, ev.unfold.start, ev.loop.end))
  pose = { ...pose, azim: pose.azim + 3.2 * Math.sin((2 * Math.PI * t) / T), elev: pose.elev + 1.1 * Math.sin((4 * Math.PI * t) / T) }
  const cam = posePosition(pose)
  const fog = (p: P3) => {
    const d = Math.hypot(p[0] - cam[0], p[1] - cam[1], p[2] - cam[2])
    return Math.min(1.3, Math.max(0.3, 1 - 1.3 * (d / pose.dist - 1)))
  }

  // ----- stones ----------------------------------------------------------------------------------
  // Before the core: faint stones at their final places (the opening frame), bright while rounding.
  const hookStone = (STONE0 + (1 - STONE0) * round) * (1 - ramp(t, ev.unround.start, ev.fork.end))
  const loopStone = STONE0 + (1 - STONE0) * (1 - settle) // implication: bright, settling back to faint
  const dropStart = (i: number) => ev.drop.start + G.rank[i] * 0.065
  const FALL = 0.36
  const RIPPLE_SPEED = 2.7 // world units per second: every wall is drawn before the first Lloyd step
  const land = (i: number) => dropStart(i) + FALL
  const lloydStones: V2[] = (() => {
    const k = Math.min(G.steps.length - 2, Math.floor(lloydU))
    const f = smoothstep(clamp01(lloydU - k))
    return G.steps[k].map((p, i) => lerp2(p, G.steps[k + 1][i], f))
  })()
  const stonePos = (i: number): P3 => {
    if (!core || impl) return W3(s.stones[i], 0.05)
    const u = clamp01((t - dropStart(i)) / FALL)
    return W3(lloydStones[i], 0.05 + 3.4 * (1 - easeIn(u)))
  }
  const stoneVisible = (i: number) => (!core ? hookStone : impl ? loopStone : t >= dropStart(i) ? Math.min(1, (t - dropStart(i)) / 0.12) : 0)
  const vocabPulse = (i: number) => {
    const at = ev.vocab.start + (G.rank[i] + 0.5) * ((ev.vocab.end - ev.vocab.start) / s.stones.length)
    return Math.exp(-(((t - at) / 0.16) ** 2))
  }
  const chosen = G.forkStones[0]
  const other = G.forkStones[1]
  const stoneGain = (i: number) => {
    let g = 1 + 1.6 * vocabPulse(i)
    if (!impl && score > 0) g *= G.forkStones.includes(i) ? 1 + 0.5 * score : 1 - 0.75 * score
    if (!impl && i === chosen) g *= 1 + 0.35 * sample + 0.35 * drain
    if (!impl && i === other) g *= 1 - 0.7 * sample
    if (impl && !G.forkStones.includes(i)) g *= 1 - 0.45 * runs * (1 - unfold)
    return g
  }

  // ----- walls -----------------------------------------------------------------------------------
  const wallLevel = (() => {
    if (!core) return WALL0 * (1 - ramp(t, ev.unround.start, ev.fork.end))
    if (impl) return 0.08 + (WALL0 - 0.08) * settle
    const bright = 0.42 - 0.3 * ramp(t, ev.lloyd.end, ev.offsets.start)
    return bright * (1 - 0.8 * ramp(t, ev.tilt.start, ev.score.start + 0.4))
  })()
  const wallSegs: [V2, V2][] = (() => {
    if (!core || impl) return s.edges.map((e) => edgeSegment(e)).filter((x): x is [V2, V2] => !!x)
    if (t < ev.lloyd.start) {
      const r = (i: number) => Math.max(0, RIPPLE_SPEED * (t - land(i)))
      return voronoiEdges(G.steps[0]).map((e) => edgeSegment(e, Math.min(r(e.i), r(e.j)))).filter((x): x is [V2, V2] => !!x)
    }
    return voronoiEdges(lloydStones).map((e) => edgeSegment(e)).filter((x): x is [V2, V2] => !!x)
  })()

  // ----- particles (demonstrated moves) ------------------------------------------------------------
  const tw = (n: number) => 0.84 + 0.16 * Math.sin((6 * Math.PI * t) / T + G.phase[n])
  const foldAmt = Math.max(round, fold)
  const movePos = (n: number): V2 => lerp2(s.points[n], s.stones[s.label[n]], foldAmt)
  const cellPulse = (n: number) => (core && !impl ? vocabPulse(s.label[n]) : 0)
  const moveGain = (n: number) => {
    let g = tw(n) * (1 - 0.55 * foldAmt) * (1 + 1.4 * cellPulse(n))
    if (!s.fork[n]) g *= 1 - 0.8 * focus
    else g *= 1 + 0.35 * focus
    if (core && !impl) g *= 1 - 0.3 * ripple
    return g
  }
  const radial = !core ? 1 : impl ? ramp(t, ev.unfold.start + 0.4, ev.loop.end) : 0

  const points = (pos: Float32Array, tint: Float32Array, size: Float32Array) => {
    const w = new PointWriter(pos, tint, size, 1200)
    // moves
    s.points.forEach((_, n) => {
      const p = W3(movePos(n), 0.03)
      w.add(p, k3(MOVE, 1.0 * moveGain(n) * fog(p)), 0.12)
    })
    // regression copies converging on the mean
    if (mintOn > 0 && t < ev.drop.start + 0.3) {
      s.points.forEach((pt, n) => {
        if (!s.fork[n] || avg <= 0 || avg >= 1) return
        const p = W3(lerp2(pt, s.meanFork, avg), 0.04)
        w.add(p, k3(MINT, 0.7 * mintOn), 0.07)
      })
      if (avg >= 1) w.add(W3(s.meanFork, 0.05), k3(MINT, 1.6 * mintOn), 0.2)
    }
    // regression's mean, remembered in the dark seam while the stones are scored
    const memory = !impl ? ramp(t, ev.score.start + 0.3, ev.score.end) * (1 - sample) : 0
    if (memory > 0) w.add(W3(s.meanFork, 0.05), k3(MINT, 1.1 * memory), 0.17)
    // stones
    s.stones.forEach((_, i) => {
      const v = stoneVisible(i) * stage
      if (v <= 0) return
      const p = stonePos(i)
      const g = v * stoneGain(i) * fog(p)
      w.add(p, k3(STONE_CORE, 1.25 * g), 0.22)
      w.add(p, k3(STONE, 0.3 * g), 0.62)
    })
    // pool light at the base of each shaft
    if (shaftsUp > 0) s.stones.forEach((st, i) => {
      const p = s.probs[i] / G.pmax
      if (p < 0.05) return
      let g = shaftsUp * p
      if (!impl && i === chosen) g *= 1 + 0.5 * sample
      if (!impl && i === other) g *= 1 - 0.8 * sample
      w.add(W3(st, 0.06), k3(STONE, 0.32 * g), 0.8)
    })
    // the robot
    w.add(W3([0, 0], 0.04), k3(INK, 0.9 * fog(W3([0, 0]))), 0.1)
    // the exact action(s)
    const targets: [V2, number][] = []
    if (!impl && offGrow > 0) targets.push([s.target(chosen), offGrow])
    if (impl) for (const i of G.forkStones) targets.push([s.target(i), runs * (1 - unfold)])
    for (const [tp, a] of targets) if (a > 0) w.add(W3(tp, 0.06), k3(EMBER, 1.4 * a), 0.2)
    // pucks travelling the chosen moves
    if (!impl && moveGrow > 0 && moveGrow < 1) w.add(W3(lerp2([0, 0], s.target(chosen), moveGrow), 0.07), k3(EMBER, 1.3), 0.2)
    if (impl && runs > 0 && runs < 1) for (const i of G.forkStones) w.add(W3(lerp2([0, 0], s.target(i), runs), 0.07), k3(EMBER, 1.3), 0.2)
    return w.n
  }

  // ----- hairlines -------------------------------------------------------------------------------
  const grid = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 900)
    const ring = (r: number, k: number) => {
      const n = 120
      for (let i = 0; i < n; i++) {
        const a0 = (2 * Math.PI * i) / n
        const a1 = (2 * Math.PI * (i + 1)) / n
        const p0 = W3([r * Math.cos(a0), r * Math.sin(a0)])
        const p1 = W3([r * Math.cos(a1), r * Math.sin(a1)])
        w.seg(p0, p1, k3(GRID, k * fog(p0)), k3(GRID, k * fog(p1)))
      }
    }
    ring(1, 0.012)
    ring(2, 0.012)
    ring(RADIUS, 0.04)
    for (let a = 0; a < 360; a += 30) {
      const d: V2 = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]
      for (let k = 0; k < 6; k++) {
        const r0 = 0.35 + ((RADIUS - 0.35) * k) / 6
        const r1 = 0.35 + ((RADIUS - 0.35) * (k + 1)) / 6
        const p0 = W3([d[0] * r0, d[1] * r0])
        const p1 = W3([d[0] * r1, d[1] * r1])
        w.seg(p0, p1, k3(GRID, 0.007 * fog(p0)), k3(GRID, 0.007 * fog(p1)))
      }
    }
    return w.n
  }

  // Radial move lines: each demonstrated move drawn from the robot (the dandelion).
  const radials = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 1200)
    if (radial <= 0 && focus <= 0) return 0
    s.points.forEach((_, n) => {
      let k = 0.075 * radial
      if (!core) k *= s.fork[n] ? 1 + 1.2 * focus : 1 - focus
      if (k <= 0.002) return
      const end = movePos(n)
      const segs = 4
      for (let j = 0; j < segs; j++) {
        const u0 = j / segs
        const u1 = (j + 1) / segs
        const a = W3(lerp2([0, 0], end, u0), 0.02)
        const b = W3(lerp2([0, 0], end, u1), 0.02)
        w.seg(a, b, k3(MOVE, k * u0 ** 1.4 * fog(a)), k3(MOVE, k * u1 ** 1.4 * fog(b)))
      }
    })
    return w.n
  }

  // Ripples while the stones land, and light pooled in the scored cells.
  const ripples = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 9000)
    if (stage <= 0) return 0
    if (core && !impl && ripple > 0) {
      s.stones.forEach((_, i) => {
        const age = t - land(i)
        if (age <= 0) return
        for (let e = 0; e < 4; e++) {
          const r = RIPPLE_SPEED * age - 0.26 * e
          if (r <= 0.02) continue
          const k = ripple * (1 - 0.24 * e) * Math.exp(-r * 0.5) * 0.32
          for (const arc of rippleArcs(G.steps[0], i, r)) w.poly(arc.map((p) => W3(p, 0.01)), () => k3(STONE, k))
        }
      })
    }
    // Vocabulary: each cell glows in turn.
    if (core && !impl && t > ev.vocab.start - 0.3 && t < ev.vocab.end + 0.4) {
      s.stones.forEach((_, i) => {
        const v = vocabPulse(i)
        if (v < 0.02) return
        for (const ring of G.pools[i]) {
          const k = 0.2 * v * Math.exp(-ring.r * 0.9)
          for (const arc of ring.arcs) w.poly(arc.map((p) => W3(p, 0.01)), () => k3(STONE, k))
        }
      })
    }
    if (poolsOn > 0) {
      s.stones.forEach((_, i) => {
        const p = s.probs[i] / G.pmax
        if (p < 0.05) return
        let g = poolsOn * p
        if (!impl && i === chosen) g *= 1 + 0.4 * sample
        if (!impl && i === other) g *= 1 - 0.8 * sample
        for (const ring of G.pools[i]) {
          const k = 0.22 * g * Math.exp(-ring.r * 1.25)
          for (const arc of ring.arcs) w.poly(arc.map((q) => W3(q, 0.01)), (u) => k3(STONE, k * fog(W3(arc[Math.round(u * (arc.length - 1))]))))
        }
      })
    }
    return w.n
  }

  // Offsets: a fine line from each stone to the exact move it stands for.
  const offsetLevel = (() => {
    if (impl) return 0.1 * (1 - unfold)
    if (!core) return 0
    const base = 0.3 * offsetsGrow * (1 - 0.4 * ramp(t, ev.fold.end, ev.tilt.start))
    return base * (1 - 0.7 * ramp(t, ev.tilt.start, ev.score.start + 0.3))
  })()
  const offsets = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 400)
    if (offsetLevel <= 0 || stage <= 0) return 0
    s.points.forEach((pt, n) => {
      const st = s.stones[s.label[n]]
      const g = impl ? 1 : offsetsGrow
      const end = lerp2(st, pt, g)
      const a = W3(st, 0.03)
      const b = W3(end, 0.03)
      w.seg(a, b, k3(INK, 0.15 * offsetLevel * fog(a)), k3(INK, offsetLevel * fog(b)))
    })
    return w.n
  }

  // Light shafts: probability rising from each stone.
  const shafts = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 2400)
    if (shaftsUp <= 0 || stage <= 0) return 0
    s.stones.forEach((st, i) => {
      const p = s.probs[i] / G.pmax
      let g = 1
      let hk = 1
      if (!impl && i === chosen) (g = 1 + 0.6 * sample), (hk = 1 - 0.88 * drain)
      else if (!impl) g = 1 - 0.85 * sample
      const H = 2.6 * p * shaftsUp * hk
      for (const f of G.shafts[i]) {
        const h = Math.max(0.03, H * f.h)
        const x = st[0] + f.dx
        const z = -st[1] + f.dz
        const segs = 5
        for (let j = 0; j < segs; j++) {
          const y0 = 0.05 + (h * j) / segs
          const y1 = 0.05 + (h * (j + 1)) / segs
          const k0 = 0.13 * g * f.w * (1 - j / segs) ** 1.6
          const k1 = 0.13 * g * f.w * (1 - (j + 1) / segs) ** 1.6
          w.seg([x, y0, z], [x, y1, z], k3(STONE, k0), k3(STONE, k1))
        }
      }
    })
    return w.n
  }

  // Regression trails: copies of the fork moves sliding to their mean.
  const mintTrails = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 200)
    if (mintOn <= 0) return 0
    const k = 0.16 * mintOn * (1 - ramp(t, ev.average.end, ev.empty.end))
    if (k <= 0) return 0
    s.points.forEach((pt, n) => {
      if (!s.fork[n]) return
      w.seg(W3(pt, 0.03), W3(lerp2(pt, s.meanFork, avg), 0.03), k3(MINT, 0.05 * k), k3(MINT, k))
    })
    return w.n
  }

  // ----- thick lines -----------------------------------------------------------------------------
  const walls = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 80)
    const k = wallLevel * stage
    if (k <= 0) return 0
    for (const [a, b] of wallSegs) {
      const n = 6
      for (let j = 0; j < n; j++) {
        const p0 = W3(lerp2(a, b, j / n), 0.015)
        const p1 = W3(lerp2(a, b, (j + 1) / n), 0.015)
        w.seg(p0, p1, k3(WALL, k * fog(p0)), k3(WALL, k * fog(p1)))
      }
    }
    return w.n
  }

  const robot = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 80)
    const rk = 0.42 * fog(W3([0, 0]))
    w.poly(ringPts([0, 0], 0.19), () => k3(INK, rk), true)
    w.seg(W3([0, 0.19], 0.03), W3([0, 0.33], 0.03), k3(INK, rk))
    return w.n
  }
  const rims = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 800)
    s.stones.forEach((_, i) => {
      const v = stoneVisible(i) * stage
      if (v <= 0) return
      const p = stonePos(i)
      const c: V2 = [p[0], -p[2]]
      w.poly(ringPts(c, 0.15, 72, p[1]), () => k3(STONE, 0.6 * v * Math.min(1.8, stoneGain(i)) * fog(p)), true)
    })
    return w.n
  }
  const ringPts = (c: V2, r: number, n = 64, y = 0.03): P3[] => Array.from({ length: n }, (_, i) => W3([c[0] + r * Math.cos((2 * Math.PI * i) / n), c[1] + r * Math.sin((2 * Math.PI * i) / n)], y))
  const marks = (pos: Float32Array, col: Float32Array) => {
    const w = new SegWriter(pos, col, 900)
    // regression: the mean, its empty ring and the move it would make
    if (empty > 0) {
      const ring = ringPts(s.meanFork, 0.34, 48, 0.04)
      for (let i = 0; i < ring.length; i += 2) w.seg(ring[i], ring[(i + 1) % ring.length], k3(MINT, 0.9 * empty))
      const n = 14
      for (let j = 0; j < n; j++) {
        const u0 = j / n
        const u1 = (j + 0.55) / n
        if (u1 > empty) break
        w.seg(W3(lerp2([0, 0], s.meanFork, u0 * 0.84), 0.04), W3(lerp2([0, 0], s.meanFork, u1 * 0.84), 0.04), k3(MINT, 0.8 * empty))
      }
    }
    const memory = !impl ? 0.45 * ramp(t, ev.score.start + 0.3, ev.score.end) * (1 - sample) : 0
    if (memory > 0) {
      const ring = ringPts(s.meanFork, 0.34, 48, 0.04)
      for (let i = 0; i < ring.length; i += 2) w.seg(ring[i], ring[(i + 1) % ring.length], k3(MINT, memory))
    }
    // the example offset, drawn bright during the close-up
    const ex = G.example
    const exOn = core && !impl ? ramp(t, ev.offsets.start + 0.3, ev.offsets.end) * (1 - ramp(t, ev.tilt.start - 0.3, ev.tilt.start + 0.2)) : 0
    if (exOn > 0) w.seg(W3(s.stones[s.label[ex]], 0.04), W3(s.points[ex], 0.04), k3(INK, 0.25 * exOn), k3(INK, 1.0 * exOn))
    // the sampled stone's offset, and the move from the robot
    if (!impl && offGrow > 0) w.seg(W3(s.stones[chosen], 0.07), W3(lerp2(s.stones[chosen], s.target(chosen), offGrow), 0.07), k3(INK, 0.5), k3(INK, 1.1))
    if (!impl && moveGrow > 0) w.seg(W3([0, 0], 0.05), W3(lerp2([0, 0], s.target(chosen), moveGrow), 0.05), k3(EMBER, 0.35), k3(EMBER, 1.1))
    if (impl && runs > 0) {
      const k = 1 - unfold
      for (const i of G.forkStones) {
        w.seg(W3([0, 0], 0.05), W3(lerp2([0, 0], s.target(i), runs), 0.05), k3(EMBER, 0.35 * k), k3(EMBER, 1.1 * k))
        w.seg(W3(s.stones[i], 0.07), W3(s.target(i), 0.07), k3(INK, 0.4 * k * runs), k3(INK, 0.9 * k * runs))
      }
    }
    return w.n
  }

  // ----- screen-space tags on 3D objects -----------------------------------------------------------
  // `away`: the tag sits on the far side of `at` from that point; `along`: beside the middle of a line.
  type Tag = { text: string; at: P3; o: number; color?: string; away?: P3; along?: P3; dx?: number; dy?: number }
  const tags: Tag[] = []
  const robotTag = 1 - ramp(t, ev.round.start - 0.3, ev.round.start) + (impl ? ramp(t, ev.loop.end - 0.4, ev.loop.end) : 0)
  tags.push({ text: 'robot', at: W3([0, 0]), o: robotTag, dx: 26, dy: 22 })
  const exTag = core && !impl ? ramp(t, ev.offsets.start + 0.4, ev.offsets.end + 0.2) * (1 - ramp(t, ev.tilt.start - 0.4, ev.tilt.start)) : 0
  if (exTag > 0) {
    const st = W3(s.stones[s.label[G.example]])
    const pt = W3(s.points[G.example])
    tags.push({ text: 'stone', at: st, o: exTag, away: pt })
    tags.push({ text: 'offset', at: pt, o: exTag, away: st })
  }
  const sTag = !impl ? ramp(t, ev.offset.start + 0.2, ev.offset.end) : 0
  if (sTag > 0) tags.push({ text: 'offset', at: W3(s.stones[chosen], 0.07), o: sTag, along: W3(s.target(chosen), 0.07) })
  const avgTag = empty * (1 - ramp(t, ev.drop.start - 0.5, ev.drop.start - 0.2))
  if (avgTag > 0) tags.push({ text: 'no demonstration here', at: W3(s.meanFork), o: avgTag, dy: -92, color: palette.regression })
  const placeTag = (g: Tag): React.CSSProperties => {
    const [ax, ay] = project(pose, g.at)
    if (g.away || g.along) {
      const [bx, by] = project(pose, (g.away ?? g.along)!)
      const len = Math.max(1e-6, Math.hypot(ax - bx, ay - by))
      let ux = (ax - bx) / len
      let uy = (ay - by) / len
      let x = ax
      let y = ay
      if (g.along) {
        x = (ax + bx) / 2
        y = (ay + by) / 2
        ;[ux, uy] = -ux * 1 < 0 ? [uy, -ux] : [-uy, ux] // perpendicular, the side that points up
        if (uy > 0) (ux = -ux), (uy = -uy)
      }
      const gap = g.away ? 44 : 30
      return { left: x + ux * gap, top: y + uy * gap, transform: `translate(${ux < -0.2 ? '-100%' : ux > 0.2 ? '0' : '-50%'}, -50%)` }
    }
    if (g.dx === undefined) return { left: ax, top: ay + (g.dy ?? 0), transform: 'translate(-50%, -50%)' }
    return { left: ax + g.dx, top: ay + (g.dy ?? 0), transform: 'translate(0, -50%)' }
  }

  return (
    <Frame header={props.header} honesty={props.honesty} cues={poster ? [] : timing.cues} duration={T}>
      {props.audio && !poster && <Audio src={staticFile(props.audio)} />}
      <div style={{ position: 'absolute', inset: 0, opacity: stage, maskImage: STAGE_MASK, WebkitMaskImage: STAGE_MASK }}>
        <DeepStage position={posePosition(pose)} target={pose.target} fov={pose.fov} bloom={0.95}>
          <CameraRig pose={pose} />
          <GroundGlow at={[0, 0]} radius={4.6} tint={k3(lin('#16243C'), 0.5)} />
          {poolsOn > 0 &&
            G.forkStones.map((i) => {
              let g = poolsOn
              if (!impl && i === chosen) g *= 1 + 0.4 * sample
              if (!impl && i === other) g *= 1 - 0.8 * sample
              return <GroundGlow key={i} at={[s.stones[i][0], -s.stones[i][1]]} radius={0.75} tint={k3(STONE, 0.2 * g)} />
            })}
          <Hairlines cap={900} fill={grid} order={0} />
          <Hairlines cap={1200} fill={radials} />
          <Hairlines cap={9000} fill={ripples} />
          <Hairlines cap={400} fill={offsets} />
          <Hairlines cap={2400} fill={shafts} />
          <Hairlines cap={200} fill={mintTrails} />
          <ThickLines cap={80} width={1.3} fill={walls} />
          <Hairlines cap={800} fill={rims} />
          <ThickLines cap={80} width={1.7} fill={robot} />
          <ThickLines cap={900} width={2.6} fill={marks} />
          <GlowPoints cap={1200} fill={points} />
        </DeepStage>
        {tags.map((g, i) => {
          if (g.o <= 0.01) return null
          return (
            <div key={i} style={{ position: 'absolute', ...placeTag(g), fontFamily: FONT, fontSize: 29, fontWeight: 480, fontStretch: '82%', color: g.color ?? palette.muted, opacity: clamp01(g.o), whiteSpace: 'nowrap', textShadow: `0 0 12px ${palette.ground}, 0 0 3px ${palette.ground}` }}>
              {g.text}
            </div>
          )
        })}
      </div>
      {/* Explanatory labels, at most one at a time. */}
      <Labels t={t} ev={ev} labels={labels} T={T} />
      {props.chart && <BetChart spec={props.chart} note={labels.evidence?.[0]} span={ev.chart} bars={ev.bars} zeros={ev.zeros} t={t} />}
      {poster && <PosterTitle />}
    </Frame>
  )
}

const Labels: React.FC<{ t: number; ev: Record<string, Span>; labels: Record<string, string[]>; T: number }> = ({ t, ev, labels, T }) => {
  const L = (scene: string, i: number) => labels[scene]?.[i]
  const items: { text?: string; span: Span; swatch?: { color: string; dashed?: boolean } }[] = [
    { text: L('hook', 0), span: { start: -1, end: ev.round.start + 0.1 } },
    { text: L('hook', 1), span: { start: ev.round.start + 0.2, end: ev.unround.start + 0.15 } },
    { text: L('problem', 0), span: { start: ev.fork.start + 0.1, end: ev.average.end - 0.15 } },
    { text: L('problem', 1), span: { start: ev.average.end - 0.05, end: ev.drop.start - 0.15 }, swatch: { color: palette.regression, dashed: true } },
    { text: L('core', 0), span: { start: ev.drop.start, end: ev.vocab.start - 0.1 } },
    { text: L('core', 1), span: { start: ev.vocab.start, end: ev.offsets.start - 0.1 } },
    { text: L('core', 2), span: { start: ev.offsets.start, end: ev.tilt.start + 0.2 } },
    { text: L('core', 3), span: { start: ev.tilt.start + 0.3, end: ev.sample.start - 0.05 } },
    { text: L('core', 4), span: { start: ev.sample.start + 0.05, end: ev.chart.start } },
    { text: L('implication', 0), span: { start: ev.runs.start, end: ev.unfold.start + 0.7 } },
    { text: L('implication', 1), span: { start: ev.unfold.start + 0.95, end: T + 1 } },
  ]
  return <>{items.map((it, i) => it.text && <Label key={i} text={it.text} span={it.span} t={t} swatch={it.swatch} />)}</>
}

/** Table 1, Block push, column P2: one protocol, every row as reported, a shared zero. */
const BetChart: React.FC<{ spec: ChartSpec; note?: string; span: Span; bars: Span; zeros: Span; t: number }> = ({ spec, note, span, bars, zeros, t }) => {
  const o = Math.min(clamp01((t - span.start - 0.3) / 0.4), clamp01((span.end - t) / 0.35))
  if (o <= 0) return null
  const [lead, ...rest] = spec.rows
  const full = SAFE.right - SAFE.left - 170
  const g = ramp(t, bars.start, bars.end, easeOut)
  const lines = 9
  return (
    <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: STAGE.top + 70, fontFamily: FONT, opacity: o }}>
      <div style={{ fontSize: 46, fontWeight: 600, fontStretch: '108%', color: palette.ink, letterSpacing: '-0.005em', lineHeight: 1.08 }}>{spec.head}</div>
      <div style={{ marginTop: 14, fontSize: 28, color: palette.muted, lineHeight: 1.25 }}>{spec.sub}</div>
      <div style={{ position: 'relative', marginTop: 74 }}>
        <div style={{ position: 'absolute', left: 0, top: 50, bottom: 6, width: 2, background: palette.hairline }} />
        <div style={{ fontSize: 36, fontWeight: 560, fontStretch: '85%', color: palette.ink }}>{lead.label}</div>
        <div style={{ position: 'relative', marginTop: 14, display: 'flex', alignItems: 'center', gap: 22, height: 64 }}>
          {/* the 100% end of the shared scale, so 71% reads as a share */}
          <div style={{ position: 'absolute', left: 0, width: full, top: 32, height: 1, background: palette.hairline, opacity: ramp(t, bars.start - 0.4, bars.start) }} />
          <div style={{ position: 'absolute', left: full - 1, top: 14, height: 36, width: 2, background: palette.hairline, opacity: ramp(t, bars.start - 0.4, bars.start) }} />
          <div style={{ position: 'relative', height: 58, width: Math.max(2, full * lead.value * g), filter: `drop-shadow(0 0 14px ${palette.tokens}88)` }}>
            {Array.from({ length: lines }, (_, i) => (
              <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: (i * 58) / (lines - 1) - 1, height: 2.4, background: palette.tokens, opacity: 0.55 + 0.45 * Math.sin((Math.PI * (i + 0.5)) / lines) }} />
            ))}
          </div>
          <div style={{ fontSize: 66, fontWeight: 640, color: palette.ink, opacity: clamp01((g - 0.55) / 0.45), fontVariantNumeric: 'tabular-nums' }}>{lead.display}</div>
        </div>
        <div style={{ marginTop: 46, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {rest.map((r, i) => {
            const a = ramp(t, zeros.start + i * 0.13, zeros.start + i * 0.13 + 0.3, easeOut)
            return (
              <div key={r.label} style={{ display: 'flex', alignItems: 'baseline', gap: 18, height: 50, opacity: a, transform: `translateX(${(1 - a) * 14}px)` }}>
                <div style={{ width: 3, height: 40, background: palette.muted, alignSelf: 'center', marginLeft: 0 }} />
                <div style={{ fontSize: 38, fontWeight: 620, color: palette.ink, width: 76, fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
                <div style={{ fontSize: 31, fontWeight: 470, fontStretch: '88%', color: palette.muted }}>{r.label}</div>
              </div>
            )
          })}
        </div>
      </div>
      {note && <div style={{ marginTop: 44, fontSize: 25, color: palette.muted, opacity: ramp(t, zeros.end - 0.2, zeros.end + 0.3) }}>{note}</div>}
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1330, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    Round each move.
    <br />
    Keep every mode.
  </div>
)

export default Reel
