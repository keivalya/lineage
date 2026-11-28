/**
 * Illustrative noise-to-data paths. Each sample pairs a Gaussian noise point x0 with a data point x1.
 * Flow matching (optimal-transport path): x(t) = (1 − t)·x0 + t·x1, a straight line, so Euler
 * integration with any number of steps lands exactly on x1.
 * Diffusion (variance-preserving path): x(θ) = cos θ·x0 + sin θ·x1 for θ ∈ [0, π/2], a curved arc;
 * Euler steps along it cut the corner, so few steps land off the data. Sampling noise is drawn
 * as a jitter that decays to zero at the end.
 */
import { gaussian, mulberry32 } from './rng'

export type Pt = [number, number]

export interface Pair {
  x0: Pt
  x1: Pt
}

/** Data: two interleaved crescents in roughly [−1.6, 1.6]². */
export function samplePairs(n: number, seed = 7): Pair[] {
  const rand = mulberry32(seed)
  const pairs: Pair[] = []
  for (let i = 0; i < n; i++) {
    const upper = i % 2 === 0
    const a = Math.PI * (0.08 + 0.84 * rand())
    const r = 0.95 + 0.12 * (rand() - 0.5)
    const x1: Pt = upper ? [r * Math.cos(a) - 0.45, r * Math.sin(a) - 0.2] : [0.45 - r * Math.cos(a), 0.2 - r * Math.sin(a)]
    const x0: Pt = [gaussian(rand) * 0.75, gaussian(rand) * 0.75]
    pairs.push({ x0, x1 })
  }
  return pairs
}

/** Euler integration of the straight flow-matching path: exact for any step count. */
export function flowPath(p: Pair, steps: number): Pt[] {
  const v: Pt = [p.x1[0] - p.x0[0], p.x1[1] - p.x0[1]]
  const out: Pt[] = [p.x0]
  let x = p.x0
  for (let k = 0; k < steps; k++) {
    x = [x[0] + v[0] / steps, x[1] + v[1] / steps]
    out.push(x)
  }
  return out
}

/**
 * Euler integration along the curved diffusion path. Sampling noise is drawn as a perturbation of
 * each plotted point that fades to zero at the end, so the endpoint shows only the integration error.
 */
export function diffusionPath(p: Pair, steps: number, seed = 0, jitter = 0.12): Pt[] {
  const rand = mulberry32(seed)
  const dTheta = Math.PI / 2 / steps
  const out: Pt[] = [p.x0]
  let x = p.x0
  for (let k = 0; k < steps; k++) {
    const th = k * dTheta
    const v: Pt = [-Math.sin(th) * p.x0[0] + Math.cos(th) * p.x1[0], -Math.sin(th) * p.x0[1] + Math.cos(th) * p.x1[1]]
    x = [x[0] + dTheta * v[0], x[1] + dTheta * v[1]]
    const fade = jitter * (1 - (k + 1) / steps)
    out.push([x[0] + fade * gaussian(rand), x[1] + fade * gaussian(rand)])
  }
  return out
}

/** Exact point on the curved path, for drawing the ideal arc. */
export const arcPoint = (p: Pair, t: number): Pt => {
  const th = (t * Math.PI) / 2
  return [Math.cos(th) * p.x0[0] + Math.sin(th) * p.x1[0], Math.cos(th) * p.x0[1] + Math.sin(th) * p.x1[1]]
}

export const distance = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])

/** Mean distance between where integration ends and the data point it should reach. */
export function meanEndError(paths: Pt[][], pairs: Pair[]): number {
  let s = 0
  paths.forEach((path, i) => {
    s += distance(path[path.length - 1]!, pairs[i]!.x1)
  })
  return s / paths.length
}
