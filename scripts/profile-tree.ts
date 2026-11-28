/**
 * Profiles LineageTree graph construction, 3D projection, and screen-space label placement
 * at current catalog scale and 2x synthetic scale.
 */
import { performance } from 'node:perf_hooks'
import { deriveModel } from '@/lib/derive'
import { loadRawCatalog } from '@/lib/load'
import { validateCatalog } from '@/lib/validate'
import { buildTreeGraph, type TreeGraph, type TreeNode } from '@/lib/tree/graph'
import { computeDegrees, placeLabels, projectNodes } from '@/lib/tree/labels'

function countNaiveOverlaps(nodes: readonly TreeNode[], yaw: number, pitch: number, zoom: number): number {
  const projected = projectNodes(nodes, yaw, pitch, zoom)
  const boxes = nodes
    .filter((n) => n.kind !== 'foundation')
    .map((n) => {
      const pt = projected.get(n.id)!
      const w = Math.max(30, n.name.length * 7.2 + 6)
      return [pt.x + 11 - 3, pt.y - 12 - 3, pt.x + 11 + w + 3, pt.y + 4 + 3] as const
    })
  let overlaps = 0
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i]!
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j]!
      if (a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) overlaps++
    }
  }
  return overlaps
}

function profileGraph(label: string, graph: TreeGraph) {
  const degrees = computeDegrees(graph)
  const yaws = Array.from({ length: 12 }, (_, i) => -Math.PI + (i * Math.PI) / 6)
  const pitches = [-0.35, 0.15, 0.45]
  const zooms = [0.92, 1.35]

  const frameTimes: number[] = []
  let totalVisible = 0
  let totalModels = 0
  let totalNaiveOverlaps = 0
  let totalPlacedOverlaps = 0
  let frames = 0

  for (const yaw of yaws) {
    for (const pitch of pitches) {
      for (const zoom of zooms) {
        totalNaiveOverlaps += countNaiveOverlaps(graph.nodes, yaw, pitch, zoom)
        const t0 = performance.now()
        const projected = projectNodes(graph.nodes, yaw, pitch, zoom)
        const placed = placeLabels(graph.nodes, projected, {
          selected: null,
          connected: new Set(),
          degree: degrees,
        })
        frameTimes.push(performance.now() - t0)

        const vis = [...placed.values()].filter((p) => p.visible)
        totalVisible += vis.length
        totalModels += graph.nodes.filter((n) => n.kind !== 'foundation').length
        for (let i = 0; i < vis.length; i++) {
          const a = vis[i]!.box
          for (let j = i + 1; j < vis.length; j++) {
            const b = vis[j]!.box
            if (a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1]) totalPlacedOverlaps++
          }
        }
        frames++
      }
    }
  }

  frameTimes.sort((a, b) => a - b)
  const meanMs = frameTimes.reduce((s, v) => s + v, 0) / frameTimes.length
  const p95Ms = frameTimes[Math.floor(frameTimes.length * 0.95)]!
  const modelCount = graph.nodes.filter((n) => n.kind !== 'foundation').length
  const fndCount = graph.nodes.filter((n) => n.kind === 'foundation').length

  console.log(`\n=== ${label} ===`)
  console.log(`Nodes: ${graph.nodes.length} (${modelCount} robot models, ${fndCount} foundations) | Edges: ${graph.edges.length}`)
  console.log(`Frames profiled: ${frames} (12 yaws x 3 pitches x 2 zooms)`)
  console.log(`Naive static-offset overlaps/frame: ${(totalNaiveOverlaps / frames).toFixed(1)}`)
  console.log(`Collision-aware overlaps/frame:     ${(totalPlacedOverlaps / frames).toFixed(1)}`)
  console.log(`Avg visible labels/frame:           ${(totalVisible / frames).toFixed(1)} / ${modelCount} robot models (${((totalVisible / totalModels) * 100).toFixed(1)}%)`)
  console.log(`Projection + label placement time:  mean ${meanMs.toFixed(3)} ms | p95 ${p95Ms.toFixed(3)} ms`)
}

const raw = await loadRawCatalog()
const { catalog } = validateCatalog(raw, { today: '2026-11-28' })
const models = catalog.models.map((m) => deriveModel(m, catalog))

const tBuild0 = performance.now()
const graph = buildTreeGraph(models, catalog.sources, catalog.foundations)
const buildMs = performance.now() - tBuild0
console.log(`buildTreeGraph time: ${buildMs.toFixed(2)} ms`)

profileGraph('Current Expanded Catalog', graph)

// 2x stress test (synthetic expansion to ~150+ nodes)
const doubledNodes: TreeNode[] = [
  ...graph.nodes,
  ...graph.nodes.map((n, i) => ({
    ...n,
    id: `${n.id}-v2`,
    name: `${n.name} v2`,
    x: n.x + Math.cos(i) * 0.75,
    z: n.z + Math.sin(i) * 0.75,
    y: n.y + 0.18,
  })),
]
const doubledEdges = [
  ...graph.edges,
  ...graph.edges.map((e) => ({ ...e, from: `${e.from}-v2`, to: `${e.to}-v2` })),
]
profileGraph('2x Catalog Stress Scale', { nodes: doubledNodes, edges: doubledEdges, trunk: graph.trunk, rings: graph.rings })
