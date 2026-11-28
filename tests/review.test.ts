import { describe, expect, it } from 'vitest'
import { scoreCatalog, scoreFact } from '@/lib/review'
import type { Fact, Source } from '@/schema'
import { run } from './helpers'

const sources = new Map<string, Source>([
  ['p', { id: 'p', kind: 'paper' } as Source],
  ['b', { id: 'b', kind: 'blog' } as Source],
])
const f = (over: Partial<Fact<number>>): Fact<number> => ({ status: 'reported', value: 1, sources: [{ id: 'p', locator: 'Table 1', quote: 'x' }], ...over })

describe('review scoring', () => {
  it('ranks paper tables above blogs, vague locators, conflicts and low confidence', () => {
    const best = scoreFact(f({}), sources)
    expect(best).toBe(1)
    expect(scoreFact(f({ sources: [{ id: 'b', locator: 'Table 1', quote: 'x' }] }), sources)).toBeLessThan(best)
    expect(scoreFact(f({ sources: [{ id: 'p', locator: 'abstract', quote: 'x' }] }), sources)).toBeLessThan(best)
    expect(scoreFact(f({ note: 'Blog value differs from paper' }), sources)).toBeLessThan(best)
    expect(scoreFact(f({ confidence: 'low' }), sources)).toBe(0.5)
    expect(scoreFact(f({ sources: [{ id: 'p', locator: 'Table 1' }] }), sources)).toBeCloseTo(0.9)
  })
  it('scores every valued fact in the example catalog', () => {
    const scored = scoreCatalog(run().catalog)
    expect(scored.length).toBeGreaterThan(20)
    expect(scored.every((s) => s.score > 0 && s.score <= 1)).toBe(true)
    expect(scored[0]!.score).toBeLessThanOrEqual(scored.at(-1)!.score)
  })
})
