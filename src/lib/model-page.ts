/** Server-side assembly of everything one model page needs, serialized once to the client figures. */
import { hasValue, type ActionRep, type DatasetType, type Eval } from '@/schema'
import { captionsFor } from './captions'
import { canon } from './diff'
import { wilson, type ModelView } from './derive'
import type { DatasetInfo, PageData, Peer, ProtocolPanel, RelNode, SourceInfo } from './page-types'
import type { SiteData } from './site'

const RAMP: Record<DatasetType, number> = {
  'robot-teleop': 1,
  'robot-autonomous': 1,
  sim: 2,
  generated: 3,
  'human-video-egocentric': 4,
  'human-video-other': 4,
  'web-video': 5,
  'web-vl': 6,
  'web-text': 6,
}

export const CONCEPT_FOR_REP: Partial<Record<ActionRep, string>> = {
  'flow-matching': 'flow-matching',
  diffusion: 'flow-matching',
  'discrete-bins': 'action-tokenization',
  'compressed-tokens': 'action-tokenization',
  'vq-tokens': 'action-tokenization',
}

export function byline(authors: string[], date: string): string {
  const last = (a: string) => (a.includes(',') ? a.split(',')[0]!.trim() : (a.trim().split(/\s+/).pop() ?? a))
  const names = authors.map(last)
  const year = date.slice(0, 4)
  const who =
    names.length === 1
      ? names[0]
      : names.length <= 3
        ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
        : `${names.slice(0, 3).join(', ')} and ${names.length - 3} others`
  return `${who}, ${year}`
}

function countRefs(node: unknown, counts: Map<string, number>) {
  if (Array.isArray(node)) return node.forEach((n) => countRefs(n, counts))
  if (!node || typeof node !== 'object') return
  for (const [k, v] of Object.entries(node)) {
    if (k === 'sources' && Array.isArray(v)) for (const r of v as { id: string }[]) counts.set(r.id, (counts.get(r.id) ?? 0) + 1)
    else countRefs(v, counts)
  }
}

const evalKey = (e: Eval) => `${e.benchmark}|${e.protocol}|${e.metric}|${e.setting}|${canon(e.conditions ?? {})}`

/** One eval per model per comparability key, preferring the default checkpoint. */
function pick(evals: Eval[]): Map<string, Eval> {
  const out = new Map<string, Eval>()
  for (const e of evals) {
    if (e.value === undefined) continue
    const k = evalKey(e)
    const cur = out.get(k)
    if (!cur || (cur.variant !== undefined && e.variant === undefined)) out.set(k, e)
  }
  return out
}

export function buildPageData(site: SiteData, id: string): PageData | null {
  const m = site.models.find((x) => x.id === id)
  if (!m) return null
  const models = new Map(site.models.map((x) => [x.id, x]))

  // sources, in order of first use
  const counts = new Map<string, number>()
  countRefs(m, counts)
  const sources: SourceInfo[] = m.derived.sources.flatMap((sid, i) => {
    const s = site.sources.find((x) => x.id === sid)
    if (!s) return []
    return [{ id: s.id, n: i + 1, title: s.title, byline: byline(s.authors, s.date), venue: s.venue, url: s.url, kind: s.kind, bibtex: s.bibtex, uses: counts.get(s.id) ?? 0 }]
  })

  // datasets, embodiments, methods referenced on the page
  const datasets: Record<string, DatasetInfo> = {}
  for (const st of m.training ?? []) {
    for (const x of st.mixture) {
      const d = site.datasets.find((y) => y.id === x.dataset)
      if (d) datasets[d.id] = { id: d.id, name: d.name, types: d.types, access: d.access, ramp: Math.min(...d.types.map((t) => RAMP[t])) }
    }
  }
  const embodiments: PageData['embodiments'] = {}
  for (const e of m.embodiments?.value ?? []) {
    const x = site.embodiments.find((y) => y.id === e)
    if (x) embodiments[x.id] = { id: x.id, name: x.name, category: x.category }
  }
  const methods: PageData['methods'] = {}
  for (const mid of [...(m.architecture?.components ?? []).map((c) => c.method), ...(m.training ?? []).map((s) => s.method)]) {
    const x = mid ? site.methods.find((y) => y.id === mid) : undefined
    if (x) methods[x.id] = { id: x.id, name: x.name, concept: x.concept }
  }

  // evaluation panels: comparable protocols only
  const parentIds = new Set(m.derived.parents.map((p) => p.id))
  const mine = pick(m.evals ?? [])
  const toPeer = (x: ModelView, e: Eval): Peer => {
    const ci = e.trials && e.metric === 'success-rate' && e.value !== undefined ? wilson(e.value, e.trials) : undefined
    return {
      id: x.id,
      name: x.name,
      value: e.value!,
      lo: ci?.lo,
      hi: ci?.hi,
      self: x.id === m.id,
      parent: parentIds.has(x.id),
      color: x.derived.color,
      variant: e.variant,
      reportedBy: e.reportedBy,
      conditions: e.conditions,
    }
  }
  const protocols: ProtocolPanel[] = []
  for (const [key, e] of mine) {
    const b = site.benchmarks.find((x) => x.id === e.benchmark)
    const p = b?.protocols.find((x) => x.id === e.protocol)
    if (!b || !p || !p.comparable) continue
    const peers: Peer[] = []
    const incomparable: Peer[] = []
    for (const x of site.models) {
      for (const [k, ev] of pick(x.evals ?? [])) {
        if (ev.protocol !== e.protocol || ev.metric !== e.metric) continue
        if (k === key) peers.push(toPeer(x, ev))
        else if (x.id !== m.id) incomparable.push(toPeer(x, ev))
      }
    }
    protocols.push({
      key,
      benchmark: { id: b.id, name: b.name },
      protocol: { id: p.id, label: p.label, metric: { label: p.metric.label, unit: p.metric.unit, range: p.metric.range, higherIsBetter: p.metric.higherIsBetter } },
      setting: e.setting,
      conditions: e.conditions,
      conditionLabels: Object.fromEntries((p.conditions ?? []).map((c) => [c.key, c.label])),
      peers: peers.sort((a, b2) => a.value - b2.value),
      incomparable: incomparable.sort((a, b2) => a.value - b2.value),
    })
  }
  protocols.sort((a, b) => a.benchmark.name.localeCompare(b.benchmark.name) || a.protocol.label.localeCompare(b.protocol.label))

  // lineage neighbourhood
  const rel = (rid: string, relation: string, delta?: string): RelNode => {
    const x = models.get(rid)
    const method = site.methods.find((y) => y.id === rid)
    return { id: rid, name: x?.name ?? method?.name ?? rid, date: x?.date.value ?? method?.date.value, relation, delta, color: x?.derived.color ?? null }
  }
  const relatives = {
    parents: m.derived.parents.map((p) => rel(p.id, p.relation, p.delta)),
    children: m.derived.children.map((c) => rel(c.id, c.relation, c.delta)),
    siblings: m.derived.siblings.map((s) => rel(s, 'sibling')),
  }

  const stages = m.training ?? []
  const proportional = stages.length > 1 && stages.every((s) => hasValue(s.compute?.steps))

  return {
    model: m,
    layouts: site.layouts[m.id] ?? null,
    orgs: m.org.map((o) => ({ id: o, name: site.orgs.find((x) => x.id === o)?.name ?? o })),
    sources,
    datasets,
    embodiments,
    methods,
    protocols,
    relatives,
    captions: captionsFor(m, protocols, relatives, proportional),
    concepts: site.concepts.map((c) => c.id),
    conceptForRep: CONCEPT_FOR_REP,
  }
}
