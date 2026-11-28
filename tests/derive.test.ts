import { describe, expect, it } from 'vitest'
import { deriveHorizon, deriveModel, deriveOpenness, deriveTotalParams, resolveLane, wilson } from '@/lib/derive'
import type { Model } from '@/schema'
import { clone, run } from './helpers'
import { exampleModel } from './fixtures/example-catalog'

const base = () => clone(exampleModel) as unknown as Model
const catalog = () => run().catalog

describe('derived params and horizon', () => {
  it('passes through a total that is not undisclosed', () => {
    const t = deriveTotalParams(base())
    expect(t.status).toBe('derived')
    expect(t.value).toBe(2.6e9)
  })
  it('sums leaves when the total is undisclosed and every leaf is known', () => {
    const m = base()
    m.architecture!.totalParams = { status: 'undisclosed', sources: [] }
    const t = deriveTotalParams(m)
    expect(t).toMatchObject({ status: 'derived', value: 2.6e9, formula: 'Σ leaf component params' })
    expect(t.inputs).toEqual([
      'architecture.components.vision-encoder.params',
      'architecture.components.language-model.params',
      'architecture.components.action-expert.params',
    ])
  })
  it('stays undisclosed when a leaf is unknown', () => {
    const m = base()
    m.architecture!.totalParams = { status: 'undisclosed', sources: [] }
    m.architecture!.components[3]!.params = { status: 'undisclosed', sources: [] }
    expect(deriveTotalParams(m).status).toBe('undisclosed')
  })
  it('derives horizon seconds from chunk and control rate', () => {
    expect(deriveHorizon(base())).toMatchObject({ status: 'derived', value: 1, formula: 'chunk ÷ control rate' })
    const m = base()
    m.inference!.controlHz = { status: 'undisclosed', sources: [] }
    expect(deriveHorizon(m).status).toBe('undisclosed')
  })
})

describe('wilson interval', () => {
  it('matches a known value', () => {
    const { lo, hi } = wilson(50, 100)
    expect(lo).toBeCloseTo(40.38, 1)
    expect(hi).toBeCloseTo(59.62, 1)
  })
  it('stays inside 0–100 at the extremes', () => {
    expect(wilson(100, 20).hi).toBeLessThanOrEqual(100)
    expect(wilson(0, 20).lo).toBeGreaterThanOrEqual(0)
  })
})

describe('openness', () => {
  it('reads levels from links and own public data', () => {
    const c = catalog()
    const m = base()
    expect(deriveOpenness(m, c)).toEqual({ openness: ['paper-only'], level: 2 })
    m.links.code = 'https://github.com/example/example'
    m.links.weights = 'https://huggingface.co/example/example'
    expect(deriveOpenness(m, c).level).toBe(4)
    const withData = { ...c, datasets: c.datasets.map((d) => (d.id === 'example-teleop' ? { ...d, org: ['example-lab'] } : d)) }
    expect(deriveOpenness(m, withData)).toEqual({ openness: ['weights', 'code', 'data'], level: 5 })
    const closed = base()
    closed.links = {}
    expect(deriveOpenness(closed, c)).toEqual({ openness: ['closed'], level: 0 })
  })
})

describe('lanes', () => {
  it('follows explicit lane, lead org, class, then fallback', () => {
    const c = catalog()
    const m = base()
    expect(resolveLane(m, c)).toBe('lane-example')
    expect(resolveLane({ ...m, lane: 'lane-open' }, c)).toBe('lane-open')
    const stranger = { ...m, org: ['someone-else', 'example-lab'] }
    expect(resolveLane(stranger, c)).toBe('lane-open')
    const wam = { ...stranger, facets: { ...m.facets, class: { primary: 'wam' as const, also: [] } } }
    expect(resolveLane(wam, c)).toBe('lane-wam')
  })
})

describe('deriveModel', () => {
  it('collects stages, inputs, colour, sources and intervals', () => {
    const v = deriveModel(base(), catalog())
    expect(v.derived.stages).toEqual(['pretrain'])
    expect(v.derived.inputs).toEqual(['rgb', 'language', 'proprio'])
    expect(v.derived.color).toEqual({ family: 'flow', variant: 'solid' })
    expect(v.derived.planning).toBe('none')
    expect(v.derived.embodimentCategories).toEqual(['single-arm'])
    expect(v.derived.sources).toEqual(['doe2025example'])
    expect(v.derived.intervals[0]?.lo).toBeGreaterThan(86)
    expect(v.derived.intervals[0]?.hi).toBeLessThan(93)
  })
  it('finds parents, children and siblings', () => {
    const c = catalog()
    const parent = base()
    const kidA = { ...base(), id: 'kid-a', lineage: [{ parent: parent.id, relation: 'successor' as const }] }
    const kidB = { ...base(), id: 'kid-b', lineage: [{ parent: parent.id, relation: 'variant' as const }] }
    const all = { ...c, models: [parent, kidA, kidB] }
    expect(deriveModel(parent, all).derived.children.map((x) => x.id)).toEqual(['kid-a', 'kid-b'])
    expect(deriveModel(kidA, all).derived.parents).toEqual([{ id: parent.id, relation: 'successor', delta: undefined }])
    expect(deriveModel(kidA, all).derived.siblings).toEqual(['kid-b'])
  })
})
