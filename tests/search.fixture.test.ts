import { describe, expect, it } from 'vitest'
import { answerQuery } from '@/lib/search/intents'
import { realEngine } from './search.helpers'

const cases = [
  ['pi zero', 'model:pi0'], ['π0', 'model:pi0'], ['pi0', 'model:pi0'],
  ['pi 0.5', 'model:pi05'], ['pi zero point five', 'model:pi05'], ['pi0 fast', 'model:pi0-fast'],
  ['groot', 'lineage:gr00t-family'], ['gr00t n1', 'model:gr00t-n1'], ['open vla', 'model:openvla'],
  ['rt2', 'model:rt-2'], ['flow', 'concept:flow-matching'], ['FAST', 'method:fast'],
  ['libero', 'benchmark:libero'], ['droid', 'dataset:droid'], ['physical intelligence', 'org:physical-intelligence'],
  ['octo', 'model:octo'], ['dreamzero', 'model:dreamzero'], ['dream zero', 'model:dreamzero'],
  ['rt-2 x', 'model:rt-2-x'], ['action chunking', 'concept:action-chunking'], ['flow matching', 'concept:flow-matching'],
  ['openvla', 'model:openvla'], ['rt-1', 'model:rt-1'], ['pi05', 'model:pi05'],
  ['nvidia', 'org:nvidia'], ['bridge data', 'dataset:bridge-v2'], ['calvin', 'benchmark:calvin'],
] as const

describe('search ranking fixture', () => {
  it.each(cases)('%s ranks %s first', async (query, key) => {
    const engine = await realEngine()
    expect(engine.search(query, { limit: 1 })[0]?.doc.key).toBe(key)
  })
  it('answers a fact query', async () => {
    const answer = answerQuery('params π0.5', await realEngine())
    expect(answer?.kind).toBe('fact')
    if (answer?.kind === 'fact') expect(answer.model.id).toBe('pi05')
  })
  it('answers a comparison query', async () => {
    const answer = answerQuery('π0 vs gr00t n1', await realEngine())
    expect(answer?.kind).toBe('compare')
    if (answer?.kind === 'compare') expect([answer.a.id, answer.b.id]).toContain('gr00t-n1')
  })
  it('answers a method query', async () => {
    const answer = answerQuery('who uses FAST', await realEngine())
    expect(answer?.kind).toBe('list')
  })
})
