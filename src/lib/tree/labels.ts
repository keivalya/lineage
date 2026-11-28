import type { TreeGraph, TreeNode } from './graph'

export interface ProjectedPoint {
  x: number
  y: number
  depth: number
  scale: number
}

export interface LabelPlacement {
  nodeId: string
  visible: boolean
  dx: number
  dy: number
  anchor: 'start' | 'end' | 'middle'
  box: [number, number, number, number]
}

export interface LabelOptions {
  selected: string | null
  connected: ReadonlySet<string>
  degree: ReadonlyMap<string, number>
  showAllFoundations?: boolean
  searchActive?: boolean
  viewportWidth?: number
  viewportHeight?: number
  charWidth?: number
  labelHeight?: number
  padding?: number
}

/** Project 3D tree coordinates into the 1000x630 SVG stage. */
export function projectNodes(
  nodes: readonly TreeNode[],
  yaw: number,
  pitch: number,
  zoom: number,
): Map<string, ProjectedPoint> {
  const cosY = Math.cos(yaw)
  const sinY = Math.sin(yaw)
  const cosP = Math.cos(pitch)
  const sinP = Math.sin(pitch)
  const map = new Map<string, ProjectedPoint>()
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!
    const rx = node.x * cosY - node.z * sinY
    const rz = node.x * sinY + node.z * cosY
    const ry = node.y * cosP - rz * sinP
    const depth = node.y * sinP + rz * cosP
    const perspective = 9 / (9 + depth)
    map.set(node.id, {
      x: 500 + rx * 92 * zoom * perspective,
      y: 320 - ry * 82 * zoom * perspective,
      depth,
      scale: perspective,
    })
  }
  return map
}

const CANDIDATES: readonly { dx: number; dy: number; anchor: 'start' | 'end' | 'middle' }[] = [
  { dx: 11, dy: 4, anchor: 'start' },
  { dx: -11, dy: 4, anchor: 'end' },
  { dx: 0, dy: -12, anchor: 'middle' },
  { dx: 0, dy: 19, anchor: 'middle' },
]

/**
 * Deterministic, collision-free 2D screen-space label placement for catalog-scale trees.
 * Higher-priority nodes (selected -> connected -> closer robot models -> high-degree hubs)
 * claim non-overlapping label boxes first; remaining labels yield cleanly and appear on hover/select.
 */
export function placeLabels(
  visibleNodes: readonly TreeNode[],
  projected: ReadonlyMap<string, ProjectedPoint>,
  opts: LabelOptions,
): Map<string, LabelPlacement> {
  const W = opts.viewportWidth ?? 1000
  const H = opts.viewportHeight ?? 630
  const charW = opts.charWidth ?? 7.2
  const labelH = opts.labelHeight ?? 15
  const pad = opts.padding ?? 3

  // Priority score: lower number = placed first.
  const priorityOf = (node: TreeNode, depth: number): number => {
    if (node.id === opts.selected) return -10_000
    if (opts.selected && opts.connected.has(node.id)) return -5_000 + depth
    if (opts.searchActive) return -2_000 + depth
    const deg = opts.degree.get(node.id) ?? 0
    if (node.kind === 'foundation') {
      return opts.showAllFoundations ? 500 + depth - deg * 0.4 : 10_000 + depth
    }
    // Closer robot models (smaller depth) and higher-degree lineage hubs place first.
    return depth * 10 - deg * 3
  }

  const ranked = visibleNodes
    .map((node) => {
      const pt = projected.get(node.id)!
      return { node, pt, priority: priorityOf(node, pt.depth) }
    })
    .sort((a, b) => a.priority - b.priority || a.node.id.localeCompare(b.node.id))

  // Flat numeric array of placed boxes [x0, y0, x1, y1, ...] for minimal GC overhead.
  const placed: number[] = []
  const result = new Map<string, LabelPlacement>()

  const boxFor = (
    px: number,
    py: number,
    w: number,
    c: (typeof CANDIDATES)[number],
  ): [number, number, number, number] => {
    const x0 = c.anchor === 'start' ? px + c.dx : c.anchor === 'end' ? px + c.dx - w : px + c.dx - w / 2
    const y0 = py + c.dy - labelH + 3
    return [x0 - pad, y0 - pad, x0 + w + pad, y0 + labelH + pad]
  }

  const collides = (b: [number, number, number, number]): boolean => {
    if (b[0] < 4 || b[2] > W - 4 || b[1] < 10 || b[3] > H - 6) return true
    for (let i = 0; i < placed.length; i += 4) {
      if (b[0] < placed[i + 2]! && b[2] > placed[i]! && b[1] < placed[i + 3]! && b[3] > placed[i + 1]!) {
        return true
      }
    }
    return false
  }

  for (let i = 0; i < ranked.length; i++) {
    const { node, pt } = ranked[i]!
    const forceShow = node.id === opts.selected
    const eligible =
      forceShow ||
      (opts.selected !== null && opts.connected.has(node.id)) ||
      opts.searchActive ||
      node.kind !== 'foundation' ||
      Boolean(opts.showAllFoundations)

    const w = Math.max(30, node.name.length * charW + 6)
    if (!eligible) {
      result.set(node.id, { nodeId: node.id, visible: false, dx: 11, dy: 4, anchor: 'start', box: boxFor(pt.x, pt.y, w, CANDIDATES[0]!) })
      continue
    }

    let chosen: (typeof CANDIDATES)[number] | null = null
    let chosenBox: [number, number, number, number] | null = null
    for (let c = 0; c < CANDIDATES.length; c++) {
      const cand = CANDIDATES[c]!
      const box = boxFor(pt.x, pt.y, w, cand)
      if (!collides(box)) {
        chosen = cand
        chosenBox = box
        break
      }
    }

    if (chosen && chosenBox) {
      placed.push(chosenBox[0], chosenBox[1], chosenBox[2], chosenBox[3])
      result.set(node.id, { nodeId: node.id, visible: true, dx: chosen.dx, dy: chosen.dy, anchor: chosen.anchor, box: chosenBox })
    } else if (forceShow) {
      const cand = CANDIDATES[0]!
      const box = boxFor(pt.x, pt.y, w, cand)
      placed.push(box[0], box[1], box[2], box[3])
      result.set(node.id, { nodeId: node.id, visible: true, dx: cand.dx, dy: cand.dy, anchor: cand.anchor, box })
    } else {
      const cand = CANDIDATES[0]!
      result.set(node.id, { nodeId: node.id, visible: false, dx: cand.dx, dy: cand.dy, anchor: cand.anchor, box: boxFor(pt.x, pt.y, w, cand) })
    }
  }

  return result
}

/** Compute node degrees once per graph for hub-aware label priority. */
export function computeDegrees(graph: TreeGraph): Map<string, number> {
  const deg = new Map<string, number>()
  for (const edge of graph.edges) {
    deg.set(edge.from, (deg.get(edge.from) ?? 0) + 1)
    deg.set(edge.to, (deg.get(edge.to) ?? 0) + 1)
  }
  return deg
}
