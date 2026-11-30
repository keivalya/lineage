import type { ModelView } from '@/lib/derive'
import type { Foundation, Source, VideoLink } from '@/schema'

export type TreeKind = 'foundation' | 'vla' | 'wam' | 'policy' | 'latent'
export type TreeRelation = 'backbone' | 'component' | 'successor' | 'variant' | 'built-on' | 'inspired-by' | 'other'
export type Vec3 = { x: number; y: number; z: number }

export type TreeNode = {
  id: string
  name: string
  kind: TreeKind
  family?: string
  historical?: boolean
  summary?: string
  date?: string
  href?: string
  source?: string
  reel?: string
  video?: VideoLink
  weight: number
  x: number
  y: number
  z: number
}

export type TreeEdge = {
  from: string
  to: string
  relation: TreeRelation
  source?: string
  cp1: Vec3
  cp2: Vec3
}

export type TimelineRing = {
  year: number
  y: number
  radius: number
}

export type TreeGraph = {
  nodes: TreeNode[]
  edges: TreeEdge[]
  trunk: Vec3[]
  rings: TimelineRing[]
}

const cleanName = (name: string) => name.trim()
const key = (name: string) => cleanName(name).toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

function yearFraction(date?: string): number | null {
  if (!date) return null
  const year = Number(date.slice(0, 4))
  if (!Number.isFinite(year)) return null
  const month = Number(date.slice(5, 7))
  return Number.isFinite(month) && month >= 1 && month <= 12 ? year + (month - 1) / 12 : year + 0.5
}

/** Deterministic organic trunk centerline at height y. */
export function trunkCenterAt(y: number): Vec3 {
  return {
    x: Math.sin(y * 0.72) * 0.24,
    y,
    z: Math.cos(y * 0.58) * 0.2,
  }
}

/** Map a fractional year to vertical 3D tree height. */
function yForYear(yf: number): number {
  return -1.05 + (yf - 2022.0) * 0.72
}

/** Compute organic 3D cubic Bezier control points between two tree nodes. */
function makeBranchCurve(from: TreeNode, to: TreeNode, relation: TreeRelation, index: number): { cp1: Vec3; cp2: Vec3 } {
  const dy = to.y - from.y
  const midY1 = from.y + dy * 0.36
  const midY2 = from.y + dy * 0.72
  const trunk1 = trunkCenterAt(midY1)

  if (relation === 'inspired-by' || relation === 'other') {
    // Graceful arched cross-branch filament curving outward in 3D space so many-to-many links don't cut through the trunk.
    const mx = (from.x + to.x) * 0.5
    const mz = (from.z + to.z) * 0.5
    const rad = Math.hypot(mx, mz) || 1
    const arch = 0.55 + (index % 3) * 0.16
    const nx = mx / rad
    const nz = mz / rad
    return {
      cp1: { x: from.x * 0.65 + to.x * 0.35 + nx * arch, y: from.y + dy * 0.32, z: from.z * 0.65 + to.z * 0.35 + nz * arch },
      cp2: { x: from.x * 0.35 + to.x * 0.65 + nx * arch, y: from.y + dy * 0.68, z: from.z * 0.35 + to.z * 0.65 + nz * arch },
    }
  }

  if (relation === 'backbone' || relation === 'component') {
    // Root-to-trunk organic tendril pulling inward toward the trunk before flowering out into the model.
    return {
      cp1: { x: from.x * 0.62 + trunk1.x * 0.38, y: midY1, z: from.z * 0.62 + trunk1.z * 0.38 },
      cp2: { x: to.x * 0.74 + trunk1.x * 0.26, y: midY2, z: to.z * 0.74 + trunk1.z * 0.26 },
    }
  }

  // Direct lineage branch (successor / variant / built-on): rises along parent's tangent then bends outward into child.
  return {
    cp1: { x: from.x * 0.88 + to.x * 0.12, y: from.y + dy * 0.45, z: from.z * 0.88 + to.z * 0.12 },
    cp2: { x: from.x * 0.22 + to.x * 0.78, y: from.y + dy * 0.78, z: from.z * 0.22 + to.z * 0.78 },
  }
}

/** A sourced 3D organic lineage tree of released robot models and first-class foundation ancestors. */
export function buildTreeGraph(models: ModelView[], sources: Source[], foundations: Foundation[] = []): TreeGraph {
  const sourceUrl = new Map(sources.map((source) => [source.id, source.url]))
  const urlFor = (id?: string) => (id ? sourceUrl.get(id) : undefined)
  const modelNodes: TreeNode[] = []
  const rawEdges = new Map<string, Omit<TreeEdge, 'cp1' | 'cp2'>>()
  const addEdge = (edge: Omit<TreeEdge, 'cp1' | 'cp2'>) => {
    if (!edge.source || edge.from === edge.to) return
    const k = `${edge.from}|${edge.to}|${edge.relation}`
    if (!rawEdges.has(k)) rawEdges.set(k, edge)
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
      historical: f.historical,
      summary: f.summary,
      date: f.date.value,
      source: f.links.paper ?? f.links.project ?? urlFor(f.date.sources[0]?.id),
      video: f.links.video,
      weight: 1,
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
      node = { id: fallbackId, name: cleanName(name), kind: 'foundation', source, weight: 1, x: 0, y: 0, z: 0 }
      foundationNodes.set(fallbackId, node)
      foundationByName.set(normalized, node)
    } else if (!node.source && source) {
      node.source = source
    }
    return node
  }

  const ordered = [...models].sort((a, b) => (a.date.value ?? '').localeCompare(b.date.value ?? '') || a.id.localeCompare(b.id))

  for (const model of ordered) {
    const cls = model.facets.class.primary
    const kind: TreeKind =
      cls === 'wam' ? 'wam' : cls === 'vla' ? 'vla' : cls === 'latent-action' ? 'latent' : 'policy'
    modelNodes.push({
      id: model.id,
      name: model.name,
      kind,
      date: model.date.value,
      href: `/m/${model.id}/`,
      source: model.links.paper ?? model.links.project ?? model.links.weights ?? urlFor(model.date.sources[0]?.id),
      video: model.links.video,
      weight: 1,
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

    for (const component of model.architecture?.components ?? []) {
      const isLang = component.kind === 'language-model'
      const isFoundationComp =
        isLang ||
        component.kind === 'vision-encoder' ||
        component.kind === 'video-backbone' ||
        component.kind === 'vlm'
      if (!isFoundationComp) continue
      const initialized = component.initFrom
      const name = initialized?.value?.name
      const ref = initialized?.value?.ref
      if (!name || name.toLowerCase() === 'scratch') continue
      // Non-language components only emit an edge when they explicitly reference a first-class foundation.
      if (!isLang && (!ref || !foundationNodes.has(ref))) continue
      const componentName = backboneNode && isLang ? component.label.replace(/, first .*$/, '').replace(/ \(frozen\)$/, '') : name
      const source = urlFor(component.params?.sources[0]?.id) ?? urlFor(initialized.sources[0]?.id)
      const parent = resolveFoundation(componentName, ref, source)
      if (backboneNode && backboneNode.id !== parent.id) {
        addEdge({ from: parent.id, to: isLang ? backboneNode.id : model.id, relation: isLang ? 'component' : 'backbone', source })
      } else if (!backboneNode) {
        addEdge({ from: parent.id, to: model.id, relation: 'backbone', source })
      }
    }

    for (const relation of model.lineage ?? []) {
      const rel: TreeRelation =
        relation.relation === 'successor' ||
        relation.relation === 'variant' ||
        relation.relation === 'built-on' ||
        relation.relation === 'inspired-by'
          ? relation.relation
          : 'other'
      addEdge({
        from: relation.parent,
        to: model.id,
        relation: rel,
        source: urlFor(relation.sources?.[0]?.id),
      })
    }
  }

  const allCandidateNodes = new Map<string, TreeNode>([
    ...[...foundationNodes.values()].map((n) => [n.id, n] as const),
    ...modelNodes.map((n) => [n.id, n] as const),
  ])
  const validRawEdges = [...rawEdges.values()].filter((e) => allCandidateNodes.has(e.from) && allCandidateNodes.has(e.to))
  const usedIds = new Set(validRawEdges.flatMap((e) => [e.from, e.to]))
  const activeFoundations = [...foundationNodes.values()]
    .filter((f) => usedIds.has(f.id))
    .sort((a, b) => (a.date ?? '').localeCompare(b.date ?? '') || a.name.localeCompare(b.name))

  const incoming = new Map<string, Omit<TreeEdge, 'cp1' | 'cp2'>[]>()
  const outgoing = new Map<string, Omit<TreeEdge, 'cp1' | 'cp2'>[]>()
  for (const e of validRawEdges) {
    incoming.set(e.to, [...(incoming.get(e.to) ?? []), e])
    outgoing.set(e.from, [...(outgoing.get(e.from) ?? []), e])
  }

  // Assign star prominence weight from transitive downstream influence + direct degree.
  const descendantCount = (startId: string): number => {
    const visited = new Set<string>()
    const queue = [startId]
    while (queue.length > 0) {
      const cur = queue.shift()!
      for (const edge of outgoing.get(cur) ?? []) {
        if (!visited.has(edge.to)) {
          visited.add(edge.to)
          queue.push(edge.to)
        }
      }
    }
    return visited.size
  }

  for (const node of [...activeFoundations, ...modelNodes]) {
    const reach = descendantCount(node.id)
    const outDeg = outgoing.get(node.id)?.length ?? 0
    const inDeg = incoming.get(node.id)?.length ?? 0
    node.weight = node.historical ? 1.1 : 1 + Math.min(4.0, Math.sqrt(reach) * 0.72 + outDeg * 0.25 + inDeg * 0.1)
  }

  // Root system (foundations) organized by paradigm sector around the trunk collar:
  // Sector angles: Video/WAM roots (~-140 deg to -40 deg), VLM/LLM roots (~-30 deg to +210 deg).
  const baseFoundations = activeFoundations.filter(
    (f) => f.family === 'vision-encoder' || f.family === 'llm' || !(incoming.get(f.id)?.length),
  )
  const baseIds = new Set(baseFoundations.map((f) => f.id))
  const upperFoundations = activeFoundations.filter((f) => !baseIds.has(f.id))

  // Sort foundations by family so video, VLM, and LLM roots form coherent root lobes.
  const familyOrder = (f?: string) => (f === 'video-generation' ? 0 : f === 'unified-multimodal' ? 1 : f === 'vlm' ? 2 : f === 'llm' ? 3 : 4)
  baseFoundations.sort((a, b) => familyOrder(a.family) - familyOrder(b.family) || a.name.localeCompare(b.name))
  upperFoundations.sort((a, b) => familyOrder(a.family) - familyOrder(b.family) || a.name.localeCompare(b.name))

  const baseN = Math.max(baseFoundations.length, 1)
  baseFoundations.forEach((node, index) => {
    const angle = -Math.PI * 0.85 + index * ((2 * Math.PI) / baseN)
    const y = -2.62 + (index % 2) * 0.18
    const trunk = trunkCenterAt(y)
    const rad = 3.25 + (index % 3) * 0.25
    node.x = trunk.x + rad * Math.cos(angle)
    node.y = y
    node.z = trunk.z + rad * 0.78 * Math.sin(angle)
  })

  const upperN = Math.max(upperFoundations.length, 1)
  upperFoundations.forEach((node, index) => {
    const parents = (incoming.get(node.id) ?? []).map((e) => foundationNodes.get(e.from)).filter((p): p is TreeNode => !!p)
    const y = -1.78 + (index % 2) * 0.16
    const trunk = trunkCenterAt(y)
    let angle = -Math.PI * 0.78 + (index + 0.5) * ((2 * Math.PI) / upperN)
    if (parents.length > 0) {
      const cx = parents.reduce((s, p) => s + p.x, 0) / parents.length
      const cz = parents.reduce((s, p) => s + p.z, 0) / parents.length
      angle = Math.atan2(cz, cx) + ((index % 3) - 1) * 0.24
    }
    const rad = 2.15 + (index % 2) * 0.3
    node.x = trunk.x + rad * Math.cos(angle)
    node.y = y
    node.z = trunk.z + rad * 0.8 * Math.sin(angle)
  })

  const nodeById = new Map<string, TreeNode>([...activeFoundations, ...modelNodes].map((n) => [n.id, n]))
  const childCount = new Map<string, number>()

  // Canopy growth: robot models branch outward radially as time advances (2022 -> 2026.9).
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

    const yf = yearFraction(model.date.value)
    const y = yf !== null ? yForYear(yf) : 0.4 + index * 0.06
    const trunk = trunkCenterAt(y)
    // Canopy flares gracefully wider for newer models like an actual tree crown.
    const progress = Math.max(0, Math.min(1, (y + 1.1) / 3.6))
    const crownRadius = 1.35 + progress * 2.15

    let angle: number
    if (parent) {
      const parentAngle = Math.atan2(parent.z - trunk.z, parent.x - trunk.x)
      const spread = (siblingIdx % 2 === 0 ? 1 : -1) * Math.ceil(siblingIdx / 2) * 0.34
      angle = parentAngle + spread
    } else {
      // Paradigm sector fallback when a model has no documented foundation parent.
      const baseAngle = node.kind === 'wam' ? -Math.PI * 0.65 : node.kind === 'policy' ? Math.PI * 0.65 : 0.1
      angle = baseAngle + index * 0.55
    }

    const r = parent
      ? Math.min(crownRadius + 0.55, Math.max(1.05, Math.hypot(parent.x - trunk.x, parent.z - trunk.z) * 0.96 + 0.45 + (siblingIdx % 3) * 0.18))
      : crownRadius * (0.78 + (index % 3) * 0.14)

    node.x = trunk.x + Math.cos(angle) * r
    node.y = y
    node.z = trunk.z + Math.sin(angle) * r * 0.85
  })

  // Deterministic 3D XZ repulsion within similar Y bands so no two nodes pile up or intercept clicks.
  const finalNodes = [...activeFoundations, ...modelNodes]
  const minDist = 0.84
  for (let iter = 0; iter < 24; iter++) {
    for (let i = 0; i < finalNodes.length; i++) {
      const a = finalNodes[i]!
      for (let j = i + 1; j < finalNodes.length; j++) {
        const b = finalNodes[j]!
        if (Math.abs(a.y - b.y) > 0.68) continue
        const dx = b.x - a.x
        const dz = b.z - a.z
        const dist = Math.hypot(dx, dz)
        if (dist < minDist) {
          const push = (minDist - dist) * 0.36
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

  // Build organic 3D curved edges after final node positions settle.
  const edges: TreeEdge[] = validRawEdges.map((edge, idx) => {
    const fromNode = nodeById.get(edge.from)!
    const toNode = nodeById.get(edge.to)!
    const { cp1, cp2 } = makeBranchCurve(fromNode, toNode, edge.relation, idx)
    return { ...edge, cp1, cp2 }
  })

  // Central living trunk spine sampled from roots (-2.7) to crown (+2.45).
  const trunk: Vec3[] = []
  for (let i = 0; i <= 18; i++) {
    const y = -2.7 + (i / 18) * 5.15
    trunk.push(trunkCenterAt(y))
  }

  // Chronological 3D timeline rings for 2022–2026.
  const rings: TimelineRing[] = [2022, 2023, 2024, 2025, 2026].map((year, idx) => ({
    year,
    y: yForYear(year),
    radius: 1.7 + idx * 0.48,
  }))

  return { nodes: finalNodes, edges, trunk, rings }
}
