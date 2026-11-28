/**
 * 3D placement for the cinematic lineage tree. Pure and deterministic.
 * Starts from the 2D strand layout (time on x, branch levels, primary fibres) and wraps each
 * lineage to its own angle around the trunk, so branches radiate in front of, behind, above
 * and below it rather than lying in one plane.
 */
import type { TreeKind } from './graph'
import { LAYOUT_W, trunkY, type StrandLayout } from './strands'

export type V3 = [number, number, number]

export interface SpaceNode {
  id: string
  kind: TreeKind
  pos: V3
  weight: number
  family: string
  onTrunk: boolean
}

export interface SpaceEdge {
  key: string
  from: string
  to: string
  p0: V3
  p1: V3
  p2: V3
  p3: V3
  thickness: number
  kind: TreeKind
  primary: boolean
  cross: boolean
  onTrunk: boolean
}

export interface SpaceLayout {
  nodes: Map<string, SpaceNode>
  edges: SpaceEdge[]
  trunk: { x0: number; x1: number }
  years: { year: number; x: number }[]
  /** world x of the newest and oldest dated releases */
  span: [number, number]
  /** Default landing range; earlier context remains available by panning. */
  focusSpan: [number, number]
}

/** Layout units → world units. */
export const WORLD = 1 / 100
const RADIAL = 1.08

export const worldX = (x: number) => (x - LAYOUT_W / 2) * WORLD

/** The trunk's centre in world space: a slow braid with a little depth. */
export function trunkAt(wx: number): V3 {
  const x = wx / WORLD + LAYOUT_W / 2
  return [wx, -(trunkY(x) - trunkY(LAYOUT_W / 2)) * WORLD * 0.55, 0.28 * Math.sin(wx * 0.33 + 0.4)]
}

const edgeKey = (from: string, to: string, relation: string) => `${from}>${to}:${relation}`
export { edgeKey }

export function layoutSpace(flat: StrandLayout): SpaceLayout {
  // Each lineage gets an angle around the trunk, spread by the golden ratio so neighbours differ.
  const families = new Map<string, number>()
  const byFirstX = [...flat.nodes.values()].filter((n) => n.side !== 0).sort((a, b) => a.x - b.x)
  for (const n of byFirstX) if (!families.has(n.family)) families.set(n.family, families.size)
  const angleOf = (family: string) => (((families.get(family) ?? 0) * 0.6180339887) % 1 - 0.5) * 2.5

  const nodes = new Map<string, SpaceNode>()
  let i = 0
  for (const n of flat.nodes.values()) {
    const wx = worldX(n.x)
    const [cx, cy, cz] = trunkAt(wx)
    const off = (n.y - trunkY(n.x)) * WORLD
    let pos: V3
    if (n.side === 0) {
      // Foundations ride the braid, fanned slightly in depth.
      pos = [cx, cy - off * 0.85, cz + 0.22 * Math.sin(i * 2.3)]
    } else {
      const r = Math.abs(off) * RADIAL
      const phi = angleOf(n.family)
      const up = off < 0 ? 1 : -1
      pos = [cx, cy + up * r * Math.cos(phi), cz + r * Math.sin(phi)]
    }
    nodes.set(n.id, { id: n.id, kind: n.kind, pos, weight: n.weight, family: n.family, onTrunk: n.side === 0 })
    i++
  }

  const edges: SpaceEdge[] = []
  for (const e of flat.edges) {
    const a = nodes.get(e.edge.from)
    const b = nodes.get(e.edge.to)
    if (!a || !b) continue
    const dx = Math.max(0.4, Math.abs(b.pos[0] - a.pos[0]))
    const peel = a.onTrunk && !b.onTrunk
    const k1 = peel ? 0.68 : 0.5
    const k2 = peel ? 0.22 : 0.5
    // Cross links bow outward, away from the trunk, so they never cut through it.
    const mid: V3 = [(a.pos[0] + b.pos[0]) / 2, (a.pos[1] + b.pos[1]) / 2, (a.pos[2] + b.pos[2]) / 2]
    const c = trunkAt(mid[0])
    const radial: V3 = [0, mid[1] - c[1], mid[2] - c[2]]
    const rl = Math.hypot(radial[1], radial[2]) || 1
    const bow = e.cross ? Math.min(1.4, dx * 0.3) : 0
    const bv: V3 = [0, (radial[1] / rl) * bow, (radial[2] / rl) * bow]
    edges.push({
      key: edgeKey(e.edge.from, e.edge.to, e.edge.relation),
      from: a.id,
      to: b.id,
      p0: a.pos,
      p1: [a.pos[0] + dx * k1, a.pos[1] + bv[1], a.pos[2] + bv[2]],
      p2: [b.pos[0] - dx * k2, b.pos[1] + bv[1], b.pos[2] + bv[2]],
      p3: b.pos,
      thickness: e.thickness,
      kind: e.kind,
      primary: e.primary,
      cross: e.cross,
      onTrunk: e.onTrunk,
    })
  }

  const dated = [...nodes.values()].map((n) => n.pos[0])
  return {
    nodes,
    edges,
    trunk: { x0: worldX(flat.trunkX[0]), x1: worldX(flat.trunkX[1]) },
    years: flat.years.map((y) => ({ year: y.year, x: worldX(y.x) })),
    span: [Math.min(...dated), Math.max(...dated)],
    focusSpan: [worldX(flat.focusStartX), Math.max(...dated)],
  }
}

export function bezier3(e: Pick<SpaceEdge, 'p0' | 'p1' | 'p2' | 'p3'>, t: number): V3 {
  const u = 1 - t
  const a = u * u * u
  const b = 3 * u * u * t
  const c = 3 * u * t * t
  const d = t * t * t
  return [
    a * e.p0[0] + b * e.p1[0] + c * e.p2[0] + d * e.p3[0],
    a * e.p0[1] + b * e.p1[1] + c * e.p2[1] + d * e.p3[1],
    a * e.p0[2] + b * e.p1[2] + c * e.p2[2] + d * e.p3[2],
  ]
}
