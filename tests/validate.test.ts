import { describe, expect, it } from 'vitest'
import { compareDates, precisionOf, validateCatalog } from '@/lib/validate'
import { TODAY, errors, exampleFixture, hasError, run, toRaw, warnings } from './helpers'

const model = (f: Parameters<NonNullable<Parameters<typeof run>[0]>>[0]) => f.models[0]!

describe('the example catalog', () => {
  it('validates with no errors and no warnings', () => {
    const r = run()
    expect(errors(r)).toEqual([])
    expect(warnings(r)).toEqual([])
    expect(r.catalog.models).toHaveLength(1)
  })
})

describe('facts', () => {
  it('requires a locator on every source ref', () => {
    expect(errors(run((f) => { model(f).date.sources[0].locator = '' })).length).toBeGreaterThan(0)
    expect(errors(run((f) => { delete model(f).date.sources[0].locator })).length).toBeGreaterThan(0)
  })
  it('requires sources on reported facts', () => {
    expect(hasError(run((f) => { model(f).date.sources = [] }), /needs at least one source/)).toBe(true)
  })
  it('forbids values on undisclosed facts', () => {
    expect(hasError(run((f) => { model(f).inference.latencyMs.value = 12 }), /must not carry a value/)).toBe(true)
  })
  it('requires a value on reported facts', () => {
    expect(hasError(run((f) => { delete model(f).inference.controlHz.value }), /needs a value/)).toBe(true)
  })
  it('requires formula and inputs on derived facts', () => {
    expect(hasError(run((f) => { delete model(f).architecture.totalParams.formula }), /needs a formula/)).toBe(true)
    expect(hasError(run((f) => { model(f).architecture.totalParams.inputs = [] }), /input paths/)).toBe(true)
  })
  it('keeps quotes to 15 words', () => {
    const long = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen'
    expect(hasError(run((f) => { model(f).date.sources[0].quote = long }), /15 words/)).toBe(true)
  })
  it('rejects unknown source ids', () => {
    expect(hasError(run((f) => { model(f).date.sources[0].id = 'nobody2020nothing' }), /unknown source/)).toBe(true)
  })
  it('does not treat a difference as a sum', () => {
    const r = run((f) => {
      const share = model(f).training[0].mixture[1].share
      Object.assign(share, { status: 'derived', value: 0.1, formula: '1 − example-teleop share', inputs: ['training.pretrain.mixture.example-teleop.share'], sources: [] })
    })
    expect(hasError(r, /does not equal the sum/)).toBe(false)
  })
  it('checks that derived inputs resolve and sums add up', () => {
    expect(hasError(run((f) => { model(f).architecture.totalParams.inputs[0] = 'architecture.components.nope.params' }), /does not resolve/)).toBe(true)
    expect(hasError(run((f) => { model(f).architecture.totalParams.value = 9e9 }), /does not equal the sum/)).toBe(true)
  })
})

describe('entities and references', () => {
  it('requires file name to equal id', () => {
    const raw = toRaw(exampleFixture())
    raw.entities.orgs[0]!.file = 'data/orgs/wrong-name.ts'
    const r = validateCatalog(raw, { today: TODAY })
    expect(r.issues.some((i) => i.level === 'error' && /file name must equal id/.test(i.message))).toBe(true)
  })
  it('rejects duplicate ids across kinds', () => {
    expect(hasError(run((f) => { f.datasets[1]!.id = 'example-lab' }), /already used/)).toBe(true)
  })
  it('errors on alias collisions within a kind and warns across kinds', () => {
    const same = run((f) => { f.datasets[1]!.aliases = ['Example Teleop'] })
    expect(hasError(same, /normalizes to/)).toBe(true)
    const cross = run((f) => { f.datasets[1]!.aliases = ['Example VLA'] })
    expect(hasError(cross, /normalizes to/)).toBe(false)
    expect(warnings(cross).some((w) => /search will show both/.test(w.message))).toBe(true)
  })
  it('rejects unknown orgs, datasets, embodiments and capabilities', () => {
    expect(hasError(run((f) => { model(f).org = ['nobody'] }), /unknown orgs id/)).toBe(true)
    expect(hasError(run((f) => { model(f).training[0].mixture[0].dataset = 'nothing' }), /unknown datasets id/)).toBe(true)
    expect(hasError(run((f) => { model(f).embodiments.value = ['robot-x'] }), /unknown embodiments id/)).toBe(true)
    expect(hasError(run((f) => {
      model(f).milestones = [{ date: '2025-01', capability: 'flying', claim: 'Flies.', sources: [{ id: 'doe2025example', locator: '§1' }] }]
    }), /unknown capability/)).toBe(true)
  })
  it('checks social sources', () => {
    expect(hasError(run((f) => { f.sources[0]!.kind = 'social' }), /org posted/)).toBe(true)
  })
  it('warns about unused sources', () => {
    const r = run((f) => {
      f.sources.push({ ...f.sources[1]!, id: 'unused2024x' })
    })
    expect(warnings(r).some((w) => /not referenced/.test(w.message))).toBe(true)
  })
})

describe('dates and lineage', () => {
  it('rejects future release dates', () => {
    expect(hasError(run((f) => { model(f).date.value = '2027-01-01' }), /in the future/)).toBe(true)
  })
  it('rejects a successor dated before its parent', () => {
    const r = run((f) => {
      const child = structuredClone(model(f))
      child.id = 'example-vla-2'
      child.name = 'Example VLA 2'
      child.aliases = []
      child.date.value = '2024-06-01'
      child.delta = 'Smaller.'
      child.lineage = [{ parent: 'example-vla', relation: 'successor' }]
      f.models.push(child)
    })
    expect(hasError(r, /dated before its parent/)).toBe(true)
  })
  it('rejects lineage cycles', () => {
    const r = run((f) => {
      const b = structuredClone(model(f))
      b.id = 'example-b'
      b.name = 'Example B'
      b.aliases = []
      b.delta = 'Different.'
      b.lineage = [{ parent: 'example-vla', relation: 'inspired-by' }]
      model(f).lineage = [{ parent: 'example-b', relation: 'inspired-by' }]
      model(f).delta = 'Different.'
      f.models.push(b)
    })
    expect(hasError(r, /lineage cycle/)).toBe(true)
  })
  it('compares month-precision dates', () => {
    expect(compareDates('2025-01', '2025-01-15')).toBe(0)
    expect(compareDates('2024-12', '2025-01-15')).toBeLessThan(0)
  })
})

describe('architecture', () => {
  it('checks leaf params against a reported total, with precision tolerance', () => {
    const tooFar = run((f) => {
      model(f).architecture.totalParams = { status: 'reported', value: 4e9, sources: [{ id: 'doe2025example', locator: '§3' }] }
    })
    expect(hasError(tooFar, /leaf params sum/)).toBe(true)
    const withinPrecision = run((f) => {
      model(f).architecture.totalParams = { status: 'reported', value: 3e9, asReported: '3B', sources: [{ id: 'doe2025example', locator: '§3' }] }
    })
    expect(hasError(withinPrecision, /leaf params sum/)).toBe(false)
  })
  it('checks compound nodes against their children', () => {
    const r = run((f) => {
      model(f).architecture.components[0].params = { status: 'reported', value: 5e9, sources: [{ id: 'doe2025example', locator: '§3' }] }
    })
    expect(hasError(r, /children of "vlm"/)).toBe(true)
  })
  it('rejects unknown edge endpoints and bad io pseudo-nodes', () => {
    expect(hasError(run((f) => { model(f).architecture.edges[0].to = 'nothing' }), /not a component/)).toBe(true)
    expect(hasError(run((f) => { model(f).architecture.edges[0].from = 'in:smell' }), /not an input modality/)).toBe(true)
  })
  it('requires a component that produces the primary action representation', () => {
    expect(hasError(run((f) => { delete model(f).architecture.components[3].produces }), /no component produces/)).toBe(true)
  })
  it('ties multi-system control to two or more systems', () => {
    expect(hasError(run((f) => { model(f).facets.control.value = 'multi-system' }), /two or more systems/)).toBe(true)
    const twoSystemsSingleControl = run((f) => {
      const rate = { status: 'reported', value: 10, sources: [{ id: 'doe2025example', locator: '§3' }] }
      model(f).architecture.systems = [
        { id: 'system-2', label: 'Slow', components: ['vlm'], rateHz: rate },
        { id: 'system-1', label: 'Fast', components: ['action-expert'], rateHz: rate },
      ]
    })
    expect(hasError(twoSystemsSingleControl, /control is single-system/)).toBe(true)
  })
})

describe('training stages', () => {
  it('rejects overlap between trainable and frozen', () => {
    expect(hasError(run((f) => { model(f).training[0].frozen = ['vlm', 'action-expert'] }), /both trainable and frozen/)).toBe(true)
  })
  it('rejects unknown components in a stage', () => {
    expect(hasError(run((f) => { model(f).training[0].trainable.push('ghost') }), /unknown component "ghost"/)).toBe(true)
  })
  it('requires reported shares to sum to one', () => {
    expect(hasError(run((f) => { model(f).training[0].mixture[0].share.value = 0.5 }), /shares sum/)).toBe(true)
  })
  it('requires an rl spec on rl stages', () => {
    expect(hasError(run((f) => { model(f).training[0].kind = 'rl' }), /needs an rl spec/)).toBe(true)
  })
  it('requires stage action representations to be listed in the facet', () => {
    expect(hasError(run((f) => { model(f).training[0].actionRep = 'discrete-bins' }), /doesn't list/)).toBe(true)
  })
})

describe('evals', () => {
  const evalOf = (f: Parameters<typeof model>[0]) => model(f).evals[0]
  it('rejects unknown protocols and wrong metrics', () => {
    expect(hasError(run((f) => { evalOf(f).protocol = 'example-bench/nope' }), /has no protocol/)).toBe(true)
    expect(hasError(run((f) => { evalOf(f).metric = 'avg-len' }), /measures/)).toBe(true)
  })
  it('rejects out-of-range values and setting mismatches', () => {
    expect(hasError(run((f) => { evalOf(f).value = 140 }), /outside/)).toBe(true)
    expect(hasError(run((f) => { evalOf(f).setting = 'zero-shot' }), /is fine-tuned/)).toBe(true)
  })
  it('requires protocol conditions with allowed values', () => {
    expect(hasError(run((f) => { delete evalOf(f).conditions }), /needs condition "training"/)).toBe(true)
    expect(hasError(run((f) => { evalOf(f).conditions = { training: 'sometimes' } }), /is not one of/)).toBe(true)
    expect(hasError(run((f) => { evalOf(f).conditions = { training: 'per-suite', seed: '1' } }), /no condition "seed"/)).toBe(true)
  })
  it('requires a claim on non-comparable protocols', () => {
    const r = run((f) => {
      f.benchmarks[0]!.protocols[0].comparable = false
    })
    expect(hasError(r, /need a claim/)).toBe(true)
  })
})

describe('tiers and facets', () => {
  it('requires every inference field on tier A', () => {
    expect(hasError(run((f) => { delete model(f).inference.planning }), /needs inference.planning/)).toBe(true)
  })
  it('requires compute and mixture amounts on tier A', () => {
    expect(hasError(run((f) => { delete model(f).training[0].compute.batch }), /compute.batch/)).toBe(true)
    expect(hasError(run((f) => { delete model(f).training[0].mixture[1].amount }), /amount for "example-web"/)).toBe(true)
  })
  it('requires architecture on tier B', () => {
    expect(hasError(run((f) => { model(f).tier = 'B'; delete model(f).architecture }), /needs architecture/)).toBe(true)
  })
  it('lets tier C carry parameters without a component graph, but not tier B', () => {
    const paramsOnly = { components: [], edges: [], systems: [], totalParams: { status: 'reported', value: 4.5e8, sources: [{ id: 'doe2025example', locator: 'Table 1' }] } }
    const tierC = run((f) => {
      f.models.push({
        id: 'tiny-params', name: 'Tiny Params', aliases: [], org: ['example-lab'],
        date: { status: 'reported', value: '2025-03', sources: [{ id: 'doe2025example', locator: 'abstract' }] },
        tier: 'C', facets: { class: { primary: 'generalist-policy', also: [] } }, summary: 'A tiny policy.',
        architecture: paramsOnly, links: {}, lastVerified: '2026-11-28',
      })
    })
    expect(errors(tierC)).toEqual([])
    expect(hasError(run((f) => { model(f).tier = 'B'; model(f).architecture = paramsOnly }), /at least one component and one edge/)).toBe(true)
  })
  it('accepts a minimal tier C model', () => {
    const r = run((f) => {
      f.models.push({
        id: 'tiny',
        name: 'Tiny',
        aliases: [],
        org: ['example-lab'],
        date: { status: 'reported', value: '2025-03', sources: [{ id: 'doe2025example', locator: 'abstract' }] },
        tier: 'C',
        facets: { class: { primary: 'generalist-policy', also: [] } },
        summary: 'A tiny policy.',
        links: {},
        lastVerified: '2026-11-28',
      })
    })
    expect(errors(r)).toEqual([])
  })
  it('ties wamPattern to the wam class', () => {
    const wamFact = { status: 'reported', value: [{ pattern: 'joint-generation' }], sources: [{ id: 'doe2025example', locator: '§3' }] }
    expect(hasError(run((f) => { model(f).facets.wamPattern = wamFact }), /only for models whose class includes wam/)).toBe(true)
    expect(hasError(run((f) => { model(f).facets.class = { primary: 'wam', also: [] } }), /needs facets.wamPattern/)).toBe(true)
  })
  it('rejects `also` repeating the primary', () => {
    expect(hasError(run((f) => { model(f).facets.class = { primary: 'vla', also: ['vla'] } }), /repeats the primary/)).toBe(true)
  })
})

describe('lineages', () => {
  it('requires spines to be chronological and to reference real ids', () => {
    const r = run((f) => {
      const old = structuredClone(model(f))
      old.id = 'example-old'
      old.name = 'Example Old'
      old.aliases = []
      old.date.value = '2024-01-01'
      f.models.push(old)
      f.lineages.push({ id: 'example-family', name: 'Example', label: 'Example family', orgs: ['example-lab'], spine: ['example-vla', 'example-old'] })
    })
    expect(hasError(r, /not chronological/)).toBe(true)
    const r2 = run((f) => {
      f.lineages.push({ id: 'example-family', name: 'Example', label: 'Example family', orgs: [], spine: ['ghost'] })
    })
    expect(hasError(r2, /unknown models or methods id "ghost"/)).toBe(true)
  })
})

describe('precisionOf', () => {
  it.each([
    ['3B', 0.5e9],
    ['3.3B', 0.05e9],
    ['~300M', 50e6],
    ['1,024', 0.5],
    [undefined, 0],
  ])('%s → %d', (s, v) => {
    expect(precisionOf(s)).toBeCloseTo(v)
  })
})

describe('links.video', () => {
  it('accepts canonical YouTube watch URLs and rejects non-YouTube or malformed URLs', () => {
    const ok = run((f) => {
      model(f).links.video = {
        url: 'https://www.youtube.com/watch?v=CnnkU-9MWT4',
        title: 'Example Talk',
        channel: 'Example Channel',
        kind: 'talk',
      }
    })
    expect(ok.issues.filter((i) => i.level === 'error')).toEqual([])

    const bad = run((f) => {
      model(f).links.video = {
        url: 'https://vimeo.com/123456',
        title: 'Bad Host',
        channel: 'Example Channel',
        kind: 'talk',
      }
    })
    expect(hasError(bad, /canonical YouTube watch URL/)).toBe(true)
  })
})
