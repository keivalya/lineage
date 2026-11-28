/**
 * Model → ModelView: everything the figures compute from data, each derived value
 * marked derived with its formula (PLAN §4.1). Pure.
 */
import { hasValue, type ActionRep, type Fact, type Modality, type Model, type StageKind } from '@/schema'
import { byId, type Catalog } from './catalog'

export type ActionFamily = 'tokens-discrete' | 'tokens-learned' | 'regression' | 'diffusion' | 'flow' | 'video' | 'latent'
export type Openness = 'weights' | 'code' | 'data' | 'paper-only' | 'blog-only' | 'closed'
export type Planning = 'none' | 'sample-and-rank' | 'model-predictive' | 'unknown'

export const ACTION_FAMILY: Record<ActionRep, { family: ActionFamily; variant: 'solid' | 'donut' }> = {
  'discrete-bins': { family: 'tokens-discrete', variant: 'solid' },
  'discrete-diffusion': { family: 'tokens-discrete', variant: 'donut' },
  'compressed-tokens': { family: 'tokens-learned', variant: 'solid' },
  'vq-tokens': { family: 'tokens-learned', variant: 'donut' },
  'continuous-regression': { family: 'regression', variant: 'solid' },
  diffusion: { family: 'diffusion', variant: 'solid' },
  'flow-matching': { family: 'flow', variant: 'solid' },
  'joint-video-action': { family: 'video', variant: 'solid' },
  'video-then-idm': { family: 'video', variant: 'donut' },
  'latent-actions': { family: 'latent', variant: 'solid' },
}

export interface Relative {
  id: string
  relation: string
  delta?: string
}

export interface Derived {
  totalParams: Fact<number>
  horizonSec: Fact<number>
  stages: StageKind[]
  openness: Openness[]
  /** 0 closed … 5 weights + code + data */
  opennessLevel: number
  embodimentCategories: string[]
  inputs: Modality[]
  planning: Planning
  systemsCount: number
  lane: string
  color: { family: ActionFamily; variant: 'solid' | 'donut' } | null
  parents: Relative[]
  children: Relative[]
  siblings: string[]
  /** Source ids in order of first use: the page's numbered source list. */
  sources: string[]
  /** Wilson 95% interval in the metric's unit, keyed by eval index. */
  intervals: Record<number, { lo: number; hi: number; formula: string }>
}

export interface ModelView extends Model {
  derived: Derived
}

const leafComponents = (m: Model) =>
  (m.architecture?.components ?? []).filter((c) => !m.architecture!.components.some((x) => x.parent === c.id))

export function deriveTotalParams(m: Model): Fact<number> {
  const total = m.architecture?.totalParams
  if (total && total.status !== 'undisclosed') return total
  const leaves = leafComponents(m)
  if (leaves.length > 0 && leaves.every((c) => hasValue(c.params))) {
    return {
      status: 'derived',
      value: leaves.reduce((s, c) => s + (c.params?.value ?? 0), 0),
      formula: 'Σ leaf component params',
      inputs: leaves.map((c) => `architecture.components.${c.id}.params`),
      sources: [],
    }
  }
  return total ?? { status: 'undisclosed', sources: [] }
}

export function deriveHorizon(m: Model): Fact<number> {
  const chunk = m.inference?.chunk
  const hz = m.inference?.controlHz
  if (hasValue(chunk) && hasValue(hz)) {
    return {
      status: 'derived',
      value: chunk.value / hz.value,
      formula: 'chunk ÷ control rate',
      inputs: ['inference.chunk', 'inference.controlHz'],
      sources: [],
    }
  }
  if (chunk?.status === 'not-applicable') return { status: 'not-applicable', sources: [] }
  return { status: 'undisclosed', sources: [], note: 'needs both chunk length and control rate' }
}

/** Wilson score interval for a success rate in percent. */
export function wilson(percent: number, n: number, z = 1.96): { lo: number; hi: number } {
  const p = percent / 100
  const z2 = z * z
  const denom = 1 + z2 / n
  const centre = (p + z2 / (2 * n)) / denom
  const half = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / denom
  return { lo: Math.max(0, (centre - half) * 100), hi: Math.min(100, (centre + half) * 100) }
}

export function deriveOpenness(m: Model, catalog: Pick<Catalog, 'datasets'>): { openness: Openness[]; level: number } {
  const out: Openness[] = []
  if (m.links.weights) out.push('weights')
  if (m.links.code) out.push('code')
  const datasets = byId(catalog.datasets)
  const ownPublicData = (m.training ?? []).some((s) =>
    s.mixture.some((x) => {
      const d = datasets.get(x.dataset)
      return d?.access === 'public' && d.org?.some((o) => m.org.includes(o))
    }),
  )
  if (ownPublicData) out.push('data')
  if (!m.links.weights && !m.links.code) {
    if (m.links.paper) out.push('paper-only')
    else if (m.links.project) out.push('blog-only')
    else out.push('closed')
  }
  const level = out.includes('weights')
    ? out.includes('code') && out.includes('data') ? 5 : 4
    : out.includes('code') ? 3 : out.includes('paper-only') ? 2 : out.includes('blog-only') ? 1 : 0
  return { openness: out, level }
}

/**
 * Lane precedence: explicit lane → lineage lane → hidden class lanes (adjacent world models)
 * → lead org's lane → class lane → the fallback lane (no orgs, no classes).
 */
export function resolveLane(m: Model, catalog: Pick<Catalog, 'lanes' | 'lineages'>): string {
  if (m.lane) return m.lane
  const lineage = catalog.lineages.find((l) => l.lane && l.spine.includes(m.id))
  if (lineage?.lane) return lineage.lane
  const lanes = [...catalog.lanes].sort((a, b) => a.order - b.order)
  const cls = m.facets.class.primary
  const hidden = lanes.find((l) => l.hiddenByDefault && l.classes?.includes(cls))
  if (hidden) return hidden.id
  const lead = m.org[0]
  const byOrg = lanes.find((l) => lead !== undefined && l.orgs?.includes(lead))
  if (byOrg) return byOrg.id
  const byClass = lanes.find((l) => l.classes?.includes(cls))
  if (byClass) return byClass.id
  return lanes.find((l) => !l.orgs?.length && !l.classes?.length && !l.lineages?.length)?.id ?? 'other'
}

function sourceOrder(m: Model): string[] {
  const seen: string[] = []
  const visit = (node: unknown) => {
    if (Array.isArray(node)) return node.forEach(visit)
    if (node === null || typeof node !== 'object') return
    for (const [k, v] of Object.entries(node)) {
      if (k === 'sources' && Array.isArray(v)) {
        for (const r of v as { id: string }[]) if (!seen.includes(r.id)) seen.push(r.id)
      } else visit(v)
    }
  }
  visit(m)
  return seen
}

export function deriveModel(m: Model, catalog: Catalog): ModelView {
  const embodiments = byId(catalog.embodiments)
  const embIds = m.embodiments?.value ?? []
  const categories: string[] = [
    ...new Set(embIds.map((e) => embodiments.get(e)?.category).filter((c): c is NonNullable<typeof c> => !!c)),
  ]
  if (embIds.length > 1) categories.push('multi-embodiment')

  const planningFact = m.inference?.planning
  const planning: Planning = hasValue(planningFact)
    ? planningFact.value.kind
    : planningFact?.status === 'not-applicable' ? 'none' : 'unknown'

  const rep = m.facets.actionRep?.value?.primary
  const { openness, level } = deriveOpenness(m, catalog)

  const parents: Relative[] = (m.lineage ?? []).map((e) => ({ id: e.parent, relation: e.relation, delta: e.delta }))
  const children: Relative[] = catalog.models.flatMap((c) =>
    (c.lineage ?? []).filter((e) => e.parent === m.id).map((e) => ({ id: c.id, relation: e.relation, delta: e.delta })),
  )
  const parentIds = new Set(parents.map((p) => p.id))
  const siblings = catalog.models
    .filter((c) => c.id !== m.id && (c.lineage ?? []).some((e) => parentIds.has(e.parent)))
    .map((c) => c.id)

  const intervals: Derived['intervals'] = {}
  m.evals?.forEach((e, i) => {
    if (e.value !== undefined && e.trials && e.metric === 'success-rate') {
      intervals[i] = { ...wilson(e.value, e.trials), formula: `Wilson 95% interval, p = ${e.value}%, n = ${e.trials}` }
    }
  })

  return {
    ...m,
    derived: {
      totalParams: deriveTotalParams(m),
      horizonSec: deriveHorizon(m),
      stages: [...new Set((m.training ?? []).map((s) => s.kind))],
      openness,
      opennessLevel: level,
      embodimentCategories: categories,
      inputs: [...new Set((m.io?.inputs ?? []).map((i) => i.modality))],
      planning,
      systemsCount: m.architecture?.systems.length ?? 0,
      lane: resolveLane(m, catalog),
      color: rep ? ACTION_FAMILY[rep] : null,
      parents,
      children,
      siblings,
      sources: sourceOrder(m),
      intervals,
    },
  }
}
