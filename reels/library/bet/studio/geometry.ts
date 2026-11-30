/**
 * BeT geometry: a two-dimensional move space around a robot, the demonstrated moves in it, k-means
 * stones, the nearest-stone (Voronoi) cells they cut the space into, and the ripples that draw them.
 *
 * Ported from ../bet_space.py (same algorithms; the drawn dataset is retuned so each fork mode falls in
 * exactly one cell and its offset reads on screen). Everything here is an illustration of the method (storyboard
 * `simplifications`), but the computations are the real ones: Lloyd's algorithm for k-means, exact
 * nearest-stone boundaries clipped to the disc, and BeT's encoding move = stone + offset, with the
 * offset the move minus its nearest stone. Deterministic: the same numbers on every render.
 */

export type V2 = [number, number]

export const RADIUS = 3 // the move disc: direction from the centre is a move's direction, distance its size

/** Deterministic RNG (mulberry32) with Gaussian draws. */
export function rng(seed: number) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-12, next()))) * Math.cos(2 * Math.PI * next())
  return { next, gauss }
}
type Rng = ReturnType<typeof rng>

const rad = (deg: number) => (deg * Math.PI) / 180
export const polarPt = (deg: number, r: number): V2 => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg))]

function cluster(r: Rng, angle: number, radius: number, n: number, spreadDeg: number, spreadR: number): V2[] {
  return Array.from({ length: n }, () => polarPt(angle + r.gauss() * spreadDeg, radius + r.gauss() * spreadR))
}

/**
 * Demonstrated moves (90 degrees = straight ahead) from one dataset of many situations, mirrored left
 * to right so the drawing stays symmetric. `fork` marks what demonstrators did in the one situation
 * the reel zooms in on: a long move forward-left or forward-right. Shorter moves in nearly the same
 * direction come from other situations, so each fork mode shares its cell and the stone sits a little
 * inside it, which leaves a visible offset.
 */
export function moves(seed = 2206): { pts: V2[]; fork: boolean[] } {
  const r = rng(seed)
  const groups: [V2[], boolean][] = [
    [cluster(r, 122, 2.45, 30, 7, 0.1), true], // the fork situation, forward-left
    [cluster(r, 136, 1.38, 26, 11, 0.13), false], // shorter, nearly the same direction
    [cluster(r, 181, 2.3, 22, 8, 0.15), false], // left
    [cluster(r, 229, 1.95, 16, 8, 0.15), false], // back-left
  ]
  const back = cluster(r, 270, 1.72, 9, 6, 0.16)
  const fine = Array.from({ length: 10 }, () => [r.gauss() * 0.24, -0.1 + r.gauss() * 0.22] as V2) // small corrections
  const left: V2[] = []
  const forkLeft: boolean[] = []
  for (const [g, f] of groups) for (const p of g) (left.push(p), forkLeft.push(f))
  const mirror = (p: V2): V2 => [-p[0], p[1]]
  const pts = [...left, ...left.map(mirror), ...back, ...back.map(mirror), ...fine, ...fine.map(mirror)]
  const fork = [...forkLeft, ...forkLeft, ...Array(2 * (back.length + fine.length)).fill(false)]
  return {
    pts: pts.map(([x, y]) => {
      const d = Math.hypot(x, y)
      return d > RADIUS - 0.1 ? ([(x / d) * (RADIUS - 0.1), (y / d) * (RADIUS - 0.1)] as V2) : ([x, y] as V2)
    }),
    fork,
  }
}

/** A fixed, symmetric start for Lloyd's algorithm, deliberately off the final centres so the steps show. */
export function kmeansStart(): V2[] {
  const left = [polarPt(103, 1.45), polarPt(160, 2.62), polarPt(214, 1.3)]
  return [...left, ...left.map(([x, y]) => [-x, y] as V2), [0, -2.05], [0, 0.55]]
}

export function nearest(p: V2, stones: V2[]): number {
  let best = 0
  let d2 = Infinity
  stones.forEach((s, i) => {
    const d = (p[0] - s[0]) ** 2 + (p[1] - s[1]) ** 2
    if (d < d2) (d2 = d), (best = i)
  })
  return best
}

/** Stone positions after each Lloyd step, from `start`, until they stop moving. */
export function lloyd(points: V2[], start: V2[], iters = 60): V2[][] {
  const out: V2[][] = [start.map((s) => [...s] as V2)]
  let c = start
  for (let it = 0; it < iters; it++) {
    const sum = c.map(() => [0, 0, 0])
    for (const p of points) {
      const i = nearest(p, c)
      sum[i][0] += p[0]
      sum[i][1] += p[1]
      sum[i][2] += 1
    }
    const next = c.map((s, i) => (sum[i][2] ? ([sum[i][0] / sum[i][2], sum[i][1] / sum[i][2]] as V2) : s))
    out.push(next)
    const shift = Math.max(...next.map((s, i) => Math.hypot(s[0] - c[i][0], s[1] - c[i][1])))
    c = next
    if (shift < 1e-7) break
  }
  return out
}

export type Edge = { i: number; j: number; mid: V2; d: V2; s0: number; s1: number; h: number }

/**
 * Exact nearest-stone boundaries inside the disc: for each pair, the interval of their bisector where
 * they are the two nearest stones.
 */
export function voronoiEdges(stones: V2[], radius = RADIUS): Edge[] {
  const edges: Edge[] = []
  const k = stones.length
  const dot = (a: V2, b: V2) => a[0] * b[0] + a[1] * b[1]
  for (let i = 0; i < k; i++) {
    for (let j = i + 1; j < k; j++) {
      const si = stones[i]
      const sj = stones[j]
      const mid: V2 = [(si[0] + sj[0]) / 2, (si[1] + sj[1]) / 2]
      const n: V2 = [sj[0] - si[0], sj[1] - si[1]]
      const dist = Math.hypot(n[0], n[1])
      if (dist < 1e-9) continue
      const d: V2 = [-n[1] / dist, n[0] / dist]
      let lo = -Infinity
      let hi = Infinity
      let ok = true
      for (let m = 0; m < k; m++) {
        if (m === i || m === j) continue
        const g: V2 = [stones[m][0] - si[0], stones[m][1] - si[1]]
        const rhs = dot(stones[m], stones[m]) - dot(si, si) - 2 * dot(mid, g)
        const coef = 2 * dot(d, g)
        if (Math.abs(coef) < 1e-12) {
          if (rhs < 0) {
            ok = false
            break
          }
          continue
        }
        if (coef > 0) hi = Math.min(hi, rhs / coef)
        else lo = Math.max(lo, rhs / coef)
      }
      if (!ok || hi <= lo) continue
      const b = dot(mid, d)
      const c = dot(mid, mid) - radius * radius
      const disc = b * b - c
      if (disc <= 0) continue
      lo = Math.max(lo, -b - Math.sqrt(disc))
      hi = Math.min(hi, -b + Math.sqrt(disc))
      if (hi - lo > 1e-4) edges.push({ i, j, mid, d, s0: lo, s1: hi, h: dist / 2 })
    }
  }
  return edges
}

/** The part of an edge that ripples of radius `reach` (from both of its stones) have touched. */
export function edgeSegment(e: Edge, reach?: number): [V2, V2] | null {
  let a = e.s0
  let b = e.s1
  if (reach !== undefined) {
    if (reach <= e.h) return null
    const w = Math.sqrt(reach * reach - e.h * e.h)
    a = Math.max(a, -w)
    b = Math.min(b, w)
  }
  if (b - a < 1e-4) return null
  return [
    [e.mid[0] + a * e.d[0], e.mid[1] + a * e.d[1]],
    [e.mid[0] + b * e.d[0], e.mid[1] + b * e.d[1]],
  ]
}

/** Arcs of the circle of radius r around stone i that lie in its own cell and inside the disc. */
export function rippleArcs(stones: V2[], i: number, r: number, radius = RADIUS, samples = 144): V2[][] {
  if (r <= 1e-3) return []
  const pts: V2[] = []
  const own: boolean[] = []
  for (let s = 0; s < samples; s++) {
    const a = (2 * Math.PI * s) / samples
    const p: V2 = [stones[i][0] + r * Math.cos(a), stones[i][1] + r * Math.sin(a)]
    pts.push(p)
    own.push(nearest(p, stones) === i && Math.hypot(p[0], p[1]) <= radius)
  }
  if (!own.some(Boolean)) return []
  if (own.every(Boolean)) return [[...pts, pts[0]]]
  const start = own.findIndex((o) => !o)
  const arcs: V2[][] = []
  let cur: V2[] = []
  for (let k = 0; k < samples; k++) {
    const idx = (start + k) % samples
    if (own[idx]) cur.push(pts[idx])
    else if (cur.length) (arcs.push(cur), (cur = []))
  }
  if (cur.length) arcs.push(cur)
  return arcs.filter((a) => a.length >= 2)
}

export type Space = {
  points: V2[]
  fork: boolean[]
  steps: V2[][] // stone positions: the fixed start, then each Lloyd step
  stones: V2[] // converged
  label: number[] // nearest stone of every move
  probs: number[] // share of the fork situation's moves that round to each stone (plus a little everywhere)
  meanFork: V2 // what MSE regression outputs in the fork situation
  edges: Edge[] // converged cell walls
  target: (stone: number) => V2
}

/** Everything the reel draws, computed once. */
export function build(): Space {
  const { pts, fork } = moves()
  const steps = lloyd(pts, kmeansStart())
  const stones = steps[steps.length - 1]
  const label = pts.map((p) => nearest(p, stones))
  const counts = stones.map((_, i) => pts.filter((_, n) => fork[n] && label[n] === i).length)
  const z = counts.reduce((a, c) => a + c + 0.35, 0)
  const probs = counts.map((c) => (c + 0.35) / z) // a little mass everywhere, like a softmax
  const fp = pts.filter((_, n) => fork[n])
  const meanFork: V2 = [fp.reduce((a, p) => a + p[0], 0) / fp.length, fp.reduce((a, p) => a + p[1], 0) / fp.length]
  /** BeT's action after sampling `stone` here: the stone plus the mean offset of this situation's moves in its cell. */
  const target = (stone: number): V2 => {
    const sel = pts.filter((_, n) => fork[n] && label[n] === stone)
    if (!sel.length) return stones[stone]
    return [sel.reduce((a, p) => a + p[0], 0) / sel.length, sel.reduce((a, p) => a + p[1], 0) / sel.length]
  }
  return { points: pts, fork, steps, stones, label, probs, meanFork, edges: voronoiEdges(stones), target }
}
