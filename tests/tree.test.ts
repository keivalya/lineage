import { describe, expect, it } from 'vitest'
import { deriveModel } from '@/lib/derive'
import { loadRawCatalog } from '@/lib/load'
import { validateCatalog } from '@/lib/validate'
import { buildTreeGraph } from '@/lib/tree/graph'
import { computeDegrees, placeLabels, projectNodes } from '@/lib/tree/labels'

const { catalog } = validateCatalog(await loadRawCatalog(), { today: '2026-11-28' })
const models = catalog.models.map((model) => deriveModel(model, catalog))
const graph = buildTreeGraph(models, catalog.sources, catalog.foundations)

describe('lineage tree', () => {
  it('includes every researched robot model and first-class foundations with unique ids', () => {
    expect(graph.nodes.filter((node) => node.kind !== 'foundation').map((node) => node.id).sort()).toEqual(
      models.map((model) => model.id).sort(),
    )
    expect(graph.nodes.filter((node) => node.kind === 'foundation').length).toBeGreaterThanOrEqual(25)
    expect(new Set(graph.nodes.map((node) => node.id)).size).toBe(graph.nodes.length)
  })

  it('links only present nodes, deduplicates edges, and carries a primary source for every relation', () => {
    const ids = new Set(graph.nodes.map((node) => node.id))
    const seen = new Set<string>()
    for (const edge of graph.edges) {
      expect(ids.has(edge.from)).toBe(true)
      expect(ids.has(edge.to)).toBe(true)
      expect(edge.source).toMatch(/^https:\/\//)
      const k = `${edge.from}|${edge.to}|${edge.relation}`
      expect(seen.has(k)).toBe(false)
      seen.add(k)
    }
  })

  it('preserves first-class foundation ancestry, 3D organic tree geometry, and cross-lineage correlations', () => {
    expect(graph.nodes.length).toBeGreaterThanOrEqual(95)
    expect(graph.trunk.length).toBeGreaterThanOrEqual(10)
    expect(graph.rings.map((r) => r.year)).toEqual([2022, 2023, 2024, 2025, 2026])
    expect(graph.nodes.some((node) => node.id === 'gemma-2b' && node.name === 'Gemma 2B')).toBe(true)
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'gemma-2b', to: 'paligemma-3b', relation: 'component' }))
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'pi0', to: 'pi05', relation: 'successor' }))
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'paligemma-3b', to: 'pi05', relation: 'backbone' }))
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'gemma-3-4b', to: 'pi07', relation: 'backbone' }))
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'cosmos-predict2-5-2b', to: 'gr00t-2', relation: 'backbone' }))
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: 'diffusion-policy', to: 'rdt-1b', relation: 'inspired-by' }))
  })

  it('places visible labels without bounding-box overlap across camera angles', () => {
    const degrees = computeDegrees(graph)
    const cameras = [
      { yaw: -0.4, pitch: 0.45, zoom: 0.92 },
      { yaw: 0.8, pitch: 0.2, zoom: 1.0 },
      { yaw: 2.1, pitch: -0.3, zoom: 1.2 },
    ]
    for (const cam of cameras) {
      const projected = projectNodes(graph.nodes, cam.yaw, cam.pitch, cam.zoom)
      const placed = placeLabels(graph.nodes, projected, {
        selected: null,
        connected: new Set(),
        degree: degrees,
      })
      const visible = [...placed.values()].filter((l) => l.visible)
      expect(visible.length).toBeGreaterThan(15)
      for (let i = 0; i < visible.length; i++) {
        const a = visible[i]!.box
        for (let j = i + 1; j < visible.length; j++) {
          const b = visible[j]!.box
          const overlaps = a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]
          expect(overlaps).toBe(false)
        }
      }
    }
  })

  it('always displays the selected node label and completes projection plus placement within frame budget', () => {
    const degrees = computeDegrees(graph)
    const projected = projectNodes(graph.nodes, -0.4, 0.45, 0.92)
    const placed = placeLabels(graph.nodes, projected, {
      selected: 'pi05',
      connected: new Set(['pi0', 'paligemma-3b', 'pi-star-06']),
      degree: degrees,
    })
    expect(placed.get('pi05')?.visible).toBe(true)

    const t0 = performance.now()
    for (let i = 0; i < 60; i++) {
      const p = projectNodes(graph.nodes, -0.4 + i * 0.1, 0.45, 0.92)
      placeLabels(graph.nodes, p, { selected: null, connected: new Set(), degree: degrees })
    }
    const avgMs = (performance.now() - t0) / 60
    expect(avgMs).toBeLessThan(2)
  })

  it('surfaces verified YouTube video metadata on model and foundation tree nodes', () => {
    const withVideo = graph.nodes.filter((n) => n.video !== undefined)
    expect(withVideo.length).toBeGreaterThanOrEqual(150)
    const modelVideos = withVideo.filter((n) => n.kind !== 'foundation')
    const foundationVideos = withVideo.filter((n) => n.kind === 'foundation')
    expect(modelVideos.length).toBeGreaterThanOrEqual(90)
    expect(foundationVideos.length).toBeGreaterThanOrEqual(60)
    for (const node of withVideo) {
      expect(node.video!.url).toMatch(/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(?:&t=\d+s?)?$/)
      expect(node.video!.title.length).toBeGreaterThan(0)
      expect(node.video!.channel.length).toBeGreaterThan(0)
    }
  })
})
