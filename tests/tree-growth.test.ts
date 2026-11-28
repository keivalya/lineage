import { describe, expect, it } from 'vitest'
import { foundationGrowth } from '@/lib/tree/growth'
import { layoutStrands } from '@/lib/tree/strands'
import type { TreeGraph, TreeNode } from '@/lib/tree/graph'

const node = (id: string, date?: string): TreeNode => ({ id, name: id, date, kind: 'foundation', weight: 1, x: 0, y: 0, z: 0 })

describe('foundation timeline continuity', () => {
  it('builds braid density gradually even when many releases coincide', () => {
    const dates = [-5, 0, ...Array(80).fill(2)]
    const profile = Array.from({ length: 1201 }, (_, i) => foundationGrowth(-6 + i * 0.01, dates))
    expect(profile[0]).toBeGreaterThanOrEqual(0)
    expect(profile.at(-1)).toBe(1)
    for (let i = 1; i < profile.length; i++) {
      expect(profile[i]! - profile[i - 1]!).toBeGreaterThanOrEqual(0)
      expect(profile[i]! - profile[i - 1]!).toBeLessThan(0.005)
    }
  })
  it('places undated foundations near first use without giving them a false release date', () => {
    const unknown = node('unknown')
    const graph: TreeGraph = { nodes: [node('early', '2012-12'), unknown, node('first-use', '2025-01'), node('later-use', '2026-01')], edges: ['first-use', 'later-use'].map(to => ({ from: 'unknown', to, relation: 'built-on', source: 'https://example.org/paper', cp1: {x:0,y:0,z:0}, cp2: {x:0,y:0,z:0} })), trunk: [], rings: [] }
    const layout = layoutStrands(graph)
    expect(layout.nodes.get('unknown')!.x).toBeGreaterThan(layout.nodes.get('early')!.x + 500)
    expect(layout.nodes.get('unknown')!.x).toBeLessThan(layout.nodes.get('first-use')!.x)
    expect(unknown.date).toBeUndefined()
  })
})

it('keeps the modern landing range fixed when earlier history is added', () => {
  const recent: TreeGraph = { nodes: [node('t5', '2019-10-23'), node('modern', '2025-01-01'), node('latest', '2026-11-01')], edges: [], trunk: [], rings: [] }
  const extended: TreeGraph = { ...recent, nodes: [node('old', '1986-10-09'), node('older-context', '1997-11-15'), ...recent.nodes] }
  const before = layoutStrands(recent), after = layoutStrands(extended)
  expect(after.minYear).toBe(1986)
  expect(after.focusStartX).toBe(before.focusStartX)
  for (const model of recent.nodes) expect(after.nodes.get(model.id)!.x).toBe(before.nodes.get(model.id)!.x)
  expect(after.nodes.get('old')!.x).toBeLessThan(0)
})
