import { describe, expect, it } from 'vitest'
import { deriveModel } from '@/lib/derive'
import { loadRawCatalog } from '@/lib/load'
import { buildTreeGraph } from '@/lib/tree/graph'
import { LAYOUT_H, LAYOUT_W, layoutStrands, trunkY, yearFraction } from '@/lib/tree/strands'
import { validateCatalog } from '@/lib/validate'

const { catalog } = validateCatalog(await loadRawCatalog(), { today: '2026-11-28' })
const models = catalog.models.map((model) => deriveModel(model, catalog))
const graph = buildTreeGraph(models, catalog.sources, catalog.foundations)
const layout = layoutStrands(graph)

describe('luminous timeline layout', () => {
  it('frames modern nodes and places earlier history to the left, deterministically', () => {
    expect(layout.nodes.size).toBe(graph.nodes.length)
    for (const n of layout.nodes.values()) {
      if ((yearFraction(graph.nodes.find(node => node.id === n.id)?.date) ?? 2019) >= 2019) expect(n.x).toBeGreaterThanOrEqual(0)
      else expect(n.x).toBeLessThan(layout.focusStartX)
      expect(n.x).toBeLessThanOrEqual(LAYOUT_W)
      expect(n.y).toBeGreaterThanOrEqual(0)
      expect(n.y).toBeLessThanOrEqual(LAYOUT_H)
    }
    const again = layoutStrands(graph)
    expect([...again.nodes.values()]).toEqual([...layout.nodes.values()])
  })

  it('keeps time running left to right', () => {
    const dated = graph.nodes
      .map((n) => ({ yf: yearFraction(n.date), x: layout.nodes.get(n.id)!.x }))
      .filter((d): d is { yf: number; x: number } => d.yf !== null)
      .sort((a, b) => a.yf - b.yf)
    for (let i = 1; i < dated.length; i++) expect(dated[i]!.x).toBeGreaterThanOrEqual(dated[i - 1]!.x - 1e-9)
    const years = layout.years.map((y) => y.x)
    expect(years).toEqual([...years].sort((a, b) => a - b))
  })

  it('braids foundations into the trunk and branches robot models off it', () => {
    for (const n of layout.nodes.values()) {
      const offset = n.y - trunkY(n.x)
      if (n.kind === 'foundation') {
        expect(n.side).toBe(0)
        expect(Math.abs(offset)).toBeLessThan(graph.nodes.find(node => node.id === n.id)?.historical ? 85 : 30)
      } else {
        expect(Math.abs(n.side)).toBe(1)
        expect(Math.sign(offset)).toBe(n.side)
      }
    }
  })

  it('draws at most one bright parent link per model and keeps every relation', () => {
    expect(layout.edges.length).toBe(graph.edges.length)
    const primaries = new Map<string, number>()
    for (const e of layout.edges) if (e.primary) primaries.set(e.edge.to, (primaries.get(e.edge.to) ?? 0) + 1)
    for (const n of graph.nodes.filter((x) => x.kind !== 'foundation')) expect(primaries.get(n.id) ?? 0).toBeLessThanOrEqual(1)
    expect(layout.edges.filter((e) => e.cross).every((e) => !e.primary)).toBe(true)
  })
})
