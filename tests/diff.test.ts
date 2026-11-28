import { describe, expect, it } from 'vitest'
import { canon, compareFact, diff, formatCount } from '@/lib/diff'
import type { Fact, Model } from '@/schema'
import { clone } from './helpers'
import { exampleModel } from './fixtures/example-catalog'

const S = [{ id: 'doe2025example', locator: '§3' }]
const rep = <T>(value: T): Fact<T> => ({ status: 'reported', value, sources: S })
const und = <T>(): Fact<T> => ({ status: 'undisclosed', sources: [] })
const base = () => clone(exampleModel) as unknown as Model
const next = (mutate: (m: Model) => void) => {
  const m = base()
  m.id = 'example-vla-2'
  mutate(m)
  return m
}
const kinds = (d: ReturnType<typeof diff>) => d.summary.map((s) => s.kind)

describe('identity', () => {
  it('is empty for the same model', () => {
    const d = diff(base(), base())
    expect(d.facets).toEqual([])
    expect(d.components.added).toEqual([])
    expect(d.components.removed).toEqual([])
    expect(d.components.changed).toEqual([])
    expect(d.components.same).toHaveLength(4)
    expect(d.edges).toEqual({ added: [], removed: [] })
    expect(d.inference).toEqual([])
    expect(d.stages).toEqual({ added: [], removed: [], changed: [] })
    expect(d.evals).toHaveLength(1)
    expect(d.evals[0]!.delta).toBe(0)
    expect(d.summary.filter((s) => s.kind !== 'eval-delta')).toEqual([])
  })
})

describe('facts', () => {
  it('separates disclosure from change', () => {
    expect(compareFact('x', und(), rep(3))).toEqual({ path: 'x', after: 3, kind: 'disclosed' })
    expect(compareFact('x', rep(3), und())).toEqual({ path: 'x', before: 3, kind: 'withdrawn' })
    expect(compareFact('x', rep(3), rep(4))).toEqual({ path: 'x', before: 3, after: 4, kind: 'changed' })
    expect(compareFact('x', rep(3), rep(3))).toBeNull()
    expect(compareFact('x', und(), und())).toBeNull()
  })
  it('treats not-applicable as a value', () => {
    const na: Fact<number> = { status: 'not-applicable', sources: [] }
    expect(compareFact('x', na, rep(10))).toEqual({ path: 'x', before: 'not-applicable', after: 10, kind: 'changed' })
  })
  it('ignores the order of primitive arrays', () => {
    expect(canon(['b', 'a'])).toBe(canon(['a', 'b']))
    expect(compareFact('x', rep(['a', 'b']), rep(['b', 'a']))).toBeNull()
  })
})

describe('components and edges', () => {
  it('finds added and removed components by id', () => {
    const b = next((m) => {
      m.architecture!.components = m.architecture!.components.filter((c) => c.id !== 'action-expert')
      m.architecture!.components.push({ id: 'action-head', kind: 'action-head', label: 'Regression head', produces: 'flow-matching' })
    })
    const d = diff(base(), b)
    expect(d.components.added.map((c) => c.id)).toEqual(['action-head'])
    expect(d.components.removed.map((c) => c.id)).toEqual(['action-expert'])
    expect(kinds(d)).toEqual(expect.arrayContaining(['component-added', 'component-removed']))
  })
  it('treats a renamed id as remove plus add, never a guess', () => {
    const b = next((m) => { m.architecture!.components[3]!.id = 'action-module' })
    const d = diff(base(), b)
    expect(d.components.added.map((c) => c.id)).toEqual(['action-module'])
    expect(d.components.removed.map((c) => c.id)).toEqual(['action-expert'])
  })
  it('reports resized components with readable numbers', () => {
    const b = next((m) => { m.architecture!.components[3]!.params = rep(8.6e8) })
    const d = diff(base(), b)
    expect(d.components.changed[0]!.id).toBe('action-expert')
    expect(d.summary.find((s) => s.kind === 'component-resized')?.text).toBe('Flow-matching action expert: 300M → 860M params')
  })
  it('keeps disclosure-only param changes out of the resize summary', () => {
    const a = base()
    a.architecture!.components[3]!.params = und()
    const d = diff(a, base())
    expect(d.components.changed[0]!.changes[0]!.kind).toBe('disclosed')
    expect(kinds(d)).not.toContain('component-resized')
  })
  it('notices label and compound-parent changes', () => {
    const b = next((m) => {
      m.architecture!.components[1]!.label = 'Bigger ViT'
      delete m.architecture!.components[1]!.parent
    })
    const paths = diff(base(), b).components.changed[0]!.changes.map((c) => c.path)
    expect(paths).toEqual(['architecture.components.vision-encoder.label', 'architecture.components.vision-encoder.parent'])
  })
  it('diffs edges by from, to and carries', () => {
    const b = next((m) => {
      m.architecture!.edges[4] = { from: 'language-model', to: 'action-expert', carries: 'embedding' }
    })
    const d = diff(base(), b)
    expect(d.edges.added.map((e) => e.carries)).toEqual(['embedding'])
    expect(d.edges.removed.map((e) => e.carries)).toEqual(['kv-cache'])
  })
})

describe('facets and systems', () => {
  it('names an action head change', () => {
    const b = next((m) => {
      m.facets.actionRep = rep({ primary: 'compressed-tokens' as const, also: [] })
    })
    expect(diff(base(), b).summary[0]).toMatchObject({
      kind: 'action-rep-change',
      text: 'Action head: flow matching → compressed tokens',
    })
  })
  it('names a backbone swap and a class change, heaviest first', () => {
    const b = next((m) => {
      m.facets.backbone = rep({ family: 'video-generation' as const, name: 'Some Video Model 14B' })
      m.facets.class = { primary: 'wam', also: [] }
    })
    expect(kinds(diff(base(), b)).slice(0, 2)).toEqual(['class-change', 'backbone-swap'])
  })
  it('labels a move to two systems as dual-system', () => {
    const b = next((m) => {
      m.facets.control = rep('multi-system' as const)
      m.architecture!.systems = [
        { id: 'system-2', label: 'Reasoning', components: ['vlm'], rateHz: rep(10) },
        { id: 'system-1', label: 'Action', components: ['action-expert'], rateHz: rep(120) },
      ]
    })
    const d = diff(base(), b)
    expect(d.systems.added.map((s) => s.id)).toEqual(['system-2', 'system-1'])
    expect(d.summary.find((s) => s.kind === 'control-change')?.text).toBe('Control: single system → dual-system')
  })
  it('reports system rate changes', () => {
    const withSystems = (hz: number) =>
      next((m) => {
        m.facets.control = rep('multi-system' as const)
        m.architecture!.systems = [
          { id: 'system-2', label: 'Reasoning', components: ['vlm'], rateHz: rep(hz) },
          { id: 'system-1', label: 'Action', components: ['action-expert'], rateHz: rep(120) },
        ]
      })
    const d = diff(withSystems(10), withSystems(7))
    expect(d.summary.map((s) => s.text)).toContain('system-2 rate: 10 → 7 Hz')
  })
  it('reports gained memory and reasoning', () => {
    const b = next((m) => {
      m.facets.memory = rep(['video-memory' as const])
      m.facets.reasoning = rep(['subtask-prediction' as const])
    })
    expect(kinds(diff(base(), b))).toEqual(expect.arrayContaining(['memory-added', 'reasoning-added']))
  })
})

describe('inference and io', () => {
  it('reports chunk, rate, denoising and async changes', () => {
    const b = next((m) => {
      m.inference!.chunk = rep(10)
      m.inference!.controlHz = rep(15)
      m.inference!.denoiseSteps = { status: 'not-applicable', sources: [] }
      m.inference!.async = rep(true)
    })
    const texts = diff(base(), b).summary.map((s) => s.text)
    expect(texts).toEqual(
      expect.arrayContaining([
        'Chunk: 50 → 10 actions',
        'Control rate: 50 → 15 Hz',
        'Denoising steps: 10 → none',
        'Inference becomes asynchronous',
      ]),
    )
  })
  it('notices added inputs and changed camera counts', () => {
    const b = next((m) => {
      m.io!.inputs[0]!.count = rep(3)
      m.io!.inputs.push({ modality: 'tactile' })
    })
    const paths = diff(base(), b).io.map((c) => c.path)
    expect(paths).toEqual(['io.inputs.rgb.count', 'io.inputs.tactile'])
  })
})

describe('stages and data', () => {
  it('finds added stages and their data', () => {
    const b = next((m) => {
      m.training!.push({
        ...clone(m.training![0]!),
        id: 'post-train',
        kind: 'post-train',
        mixture: [{ dataset: 'example-new-data', share: rep(1), amount: und() }],
      })
    })
    const d = diff(base(), b, { name: (id) => (id === 'example-new-data' ? 'New data' : id) })
    expect(d.stages.added.map((s) => s.id)).toEqual(['post-train'])
    expect(d.summary.map((s) => s.text)).toEqual(expect.arrayContaining(['Adds a post-training stage', 'Adds data: New data']))
  })
  it('finds mixture and objective changes inside a shared stage', () => {
    const b = next((m) => {
      const s = m.training![0]!
      s.objectiveKinds = ['next-token']
      s.mixture[0]!.share = rep(0.8)
      s.mixture[1]!.share = rep(0.2)
    })
    const d = diff(base(), b)
    const stage = d.stages.changed[0]!
    expect(stage.mixture.changed.map((c) => c.path)).toEqual([
      'training.pretrain.mixture.example-teleop.share',
      'training.pretrain.mixture.example-web.share',
    ])
    expect(d.summary.find((x) => x.kind === 'objective-change')?.text).toBe(
      'pre-training objective: flow-matching, vl-cotraining → next-token',
    )
  })
  it('notices dropped datasets and removed stages', () => {
    const b = next((m) => { m.training = [] })
    const d = diff(base(), b)
    expect(d.stages.removed.map((s) => s.id)).toEqual(['pretrain'])
    expect(kinds(d)).toEqual(expect.arrayContaining(['stage-removed', 'data-removed']))
  })
})

describe('evals', () => {
  it('pairs results only on the same protocol, metric, setting and conditions', () => {
    const b = next((m) => { m.evals![0]!.value = 95 })
    expect(diff(base(), b).evals[0]).toMatchObject({ before: 90, after: 95, delta: 5 })
    const otherRegime = next((m) => { m.evals![0]!.conditions = { training: 'multi-suite' } })
    expect(diff(base(), otherRegime).evals).toEqual([])
    const otherSetting = next((m) => { m.evals![0]!.setting = 'zero-shot' })
    expect(diff(base(), otherSetting).evals).toEqual([])
  })
  it('prefers the default checkpoint over named variants', () => {
    const b = next((m) => {
      m.evals!.unshift({ ...clone(m.evals![0]!), value: 99, variant: 'with extra tricks' })
      m.evals![1]!.value = 92
    })
    expect(diff(base(), b).evals[0]).toMatchObject({ after: 92 })
  })
  it('flags results reported by different parties', () => {
    const b = next((m) => { m.evals![0]!.reportedBy = 'third-party' })
    expect(diff(base(), b).evals[0]!.reportedByDiffers).toBe(true)
  })
})

describe('summary', () => {
  it('is symmetric for added and removed parts', () => {
    const b = next((m) => {
      m.architecture!.components.push({ id: 'memory', kind: 'memory', label: 'Video memory' })
    })
    const ab = diff(base(), b)
    const ba = diff(b, base())
    expect(ab.components.added).toEqual(ba.components.removed)
    expect(ab.components.removed).toEqual(ba.components.added)
  })
  it('orders items by weight and is deterministic', () => {
    const b = next((m) => {
      m.inference!.chunk = rep(10)
      m.facets.actionRep = rep({ primary: 'compressed-tokens' as const, also: [] })
      m.evals![0]!.value = 95
    })
    const k = kinds(diff(base(), b))
    expect(k).toEqual(['action-rep-change', 'chunk-change', 'eval-delta'])
    expect(diff(base(), b)).toEqual(diff(base(), b))
  })
  it('formats counts compactly', () => {
    expect(formatCount(3.3e9)).toBe('3.3B')
    expect(formatCount(300e6)).toBe('300M')
    expect(formatCount(55e9)).toBe('55B')
    expect(formatCount(1024)).toBe('1.02k')
  })
})
