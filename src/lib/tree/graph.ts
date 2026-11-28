import type { ModelView } from '@/lib/derive'
import type { Foundation, Source } from '@/schema'

export type TreeKind = 'foundation' | 'vla' | 'wam' | 'policy'
export type TreeNode = {
  id: string
  name: string
  kind: TreeKind
  family?: string
  date?: string
  href?: string
  source?: string
  x: number
  y: number
  z: number
}
export type TreeEdge = {
  from: string
  to: string
  relation: 'backbone' | 'component' | 'successor' | 'variant' | 'built-on' | 'other'
  source?: string
}
export type TreeGraph = { nodes: TreeNode[]; edges: TreeEdge[] }

const cleanName = (name: string) => name.trim()
const key = (name: string) => cleanName(name).toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function yearFraction(date?: string): number | null {
  if (!date) return null
  const year = Number(date.slice(0, 4))
  if (!Number.isFinite(year)) return null
  const month = Number(date.slice(5, 7))
  return Number.isFinite(month) && month >= 1 && month <= 12 ? year + (month - 1) / 12 : year + 0.5
}

/** A sourced graph of released robot models and first-class foundation ancestors. */
export function buildTreeGraph(models: ModelView[], sources: Source[], foundations: Foundation[] = []): TreeGraph {
  const sourceUrl = new Map(sources.map((source) => [source.id, source.url]))
  const urlFor = (id?: string) => (id ? sourceUrl.get(id) : undefined)
  const modelNodes: TreeNode[] = []
  const edgeMap = new Map<string, TreeEdge>()
  const addEdge = (edge: TreeEdge) => {
    if (!edge.source || edge.from === edge.to) return
    const k = `${edge.from}|${edge.to}|${edge.relation}`
    if (!edgeMap.has(k)) edgeMap.set(k, edge)
  }

  // Index first-class foundation records by id and normalized name/aliases.
  const foundationNodes = new Map<string, TreeNode>()
  const foundationByName = new Map<string, TreeNode>()
  for (const f of foundations) {
    const node: TreeNode = {
      id: f.id,
      name: cleanName(f.name),
      kind: 'foundation',
      family: f.family,
      date: f.date.value,
      source: f.links.paper ?? f.links.project ?? urlFor(f.date.sources[0]?.id),
      x: 0,
      y: 0,
      z: 0,
    }
    foundationNodes.set(f.id, node)
    for (const alias of [f.name, ...f.aliases]) {
      const k = key(alias)
      if (k && !foundationByName.has(k)) foundationByName.set(k, node)
    }
  }

  // Add first-class foundation-to-foundation parent edges.
  for (const f of foundations) {
    for (const p of f.parents ?? []) {
      if (!foundationNodes.has(p.parent)) continue
      addEdge({
        from: p.parent,
        to: f.id,
        relation: p.relation,
        source: urlFor(p.sources[0]?.id) ?? foundationNodes.get(f.id)?.source,
      })
    }
  }

  const resolveFoundation = (name: string, ref?: string, source?: string): TreeNode => {
    if (ref && foundationNodes.has(ref)) return foundationNodes.get(ref)!
    const normalized = key(name)
    const matched = foundationByName.get(normalized)
    if (matched) return matched
    const fallbackId = `foundation-${normalized}`
    let node = foundationNodes.get(fallbackId)
    if (!node) {
      node = { id: fallbackId, name: cleanName(name), kind: 'foundation', source, x: 0, y: 0, z: 0 }
      foundationNodes.set(fallbackId, node)
      foundationByName.set(normalized, node)
    } else if (!node.source && source) {
      node.source = source
    }
    return node
  }

  const ordered = [...models].sort((a, b) => (a.date.value ?? '').localeCompare(b.date.value ?? '') || a.id.localeCompare(b.id))

  for (const model of ordered) {
    const kind: TreeKind = model.facets.class.primary === 'wam' ? 'wam' : model.facets.class.primary === 'vla' ? 'vla' : 'policy'
    modelNodes.push({
      id: model.id,
      name: model.name,
      kind,
      date: model.date.value,
      href: `/m/${model.id}/`,
      source: model.links.paper ?? model.links.project ?? model.links.weights ?? urlFor(model.date.sources[0]?.id),
      x: 0,
      y: 0,
      z: 0,
    })

    const backbone = model.facets.backbone
    let backboneNode: TreeNode | undefined
    if (backbone?.value && (backbone.value.ref || (backbone.value.name && !['scratch', 'vision-encoder'].includes(backbone.value.family)))) {
      const source = urlFor(backbone.sources[0]?.id)
      const parent = resolveFoundation(backbone.value.name ?? backbone.value.ref ?? '', backbone.value.ref, source)
      backboneNode = parent
      addEdge({ from: parent.id, to: model.id, relation: 'backbone', source })
    }

    // Language models embedded inside a VLM when explicitly named on a component.
    for (const component of model.architecture?.components ?? []) {
      if (component.kind !== 'language-model') continue
      const initialized = component.initFrom
      const name = initialized?.value?.name
      if (!name || name.toLowerCase() === 'scratch') continue
      const componentName = backboneNode ? component.label.replace(/, first .*$/, '').replace(/ \(frozen\)$/, '') : name
      const source = urlFor(component.params?.sources[0]?.id) ?? urlFor(initialized.sources[0]?.id)
      const parent = resolveFoundation(componentName, initialized.value?.ref, source)
      if (backboneNode && backboneNode.id !== parent.id) {
        addEdge({ from: parent.id, to: backboneNode.id, relation: 'component', source })
      } else if (!backboneNode) {
        addEdge({ from: parent.id, to: model.id, relation: 'backbone', source })
      }
    }

    for (const relation of model.lineage ?? []) {
      addEdge({
        from: relation.parent,
        to: model.id,
        relation: ['successor', 'variant', 'built-on'].includes(relation.relation)
          ? (relation.relation as TreeEdge['relation'])
          : 'other',
        source: urlFor(relation.sources?.[0]?.id),
      })
    }
  }

  // Keep only foundations that participate in at least one supported edge.
  const allCandidateNodes = new Map<string, TreeNode>([
    ...[...foundationNodes.values()].map((n) => [n.id, n] as const),
    ...modelNodes.map((n) => [n.id, n] as const),
  ])
  const edges = [...edgeMap.values()].filter((e) => allCandidateNodes.has(e.from) && allCandidateNodes.has(e.to))
  const usedIds = new Set(edges.flatMap((e) => [e.from, e.to]))
  const activeFoundations = [...foundationNodes.values()]
    .filter((f) => usedIds.has(f.id))
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || a.name.localeCompare(b.name))

  // Layered 3D layout for catalog scale:
  // Layer 0 (y = -2.55): base foundations (LLMs & vision encoders with no active foundation parents)
  // Layer 1 (y = -1.75): composite foundations (VLMs, video models, unified multimodal)
  // Layer 2+ (y = -0.95 .. +2.35): robot models positioned chronologically and clustered near primary parent
  const incoming = new Map<string, TreeEdge[]>()
  const outgoing = new Map<string, TreeEdge[]>()
  for (const e of edges) {
    incoming.set(e.to, [...(incoming.get(e.to) ?? []), e])
    outgoing.set(e.from, [...(outgoing.get(e.from) ?? []), e])
  }

  const baseFoundations = activeFoundations.filter(
    (f) => f.family === 'vision-encoder' || f.family === 'llm' || !(incoming.get(f.id)?.length),
  )
  const baseIds = new Set(baseFoundations.map((f) => f.id))
  const upperFoundations = activeFoundations.filter((f) => !baseIds.has(f.id))

  const placeRing = (list: TreeNode[], radiusX: number, radiusZ: number, y: number, angleOffset = -Math.PI / 2) => {
    const n = Math.max(list.length, 1)
    list.forEach((node, index) => {
      const angle = angleOffset + index * ((2 * Math.PI) / n)
      node.x = radiusX * Math.cos(angle)
      node.y = y
      node.z = radiusZ * Math.sin(angle)
    })
  }

  placeRing(baseFoundations, 3.6, 2.5, -2.5)
  // Position upper foundations near their parent centroid when available, otherwise on an inner ring.
  const upperN = Math.max(upperFoundations.length, 1)
  upperFoundations.forEach((node, index) => {
    const parents = (incoming.get(node.id) ?? []).map((e) => foundationNodes.get(e.from)).filter((p): p is TreeNode => !!p)
    const fallbackAngle = -Math.PI / 2 + (index + 0.5) * ((2 * Math.PI) / upperN)
    if (parents.length > 0) {
      const cx = parents.reduce((s, p) => s + p.x, 0) / parents.length
      const cz = parents.reduce((s, p) => s + p.z, 0) / parents.length
      const angle = Math.atan2(cz, cx) + ((index % 3) - 1) * 0.22
      node.x = 2.65 * Math.cos(angle)
      node.z = 1.85 * Math.sin(angle)
    } else {
      node.x = 2.65 * Math.cos(fallbackAngle)
      node.z = 1.85 * Math.sin(fallbackAngle)
    }
    node.y = -1.65
  })

  const nodeById = new Map<string, TreeNode>([...activeFoundations, ...modelNodes].map((n) => [n.id, n]))
  const childCount = new Map<string, number>()

  ordered.forEach((model, index) => {
    const node = nodeById.get(model.id)!
    const ins = incoming.get(node.id) ?? []
    const primary =
      ins.find((e) => e.relation === 'successor') ??
      ins.find((e) => e.relation === 'variant') ??
      ins.find((e) => e.relation === 'built-on') ??
      ins.find((e) => e.relation === 'backbone') ??
      ins[0]
    const parent = primary ? nodeById.get(primary.from) : undefined
    const siblingIdx = primary ? (childCount.get(primary.from) ?? 0) : index
    if (primary) childCount.set(primary.from, siblingIdx + 1)

    const angle = parent
      ? Math.atan2(parent.z, parent.x) + (siblingIdx - 0.5) * 0.65
      : -Math.PI / 2 + index * 2.39996
    const offset = parent ? 0.55 + (siblingIdx % 3) * 0.28 : 1.65 + (index % 4) * 0.35
    node.x = (parent ? parent.x * 0.84 : 0) + Math.cos(angle) * offset
    node.z = (parent ? parent.z * 0.84 : 0) + Math.sin(angle) * offset

    const yf = yearFraction(model.date.value)
    node.y = yf !== null ? -0.95 + (yf - 2022.5) * 0.72 : 0.4 + index * 0.08
  })

  // Deterministic XZ repulsion within similar Y bands to prevent 3D node overlap at catalog scale.
  const finalNodes = [...activeFoundations, ...modelNodes]
  const minDist = 0.92
  for (let iter = 0; iter < 24; iter++) {
    for (let i = 0; i < finalNodes.length; i++) {
      const a = finalNodes[i]!
      for (let j = i + 1; j < finalNodes.length; j++) {
        const b = finalNodes[j]!
        if (Math.abs(a.y - b.y) > 0.72) continue
        const dx = b.x - a.x
        const dz = b.z - a.z
        const dist = Math.hypot(dx, dz)
        if (dist < minDist) {
          const push = (minDist - dist) * 0.38
          const nx = dist > 1e-4 ? dx / dist : Math.cos(i + j)
          const nz = dist > 1e-4 ? dz / dist : Math.sin(i + j)
          a.x -= nx * push
          a.z -= nz * push
          b.x += nx * push
          b.z += nz * push
        }
      }
    }
  }

  return { nodes: finalNodes, edges }
}
