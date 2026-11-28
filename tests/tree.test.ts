import { describe, expect, it } from 'vitest'
import { deriveModel } from '@/lib/derive'
import { loadRawCatalog } from '@/lib/load'
import { validateCatalog } from '@/lib/validate'
import { buildTreeGraph } from '@/lib/tree/graph'

const { catalog } = validateCatalog(await loadRawCatalog(), { today: '2026-11-28' })
const models = catalog.models.map((model) => deriveModel(model, catalog))
const graph = buildTreeGraph(models, catalog.sources)

describe('lineage tree', () => {
  it('includes every researched robot model with a unique id', () => {
    expect(graph.nodes.filter((node) => node.kind !== 'foundation').map((node) => node.id).sort()).toEqual(models.map((model) => model.id).sort())
    expect(new Set(graph.nodes.map((node) => node.id)).size).toBe(graph.nodes.length)
  })
  it('links only present nodes and carries a primary source for every relation', () => {
    const ids = new Set(graph.nodes.map((node) => node.id))
    for (const edge of graph.edges) {
      expect(ids.has(edge.from)).toBe(true)
      expect(ids.has(edge.to)).toBe(true)
      expect(edge.source).toMatch(/^https:\/\//)
    }
  })
  it('keeps a language foundation and model succession distinct', () => {
    expect(graph.nodes.some((node) => node.name === 'Gemma 2B')).toBe(true)
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'pi0', to: 'pi05', relation: 'successor' }))
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'foundation-paligemma-3b', to: 'pi05', relation: 'backbone' }))
  })
})
