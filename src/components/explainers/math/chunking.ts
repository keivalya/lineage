/**
 * Action chunking with and without temporal ensembling (ACT, §IV-A).
 * Each query at step q predicts actions for [q, q + H). Predictions drift from the ideal trajectory the
 * further they look ahead, so executing chunk after chunk jumps at boundaries; temporal ensembling queries
 * every step and averages all predictions for the same step with weights w_i = exp(−m·i), i = 0 the oldest.
 */
import { mulberry32 } from './rng'

export const ideal = (t: number) => 0.55 * Math.sin(t / 6) + 0.25 * Math.sin(t / 2.3 + 1)

export interface Chunk {
  query: number
  /** Predicted action for each step in [query, query + H). */
  actions: number[]
}

export function predict(query: number, horizon: number, seed = 11, drift = 0.5): Chunk {
  const rand = mulberry32(seed + query * 7919)
  const slope = (rand() - 0.5) * drift
  const actions = Array.from({ length: horizon }, (_, i) => ideal(query + i) + slope * (i / Math.max(1, horizon)))
  return { query, actions }
}

export interface Rollout {
  queries: number[]
  chunks: Chunk[]
  executed: number[]
  /** Largest change between consecutive executed actions. */
  maxJump: number
}

export function rollout(steps: number, horizon: number, execute: number, ensemble: boolean, m = 0.1): Rollout {
  const every = ensemble ? 1 : Math.max(1, Math.min(execute, horizon))
  const queries: number[] = []
  for (let q = 0; q < steps; q += every) queries.push(q)
  const chunks = queries.map((q) => predict(q, horizon))
  const executed: number[] = []
  for (let t = 0; t < steps; t++) {
    if (!ensemble) {
      const c = chunks[Math.floor(t / every)]!
      executed.push(c.actions[t - c.query]!)
      continue
    }
    // All chunks whose window covers t, oldest first.
    const covering = chunks.filter((c) => c.query <= t && t < c.query + horizon)
    let num = 0
    let den = 0
    covering.forEach((c, i) => {
      const w = Math.exp(-m * i)
      num += w * c.actions[t - c.query]!
      den += w
    })
    executed.push(num / den)
  }
  let maxJump = 0
  for (let t = 1; t < steps; t++) maxJump = Math.max(maxJump, Math.abs(executed[t]! - executed[t - 1]!))
  return { queries, chunks, executed, maxJump }
}
