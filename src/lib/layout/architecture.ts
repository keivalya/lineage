/**
 * Architecture layouts with elkjs. Build time only: never import from src/app or src/components.
 * Node height encodes params on a log scale (1M → 30px, 100B → 66px); width fits the label.
 */
import ELK from 'elkjs/lib/elk.bundled.js'
import type { ElkExtendedEdge, ElkNode } from 'elkjs/lib/elk-api'
import { hasValue, type Carries, type Model, type Modality, type OutputKind } from '@/schema'
import { formatParams } from '../format'
import type { ArchEdge, ArchLayout, ArchNode, ModelLayouts } from './types'

const elk = new ELK()

export const CARRIES_LABEL: Record<Carries, string> = {
  'image-tokens': 'image tokens',
  'text-tokens': 'text tokens',
  state: 'state',
  'kv-cache': 'KV cache',
  embedding: 'embedding',
  latent: 'latent',
  'action-tokens': 'action tokens',
  'action-chunk': 'actions',
  'video-latents': 'video latents',
  'subtask-text': 'subtask',
  value: 'value',
  'subgoal-image': 'subgoal image',
  memory: 'memory',
}

export const INPUT_LABEL: Record<Modality, string> = {
  rgb: 'Cameras',
  depth: 'Depth',
  proprio: 'Robot state',
  language: 'Instruction',
  history: 'History',
  tactile: 'Touch',
  force: 'Force',
  audio: 'Audio',
  metadata: 'Metadata',
}

export const OUTPUT_LABEL: Record<OutputKind, string> = {
  'action-chunk': 'Actions',
  'subtask-text': 'Subtask text',
  'reasoning-text': 'Reasoning',
  video: 'Future frames',
  value: 'Value',
  'latent-action': 'Latent actions',
  'subgoal-image': 'Subgoal image',
}

/** Rough advance width for Roboto Flex at the given size and width axis. */
export function textWidth(s: string, size: number, wdth = 80): number {
  let em = 0
  for (const ch of s) {
    if ('iljtf.,:;|!\'1'.includes(ch)) em += 0.3
    else if ('mwMW'.includes(ch)) em += 0.85
    else if (ch === ' ') em += 0.26
    else if (/[A-Z0-9]/.test(ch)) em += 0.62
    else em += 0.53
  }
  return Math.ceil(em * size * (0.55 + 0.45 * (wdth / 100)))
}

export const sizeOf = (params: number) => Math.max(0, Math.min(1, (Math.log10(params) - 6) / 5))
export const heightOf = (size: number | null) => (size === null ? 46 : Math.round(36 + 30 * size))

interface Built {
  graph: ElkNode
  meta: Map<string, Omit<ArchNode, 'x' | 'y' | 'w' | 'h'>>
}

function build(m: Model, direction: 'RIGHT' | 'DOWN'): Built {
  const arch = m.architecture
  if (!arch) throw new Error(`${m.id} has no architecture`)
  const meta = new Map<string, Omit<ArchNode, 'x' | 'y' | 'w' | 'h'>>()
  const comps = arch.components
  const childrenOf = (id: string | undefined) => comps.filter((c) => c.parent === id)

  const elkNode = (id: string, label: string, sub: string | undefined, size: number | null, compound: boolean): ElkNode => {
    const w = Math.max(compound ? 0 : 88, textWidth(label, 12) + 24, sub ? textWidth(sub, 11, 72) + 24 : 0)
    return compound
      ? {
          id,
          layoutOptions: { 'elk.padding': '[top=30,left=12,bottom=12,right=12]' },
          labels: [{ text: label, width: textWidth(label, 12) + 4, height: 14 }],
        }
      : { id, width: w, height: heightOf(size) }
  }

  const componentNode = (c: (typeof comps)[number]): ElkNode => {
    const kids = childrenOf(c.id)
    const size = hasValue(c.params) ? sizeOf(c.params.value) : null
    const sub = hasValue(c.params)
      ? formatParams(c.params)
      : c.params?.status === 'not-applicable'
        ? 'no weights'
        : 'not disclosed'
    meta.set(c.id, {
      id: c.id,
      role: 'component',
      parent: c.parent,
      compound: kids.length > 0,
      label: c.label,
      sub,
      componentKind: c.kind,
      produces: c.produces,
      paramsStatus: c.params?.status ?? 'absent',
      size: kids.length > 0 ? null : size,
    })
    const n = elkNode(c.id, c.label, sub, size, kids.length > 0)
    if (kids.length) {
      n.children = kids.map(componentNode)
      n.labels = [{ text: `${c.label}  ${sub}`, width: textWidth(`${c.label}  ${sub}`, 12) + 4, height: 14 }]
    }
    return n
  }

  const roots = childrenOf(undefined).map(componentNode)
  const ends = new Set(arch.edges.flatMap((e) => [e.from, e.to]).filter((x) => x.includes(':')))
  for (const end of ends) {
    const [role, kind] = end.split(':') as ['in' | 'out', string]
    const io = role === 'in' ? m.io?.inputs.find((i) => i.modality === kind) : m.io?.outputs.find((o) => o.kind === kind)
    const label = role === 'in' ? INPUT_LABEL[kind as Modality] : OUTPUT_LABEL[kind as OutputKind]
    let sub: string | undefined
    if (role === 'in' && kind === 'rgb') {
      const count = (io as NonNullable<Model['io']>['inputs'][number] | undefined)?.count
      sub = hasValue(count) ? `${count.value} ${count.value === 1 ? 'view' : 'views'}` : undefined
    }
    if (role === 'out' && kind === 'action-chunk') {
      const o = io as NonNullable<Model['io']>['outputs'][number] | undefined
      const h = hasValue(o?.horizon) ? o!.horizon!.value : undefined
      const d = hasValue(o?.dims) ? o!.dims!.value : undefined
      sub = h !== undefined && d !== undefined ? `${h} × ${d}` : h !== undefined ? `${h} steps` : undefined
    }
    meta.set(end, { id: end, role: role === 'in' ? 'input' : 'output', compound: false, label: label ?? kind, sub, size: null })
    roots.push({ id: end, width: Math.max(textWidth(label ?? kind, 12) + 26, sub ? textWidth(sub, 11, 72) + 26 : 0, 76), height: sub ? 38 : 28 })
  }

  const edges: ElkExtendedEdge[] = arch.edges.map((e, i) => {
    const text = CARRIES_LABEL[e.carries]
    return {
      id: `e${i}`,
      sources: [e.from],
      targets: [e.to],
      labels: [{ text, width: textWidth(text, 11, 72) + 6, height: 13 }],
    }
  })

  return {
    meta,
    graph: {
      id: 'root',
      layoutOptions: {
        'elk.algorithm': 'layered',
        'elk.direction': direction,
        'elk.hierarchyHandling': 'INCLUDE_CHILDREN',
        'elk.edgeRouting': 'ORTHOGONAL',
        'elk.layered.spacing.nodeNodeBetweenLayers': direction === 'RIGHT' ? '48' : '40',
        'elk.spacing.nodeNode': '24',
        'elk.spacing.edgeNode': '14',
        'elk.spacing.edgeEdge': '10',
        'elk.spacing.edgeLabel': '3',
        'elk.edgeLabels.inline': 'false',
        'elk.layered.edgeLabels.sideSelection': 'SMART_UP',
        'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
        'elk.layered.crossingMinimization.forceNodeModelOrder': 'false',
        'elk.layered.nodePlacement.strategy': 'NETWORK_SIMPLEX',
        'elk.padding': '[top=8,left=8,bottom=8,right=8]',
      },
      children: roots,
      edges,
    },
  }
}

export async function layoutArchitecture(m: Model, direction: 'RIGHT' | 'DOWN'): Promise<ArchLayout> {
  const { graph, meta } = build(m, direction)
  const out = await elk.layout(graph)
  const nodes: ArchNode[] = []
  const abs = new Map<string, { x: number; y: number }>()
  const visit = (n: ElkNode, ox: number, oy: number) => {
    for (const c of n.children ?? []) {
      const x = ox + (c.x ?? 0)
      const y = oy + (c.y ?? 0)
      abs.set(c.id, { x, y })
      const info = meta.get(c.id)
      if (info) nodes.push({ ...info, x: Math.round(x), y: Math.round(y), w: Math.round(c.width ?? 0), h: Math.round(c.height ?? 0) })
      visit(c, x, y)
    }
  }
  visit(out, 0, 0)

  const arch = m.architecture!
  const edges: ArchEdge[] = (out.edges ?? []).map((e, i) => {
    const container = (e as ElkExtendedEdge & { container?: string }).container
    const off = container && container !== 'root' ? (abs.get(container) ?? { x: 0, y: 0 }) : { x: 0, y: 0 }
    const pts: [number, number][] = []
    for (const s of e.sections ?? []) {
      pts.push([s.startPoint.x + off.x, s.startPoint.y + off.y])
      for (const b of s.bendPoints ?? []) pts.push([b.x + off.x, b.y + off.y])
      pts.push([s.endPoint.x + off.x, s.endPoint.y + off.y])
    }
    const src = arch.edges[i]!
    const l = e.labels?.[0]
    return {
      id: `${src.from}>${src.to}:${src.carries}`,
      from: src.from,
      to: src.to,
      carries: src.carries,
      points: pts.map(([x, y]) => [Math.round(x), Math.round(y)] as [number, number]),
      label: l ? { x: Math.round((l.x ?? 0) + off.x), y: Math.round((l.y ?? 0) + off.y), w: Math.round(l.width ?? 0), h: Math.round(l.height ?? 0), text: l.text ?? '' } : undefined,
      shape: hasValue(src.shape) ? src.shape.value : undefined,
    }
  })

  const systems = arch.systems.map((s) => {
    const members = nodes.filter((n) => s.components.includes(n.id))
    const x0 = Math.min(...members.map((n) => n.x)) - 10
    const y0 = Math.min(...members.map((n) => n.y)) - 26
    const x1 = Math.max(...members.map((n) => n.x + n.w)) + 10
    const y1 = Math.max(...members.map((n) => n.y + n.h)) + 10
    return {
      id: s.id,
      label: s.label,
      rate: hasValue(s.rateHz) ? `${s.rateHz.value} Hz` : undefined,
      x: x0,
      y: y0,
      w: x1 - x0,
      h: y1 - y0,
    }
  })

  // Shift so systems' padding stays on canvas.
  const minX = Math.min(0, ...systems.map((s) => s.x))
  const minY = Math.min(0, ...systems.map((s) => s.y))
  const dx = -minX + 4
  const dy = -minY + 4
  for (const n of nodes) {
    n.x += dx
    n.y += dy
  }
  for (const e of edges) {
    e.points = e.points.map(([x, y]) => [x + dx, y + dy])
    if (e.label) {
      e.label.x += dx
      e.label.y += dy
    }
  }
  for (const s of systems) {
    s.x += dx
    s.y += dy
  }
  const width = Math.ceil(Math.max(...nodes.map((n) => n.x + n.w), ...systems.map((s) => s.x + s.w)) + 8)
  const height = Math.ceil(Math.max(...nodes.map((n) => n.y + n.h), ...systems.map((s) => s.y + s.h)) + 8)
  return { direction, width, height, nodes, edges, systems }
}

export async function layoutModel(m: Model): Promise<ModelLayouts | null> {
  if (!m.architecture?.components.length) return null
  return { right: await layoutArchitecture(m, 'RIGHT'), down: await layoutArchitecture(m, 'DOWN') }
}
