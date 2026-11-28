/**
 * 2D "timeline of light" layout for the lineage tree. Pure and deterministic.
 * x is time. Foundation models braid into a horizontal trunk; each robot-model lineage
 * peels off the trunk as a branch, above or below, at a level chosen so branches that
 * overlap in time never share a level.
 */
import type { TreeEdge, TreeGraph, TreeKind, TreeNode } from './graph'

export interface Pt {
  x: number
  y: number
}

export interface StrandNode {
  id: string
  x: number
  y: number
  kind: TreeKind
  /** -1 above the trunk, 1 below, 0 on it */
  side: -1 | 0 | 1
  family: string
  weight: number
}

export interface StrandEdge {
  edge: TreeEdge
  from: Pt
  to: Pt
  c1: Pt
  c2: Pt
  /** visual thickness in layout units */
  thickness: number
  kind: TreeKind
  cross: boolean
  /** the one link that carries a node's branch; everything else is drawn faint until traced */
  primary: boolean
  /** both ends ride the trunk */
  onTrunk: boolean
}

export interface StrandLayout {
  width: number
  height: number
  minYear: number
  focusStartX: number
  maxYear: number
  years: { year: number; x: number }[]
  nodes: Map<string, StrandNode>
  edges: StrandEdge[]
  trunk: Pt[]
  trunkX: [number, number]
  /** branch tips: where fibres fray */
  tips: { id: string; at: Pt; dir: Pt; kind: TreeKind }[]
}

export const LAYOUT_W = 1600
export const LAYOUT_H = 900
const PAD_X = 70
const LEVEL0 = 92
const LEVEL_STEP = 56

export function yearFraction(date?: string): number | null {
  if (!date) return null
  const year = Number(date.slice(0, 4))
  if (!Number.isFinite(year)) return null
  const month = Number(date.slice(5, 7))
  return Number.isFinite(month) && month >= 1 && month <= 12 ? year + (month - 0.5) / 12 : year + 0.5
}

/** The trunk's centreline: a slow, braided wave across the whole timeline. */
export function trunkY(x: number, H = LAYOUT_H): number {
  return H * 0.53 + 16 * Math.sin(x / 270 + 0.6) + 7 * Math.sin(x / 93 + 2.1)
}

const FAMILY_OFFSET: Record<string, number> = { llm: -15, vlm: -5, 'vision-encoder': 7, video: 16 }

const MODEL_RELATIONS = new Set<TreeEdge['relation']>(['successor', 'variant', 'built-on', 'other'])

export function layoutStrands(graph: TreeGraph, W = LAYOUT_W, H = LAYOUT_H): StrandLayout {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]))
  const dated = graph.nodes.map((n) => yearFraction(n.date)).filter((v): v is number => v !== null).sort((a, b) => a - b)
  const minYear = Math.floor(dated[0]!)
  const maxYear = dated[dated.length - 1]! + 0.25
  // Time axis: a blend of linear time and the smoothed density of releases, so crowded years get room.
  const focusYear = 2019
  const recent = dated.filter(date => date >= focusYear)
  const densityDates = recent.length ? recent : dated
  const phi = (z: number) => 0.5 * (1 + Math.tanh(0.7978845608 * (z + 0.044715 * z * z * z)))
  const sigma = 0.45
  const cdf = (yf: number) => densityDates.reduce((acc, d) => acc + phi((yf - d) / sigma), 0) / densityDates.length
  const c0 = cdf(focusYear)
  const c1 = cdf(maxYear)
  const unit = (yf: number) => 0.42 * ((yf - focusYear) / (maxYear - focusYear)) + 0.58 * ((cdf(yf) - c0) / (c1 - c0))
  const xAt = (yf: number) => yf < focusYear ? PAD_X + (yf - focusYear) * W * 0.045 : PAD_X + unit(yf) * (W - 2 * PAD_X)
  // Unknown release dates are placed just before their earliest dated use, never
  // assigned a fabricated date or piled into the oldest year on the timeline.
  const outgoing = new Map<string, string[]>()
  for (const edge of graph.edges) outgoing.set(edge.from, [...(outgoing.get(edge.from) ?? []), edge.to])
  const firstUse = (id: string): number => {
    const queue = [...(outgoing.get(id) ?? [])], seen = new Set([id])
    let earliest = Infinity
    while (queue.length) {
      const next = queue.shift()!
      if (seen.has(next)) continue
      seen.add(next)
      const date = yearFraction(byId.get(next)?.date)
      if (date !== null) earliest = Math.min(earliest, date)
      else queue.push(...(outgoing.get(next) ?? []))
    }
    return Number.isFinite(earliest) ? Math.max(minYear, earliest - 0.15) : maxYear - 0.25
  }
  const xOf = (n: TreeNode) => xAt(yearFraction(n.date) ?? firstUse(n.id))

  const nodes = new Map<string, StrandNode>()

  // Foundations ride the trunk, nudged by family so the braid has visible strands.
  graph.nodes
    .filter((n) => n.kind === 'foundation')
    .forEach((n, i) => {
      const x = xOf(n)
      const jitter = ((i * 37) % 11) - 5
      const offset = n.historical ? (i % 2 ? 1 : -1) * (42 + (i % 3) * 18) : (FAMILY_OFFSET[n.family ?? ''] ?? 0) + jitter
      nodes.set(n.id, { id: n.id, x, y: trunkY(x, H) + offset, kind: n.kind, side: 0, family: 'trunk', weight: n.weight })
    })

  // Robot-model families: connected by successor, variant, built-on relations.
  const models = graph.nodes.filter((n) => n.kind !== 'foundation').sort((a, b) => xOf(a) - xOf(b) || a.id.localeCompare(b.id))
  const modelIds = new Set(models.map((m) => m.id))
  const parents = new Map<string, string[]>()
  for (const e of graph.edges) {
    if (MODEL_RELATIONS.has(e.relation) && modelIds.has(e.from) && modelIds.has(e.to)) {
      parents.set(e.to, [...(parents.get(e.to) ?? []), e.from])
    }
  }
  const familyOf = new Map<string, string>()
  for (const m of models) {
    const p = (parents.get(m.id) ?? []).find((pid) => familyOf.has(pid))
    familyOf.set(m.id, p ? familyOf.get(p)! : m.id)
  }
  const families = new Map<string, TreeNode[]>()
  for (const m of models) families.set(familyOf.get(m.id)!, [...(families.get(familyOf.get(m.id)!) ?? []), m])

  // Where each family leaves the trunk: its root's foundation backbone, else just before the root.
  const backboneOf = (id: string) => graph.edges.find((e) => e.to === id && (e.relation === 'backbone' || e.relation === 'component') && byId.get(e.from)?.kind === 'foundation')?.from

  // Greedy interval levels per side.
  const occupied: Record<'-1' | '1', { level: number; x0: number; x1: number }[]> = { '-1': [], '1': [] }
  const familyList = [...families.entries()].sort((a, b) => xOf(a[1][0]!) - xOf(b[1][0]!))
  familyList.forEach(([fid, members], idx) => {
    const root = members[0]!
    const bb = backboneOf(root.id)
    const attachX = bb && nodes.has(bb) ? Math.min(nodes.get(bb)!.x, xOf(root) - 30) : xOf(root) - 60
    const x0 = attachX
    const x1 = xOf(members[members.length - 1]!) + 70
    // Alternate sides; prefer the side with the lower free level.
    const free = (side: '-1' | '1') => {
      let level = 0
      while (occupied[side].some((o) => o.level === level && !(x1 < o.x0 || x0 > o.x1))) level++
      return level
    }
    const preferred: '-1' | '1' = idx % 2 === 0 ? '-1' : '1'
    const other: '-1' | '1' = preferred === '-1' ? '1' : '-1'
    const side = free(other) < free(preferred) ? other : preferred
    const level = Math.min(free(side), Math.floor((H * 0.47 - LEVEL0) / LEVEL_STEP))
    occupied[side].push({ level, x0, x1 })
    const amp = LEVEL0 + level * LEVEL_STEP
    const s = Number(side) as -1 | 1
    const span = Math.max(80, x1 - x0)
    members.forEach((m, j) => {
      const x = xOf(m)
      const t = Math.min(1, Math.max(0, (x - x0) / span))
      const rise = 0.55 + 0.45 * Math.sin((t * Math.PI) / 2)
      const isVariant = graph.edges.some((e) => e.to === m.id && e.relation === 'variant')
      const reach = Math.min(amp * rise + (isVariant ? 20 : 0) + (j % 2) * 6, 26 + 0.8 * Math.max(0, x - x0))
      const y = trunkY(x, H) + s * reach
      nodes.set(m.id, { id: m.id, x, y, kind: m.kind, side: s, family: fid, weight: m.weight })
    })
  })

  // Relax vertical collisions between nearby nodes (keep each on its side of the trunk).
  const all = [...nodes.values()].filter((n) => n.side !== 0)
  for (let pass = 0; pass < 24; pass++) {
    let moved = false
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i]!
        const b = all[j]!
        if (Math.abs(a.x - b.x) > 26 || Math.abs(a.y - b.y) > 22) continue
        const push = (22 - Math.abs(a.y - b.y)) / 2 + 0.5
        const dir = a.y <= b.y ? -1 : 1
        a.y += dir * push
        b.y -= dir * push
        moved = true
      }
    }
    for (const n of all) {
      const ty = trunkY(n.x, H)
      if (n.side === -1) n.y = Math.min(n.y, ty - 46)
      if (n.side === 1) n.y = Math.max(n.y, ty + 46)
      n.y = Math.max(28, Math.min(H - 40, n.y))
    }
    if (!moved) break
  }

  // Each node's primary parent: its family parent if it has one, else its foundation backbone.
  const primaryOf = new Map<string, string>()
  for (const m of models) {
    const fam = (parents.get(m.id) ?? []).filter((p) => familyOf.get(p) === familyOf.get(m.id))
    const pid = fam[0] ?? backboneOf(m.id)
    if (pid) primaryOf.set(m.id, pid)
  }

  // Edges: every relation flows left to right with horizontal tangents, like light along a fibre.
  const edges: StrandEdge[] = []
  for (const e of graph.edges) {
    const a = nodes.get(e.from)
    const b = nodes.get(e.to)
    if (!a || !b) continue
    const cross = e.relation === 'inspired-by' || (e.relation === 'other' && familyOf.get(e.from) !== familyOf.get(e.to))
    const dx = Math.max(40, Math.abs(b.x - a.x))
    const bow = cross ? (b.side || a.side || 1) * Math.min(120, dx * 0.25) : 0
    const target = byId.get(e.to)
    // Leaving the trunk, a branch runs along it first and then rises, like a fibre peeling off a braid.
    const peel = a.side === 0 && b.side !== 0
    edges.push({
      edge: e,
      from: { x: a.x, y: a.y },
      to: { x: b.x, y: b.y },
      c1: { x: a.x + dx * (peel ? 0.68 : 0.5), y: a.y + bow },
      c2: { x: b.x - dx * (peel ? 0.22 : 0.5), y: b.y + bow },
      thickness: cross ? 0.6 : Math.min(5, 1.1 + Math.max(a.weight, b.weight) * 0.75) * (a.side === 0 && b.side === 0 ? 1.25 : 1),
      kind: target?.kind ?? 'vla',
      cross,
      primary: !cross && (byId.get(e.to)?.kind === 'foundation' ? true : primaryOf.get(e.to) === e.from),
      onTrunk: a.side === 0 && b.side === 0,
    })
  }

  const trunk: Pt[] = []
  // The trunk has no start or end: it runs far past the catalogue in both directions and fades into fog.
  for (let x = -3 * W; x <= 4 * W; x += 12) trunk.push({ x, y: trunkY(x, H) })

  // Tips: nodes with no outgoing non-cross relation fray outward.
  const hasOut = new Set(edges.filter((e) => !e.cross).map((e) => e.edge.from))
  const tips = [...nodes.values()]
    .filter((n) => n.side !== 0 && !hasOut.has(n.id))
    .map((n) => ({ id: n.id, at: { x: n.x, y: n.y }, dir: { x: 1, y: n.side * 0.35 }, kind: n.kind }))

  const years: { year: number; x: number }[] = []
  for (let y = Math.ceil(minYear); y <= maxYear; y++) years.push({ year: y, x: xAt(y) })

  return { width: W, height: H, minYear, focusStartX: xAt(focusYear), maxYear: Math.floor(dated[dated.length - 1]!), years, nodes, edges, trunk, trunkX: [trunk[0]!.x, trunk[trunk.length - 1]!.x], tips }
}

export function bezierAt(e: { from: Pt; c1: Pt; c2: Pt; to: Pt }, t: number): Pt {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return { x: a * e.from.x + b * e.c1.x + c * e.c2.x + d * e.to.x, y: a * e.from.y + b * e.c1.y + c * e.c2.y + d * e.to.y }
}
