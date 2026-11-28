import type { ModelView } from '@/lib/derive'
import type { Source } from '@/schema'

export type TreeKind = 'foundation' | 'vla' | 'wam' | 'policy'
export type TreeNode = {
  id: string
  name: string
  kind: TreeKind
  date?: string
  href?: string
  source?: string
  x: number
  y: number
  z: number
}
export type TreeEdge = { from: string; to: string; relation: 'backbone' | 'component' | 'successor' | 'variant' | 'built-on' | 'other'; source?: string }
export type TreeGraph = { nodes: TreeNode[]; edges: TreeEdge[] }

const cleanName = (name: string) => name.trim()
const key = (name: string) => cleanName(name).toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-')

/** A sourced graph of released robot models and the named foundations they use. */
export function buildTreeGraph(models: ModelView[], sources: Source[]): TreeGraph {
  const sourceUrl = new Map(sources.map((source) => [source.id, source.url]))
  const urlFor = (id?: string) => id ? sourceUrl.get(id) : undefined
  const nodes: TreeNode[] = []
  const edges: TreeEdge[] = []
  const foundations = new Map<string, TreeNode>()
  const ordered = [...models].sort((a, b) => (a.date.value ?? '').localeCompare(b.date.value ?? '') || a.id.localeCompare(b.id))
  const foundationFor = (name: string, source?: string) => {
    const normalized = key(name)
    let node = foundations.get(normalized)
    if (!node) {
      node = { id: `foundation-${normalized}`, name: cleanName(name), kind: 'foundation', source, x: 0, y: 0, z: 0 }
      foundations.set(normalized, node)
    } else if (!node.source && source) node.source = source
    return node
  }

  for (const model of ordered) {
    const kind: TreeKind = model.facets.class.primary === 'wam' ? 'wam' : model.facets.class.primary === 'vla' ? 'vla' : 'policy'
    nodes.push({ id: model.id, name: model.name, kind, date: model.date.value, href: `/m/${model.id}/`, source: model.links.paper ?? model.links.project, x: 0, y: 0, z: 0 })
    const backbone = model.facets.backbone
    let backboneNode: TreeNode | undefined
    if (backbone?.value?.name && !['scratch', 'vision-encoder'].includes(backbone.value.family)) {
      const source = urlFor(backbone.sources[0]?.id)
      const parent = foundationFor(backbone.value.name, source)
      backboneNode = parent
      edges.push({ from: parent.id, to: model.id, relation: 'backbone', source })
    }
    // Language models embedded inside a VLM are useful ancestors when explicitly named.
    for (const component of model.architecture?.components ?? []) {
      if (component.kind !== 'language-model') continue
      const initialized = component.initFrom
      const name = initialized?.value?.name
      if (!name || name.toLowerCase() === 'scratch') continue
      const componentName = backboneNode ? component.label.replace(/, first .*$/, '').replace(/ \(frozen\)$/, '') : name
      const source = urlFor(component.params?.sources[0]?.id) ?? urlFor(initialized.sources[0]?.id)
      const parent = foundationFor(componentName, source)
      if (!edges.some((edge) => edge.from === parent.id && edge.to === model.id)) {
        edges.push({ from: parent.id, to: backboneNode && backboneNode.id !== parent.id ? backboneNode.id : model.id, relation: backboneNode && backboneNode.id !== parent.id ? 'component' : 'backbone', source })
      }
    }
    for (const relation of model.lineage ?? []) {
      edges.push({ from: relation.parent, to: model.id, relation: ['successor', 'variant', 'built-on'].includes(relation.relation) ? relation.relation as TreeEdge['relation'] : 'other', source: urlFor(relation.sources?.[0]?.id) })
    }
  }

  const roots = [...foundations.values()].sort((a, b) => a.name.localeCompare(b.name))
  const count = Math.max(roots.length, 1)
  roots.forEach((root, index) => {
    const angle = -Math.PI / 2 + index * (2 * Math.PI / count)
    root.x = 3.25 * Math.cos(angle)
    root.y = -2.1
    root.z = 2.2 * Math.sin(angle)
  })
  const nodeById = new Map([...roots, ...nodes].map((node) => [node.id, node]))
  ordered.forEach((model, index) => {
    const node = nodeById.get(model.id)!
    const primary = edges.find((edge) => edge.to === node.id && edge.relation === 'successor') ?? edges.find((edge) => edge.to === node.id && edge.relation === 'backbone') ?? edges.find((edge) => edge.to === node.id)
    const parent = primary && nodeById.get(primary.from)
    const angle = index * 2.39996
    const offset = 0.42 + (index % 3) * 0.18
    node.x = (parent?.x ?? 0) * 0.76 + Math.cos(angle) * offset
    node.z = (parent?.z ?? 0) * 0.76 + Math.sin(angle) * offset
    const year = Number((model.date.value ?? '').slice(0, 4))
    node.y = Number.isFinite(year) ? -0.85 + (year - 2022) * 0.69 : 0.5 + index * 0.12
  })
  const supportedEdges = edges.filter((edge) => edge.source && nodeById.has(edge.from) && nodeById.has(edge.to))
  const usedFoundations = new Set(supportedEdges.flatMap((edge) => [edge.from, edge.to]))
  return { nodes: [...roots.filter((root) => usedFoundations.has(root.id)), ...nodes], edges: supportedEdges }
}
