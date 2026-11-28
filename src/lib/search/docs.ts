/**
 * Build-time: SiteData → search documents. Pure, so tests can call it without writing files.
 */
import { hasValue, type Fact, type Source } from '@/schema'
import { ACTION_FAMILY, type ModelView } from '../derive'
import { diff } from '../diff'
import { formatDate, formatNumber, formatParams } from '../format'
import { ACTION_REP_LABEL, CLASS_LABEL } from '../labels'
import type { ModelLayouts } from '../layout/types'
import type { SiteData } from '../site'
import type { FacetCatalog, FactAnswer, FactKey, ModelDoc, SearchData, SearchDoc, Thumb } from './types'

const r1 = (n: number) => Math.round(n * 10) / 10

export function thumbOf(l: ModelLayouts | undefined, W = 200, H = 72): Thumb | undefined {
  const lay = l?.right
  if (!lay) return undefined
  const k = Math.min(W / lay.width, H / lay.height)
  const w = r1(lay.width * k)
  const h = r1(lay.height * k)
  return {
    w,
    h,
    nodes: lay.nodes.map((n) => [
      r1(n.x * k),
      r1(n.y * k),
      r1(n.w * k),
      r1(n.h * k),
      n.role === 'component' ? 0 : n.role === 'input' ? 1 : 2,
      n.compound ? 1 : 0,
      n.produces ? 1 : 0,
    ]),
    edges: lay.edges.map((e) => e.points.flatMap(([x, y]) => [r1(x * k), r1(y * k)])),
  }
}

/** Compact author and year from the first source of a fact. */
const ORG_AUTHOR = /\b(Team|Intelligence|Collaboration|Lab|Laboratory|Inc|Research|Robotics|NVIDIA|Google|DeepMind|Meta|Microsoft|OpenAI)\b/

/** Organization authors stay whole. The matching source URL is stored beside this label. */
export function citeOf(f: Fact<unknown> | undefined, sources: Map<string, Source>): string | undefined {
  const ref = f?.sources[0]
  if (!ref) return undefined
  const s = sources.get(ref.id)
  if (!s) return undefined
  const first = s.authors[0] ?? ''
  const who = ORG_AUTHOR.test(first)
    ? first
    : s.authors.length > 1
      ? `${first.split(' ').at(-1) ?? first} et al.`
      : (first.split(' ').at(-1) ?? first)
  return `${who} ${s.date.slice(0, 4)}`
}

function answer<T>(f: Fact<T> | undefined, sources: Map<string, Source>, show: (v: T) => string | undefined): FactAnswer {
  if (!f) return { text: 'not recorded', status: 'absent' }
  if (f.status === 'undisclosed') return { text: 'not disclosed', status: 'undisclosed' }
  if (f.status === 'not-applicable') return { text: 'does not apply', status: 'not-applicable' }
  const text = f.value === undefined ? undefined : show(f.value)
  return {
    text: (text ?? 'not disclosed') + (f.status === 'derived' && text && !text.endsWith('◦') ? ' ◦' : ''),
    status: f.status,
    source: f.status === 'derived' ? undefined : citeOf(f, sources),
    sourceUrl: f.status === 'derived' ? undefined : sources.get(f.sources[0]?.id ?? '')?.url,
    formula: f.formula,
  }
}

function modelDoc(m: ModelView, site: SiteData, sources: Map<string, Source>): ModelDoc {
  const orgName = (id: string) => site.orgs.find((o) => o.id === id)?.name ?? id
  const rep = m.facets.actionRep?.value
  const stageReps = (m.training ?? []).flatMap((s) => (s.actionRep ? [s.actionRep] : []))
  const reps = [...new Set([...(rep ? [rep.primary, ...rep.also] : []), ...stageReps])]
  const comps = m.architecture?.components ?? []
  const methods = [
    ...new Set([
      ...comps.flatMap((c) => (c.method ? [c.method] : [])),
      ...(m.training ?? []).flatMap((s) => (s.method ? [s.method] : [])),
      ...site.methods.filter((x) => x.appliedTo.some((a) => a.model === m.id)).map((x) => x.id),
    ]),
  ]
  const datasets = [...new Set((m.training ?? []).flatMap((s) => s.mixture.map((x) => x.dataset)))]
  const evals = m.evals ?? []
  const lineage = site.lineages.find((l) => l.spine.includes(m.id))
  const spark = lineage
    ? {
        ids: lineage.spine,
        names: lineage.spine.map((id) => site.models.find((x) => x.id === id)?.name ?? id),
        dates: lineage.spine.map((id) => site.models.find((x) => x.id === id)?.date.value ?? ''),
        index: lineage.spine.indexOf(m.id),
      }
    : undefined
  const total = m.derived.totalParams
  const systems = m.architecture?.systems ?? []
  const control = m.facets.control?.value
  const facts: Record<FactKey, FactAnswer> = {
    params: answer(total, sources, () => formatParams(total)),
    chunk: answer(m.inference?.chunk, sources, (v) => `${v} ${v === 1 ? 'action' : 'actions'}`),
    controlHz:
      systems.length >= 2 && systems.every((s) => hasValue(s.rateHz))
        ? {
            text: systems.map((s) => `${s.label.split(':')[0]} ${s.rateHz.value} Hz`).join(', '),
            status: 'reported',
            source: citeOf(systems[0]!.rateHz, sources),
            sourceUrl: sources.get(systems[0]!.rateHz.sources[0]?.id ?? '')?.url,
          }
        : answer(m.inference?.controlHz, sources, () => formatNumber(m.inference?.controlHz, 'Hz')),
    backbone: answer(m.facets.backbone, sources, (v) => v.name ?? v.family),
    released: answer(m.date, sources, (v) => formatDate(v)),
    denoiseSteps: answer(m.inference?.denoiseSteps, sources, (v) => `${v} steps`),
    actionHead: answer(m.facets.actionRep, sources, (v) => ACTION_REP_LABEL[v.primary]),
    license: answer(m.links.license, sources, (v) => v),
  }
  const paperSource =
    site.sources.find((s) => m.links.paper && (s.url === m.links.paper || (s.arxiv && m.links.paper.includes(s.arxiv)))) ??
    m.derived.sources.map((id) => sources.get(id)).find((s) => s?.kind === 'paper')
  const date = m.date.value
  return {
    key: `model:${m.id}`,
    id: m.id,
    type: 'model',
    name: m.name,
    url: `/m/${m.id}/`,
    aliases: m.aliases,
    sub: m.org.map(orgName).join(', '),
    summary: m.summary,
    orgIds: m.org,
    orgNames: m.org.map(orgName),
    date,
    tier: m.tier,
    params: hasValue(total) ? total.value : undefined,
    paramsText: formatParams(total),
    paramsStatus: total.status,
    actionRep: rep?.primary,
    reps,
    family: rep ? ACTION_FAMILY[rep.primary] : undefined,
    cls: m.facets.class.primary,
    clsAlso: m.facets.class.also,
    control,
    systems: systems.length,
    backboneFamily: m.facets.backbone?.value?.family,
    backboneName: m.facets.backbone?.value?.name,
    openness: m.derived.openness,
    opennessLevel: m.derived.opennessLevel,
    embodiment: m.derived.embodimentCategories,
    stages: m.derived.stages,
    lineage: lineage?.id,
    benchmarks: [...new Set(evals.map((e) => e.benchmark))],
    protocols: [...new Set(evals.map((e) => e.protocol))],
    methods,
    datasets,
    facts,
    thumb: thumbOf(site.layouts[m.id]),
    spark,
    bibtex: paperSource?.bibtex,
  }
}

const DATASET_TYPE_LABEL: Record<string, string> = {
  'robot-teleop': 'robot teleoperation',
  'robot-autonomous': 'autonomous robot data',
  sim: 'simulation',
  generated: 'generated',
  'human-video-egocentric': 'egocentric human video',
  'human-video-other': 'human video',
  'web-video': 'web video',
  'web-vl': 'web vision-language',
  'web-text': 'web text',
}

export function buildFacets(site: SiteData): FacetCatalog {
  const models = site.models
  const used = <T>(xs: T[]) => [...new Set(xs)]
  const headAliases: Record<string, string[]> = {
    'flow-matching': ['flow', 'flow matching', 'fm'],
    diffusion: ['diffusion', 'ddpm', 'diffusion head'],
    'discrete-bins': ['bins', 'binned', 'binning', 'bin tokens', 'binned tokens'],
    'compressed-tokens': ['fast tokens', 'compressed', 'dct'],
    'vq-tokens': ['vq', 'vector quantized'],
    'continuous-regression': ['regression', 'l1', 'l2'],
    'joint-video-action': ['joint video', 'video action', 'world action'],
    'video-then-idm': ['idm', 'inverse dynamics', 'video plan'],
    'latent-actions': ['latent', 'latent actions'],
    'discrete-diffusion': ['discrete diffusion', 'masked tokens'],
  }
  const classAliases: Record<string, string[]> = {
    vla: ['vla', 'vlas', 'vision language action'],
    wam: ['wam', 'wams', 'world action model', 'world action models'],
    'generalist-policy': ['generalist', 'generalist policy', 'lbm'],
    'latent-action': ['latent action model'],
    'hierarchical-system': ['hierarchical system', 'hierarchical'],
    'world-model-adjacent': ['world model', 'world models', 'adjacent'],
  }
  return {
    org: site.orgs
      .filter((o) => models.some((m) => m.org.includes(o.id)))
      .map((o) => ({ value: o.id, label: o.name, aliases: [...o.aliases, ...(o.short ? [o.short] : [])] })),
    class: used(models.flatMap((m) => [m.facets.class.primary, ...m.facets.class.also])).map((c) => ({
      value: c,
      label: CLASS_LABEL[c],
      aliases: classAliases[c] ?? [],
    })),
    head: Object.keys(ACTION_REP_LABEL).map((r) => ({
      value: r,
      label: ACTION_REP_LABEL[r as keyof typeof ACTION_REP_LABEL],
      aliases: headAliases[r] ?? [],
    })),
    backbone: [
      ...used(models.flatMap((m) => (m.facets.backbone?.value ? [m.facets.backbone.value.family] : []))).map((f) => ({
        value: f,
        label: f === 'vlm' ? 'VLM' : f.replace(/-/g, ' '),
        aliases: f === 'video-generation' ? ['video model', 'video'] : [],
      })),
      ...used(models.flatMap((m) => (m.facets.backbone?.value?.name ? [m.facets.backbone.value.name] : []))).map((n) => ({
        value: n.toLowerCase().replace(/[^a-z0-9.]+/g, '-'),
        label: n,
        aliases: [],
      })),
    ],
    open: [
      { value: 'weights', label: 'open weights', aliases: ['open weights', 'weights', 'open-weight'] },
      { value: 'code', label: 'open code', aliases: ['code', 'open code', 'open source'] },
      { value: 'data', label: 'open data', aliases: ['open data'] },
      { value: 'paper', label: 'paper only', aliases: ['paper only', 'paper-only'] },
      { value: 'blog', label: 'blog only', aliases: ['blog only', 'blog-only'] },
      { value: 'closed', label: 'closed', aliases: ['closed'] },
    ],
    bench: site.benchmarks.flatMap((b) => [
      { value: b.id, label: b.name, aliases: b.aliases },
      ...b.protocols.map((p) => ({ value: p.id, label: `${b.name}, ${p.label}`, aliases: [] })),
    ]),
    control: [
      { value: 'single-system', label: 'single system', aliases: ['single system'] },
      { value: 'dual-system', label: 'dual-system', aliases: ['dual', 'dual system', 'two system', 'system 1', 'system 2'] },
      { value: 'multi-system', label: 'multi-system', aliases: ['multi system', 'multi-rate'] },
      { value: 'hierarchical-language', label: 'hierarchical, via language', aliases: ['hierarchical language'] },
    ],
    embodiment: [
      { value: 'single-arm', label: 'single arm', aliases: ['single arm', 'arm'] },
      { value: 'bimanual', label: 'bimanual', aliases: ['bimanual', 'two arm', 'dual arm'] },
      { value: 'mobile-manipulator', label: 'mobile manipulator', aliases: ['mobile', 'mobile manipulator'] },
      { value: 'humanoid', label: 'humanoid', aliases: ['humanoid', 'humanoids'] },
      { value: 'multi-embodiment', label: 'multi-embodiment', aliases: ['cross embodiment', 'cross-embodiment', 'multi embodiment'] },
    ],
    lineage: site.lineages.map((l) => ({ value: l.id, label: l.label, aliases: [l.name] })),
    tier: [
      { value: 'A', label: 'tier A', aliases: [] },
      { value: 'B', label: 'tier B', aliases: [] },
      { value: 'C', label: 'tier C', aliases: [] },
    ],
  }
}

export function buildSearchData(site: SiteData): SearchData {
  const sources = new Map(site.sources.map((s) => [s.id, s]))
  const docs: SearchDoc[] = site.models.map((m) => modelDoc(m, site, sources))
  for (const foundation of site.foundations.filter(f => f.historical)) {
    const url = foundation.links.paper ?? foundation.links.project
    if (url) docs.push({ key: `foundation:${foundation.id}`, id: foundation.id, type: 'foundation', name: foundation.name, aliases: foundation.aliases, summary: foundation.summary, sub: `Historical work · ${foundation.date.value ?? 'date not documented'}`, url })
  }
  const modelsIn = (pred: (m: ModelView) => boolean) => site.models.filter(pred).length

  for (const l of site.lineages) {
    const members = l.spine.map((id) => site.models.find((m) => m.id === id)?.name ?? id)
    docs.push({
      key: `lineage:${l.id}`,
      id: l.id,
      type: 'lineage',
      name: l.label,
      url: `/evolve/${l.id}/`,
      aliases: [l.name, `${l.name} lineage`, `${l.name} models`],
      sub: members.join(', '),
      summary: `${l.spine.length} ${l.spine.length === 1 ? 'generation' : 'generations'} so far: ${members.join(', ')}.`,
    })
  }
  for (const c of site.concepts) {
    docs.push({
      key: `concept:${c.id}`,
      id: c.id,
      type: 'concept',
      name: c.name,
      url: `/c/${c.id}/`,
      aliases: c.aliases,
      sub: 'Concept',
      summary: c.definition,
    })
  }
  for (const x of site.methods) {
    docs.push({
      key: `method:${x.id}`,
      id: x.id,
      type: 'method',
      name: x.name,
      url: `/c/${x.id}/`,
      aliases: x.aliases,
      sub: x.org.map((o) => site.orgs.find((g) => g.id === o)?.name ?? o).join(', '),
      summary: x.summary,
    })
  }
  for (const d of site.datasets) {
    const n = modelsIn((m) => (m.training ?? []).some((s) => s.mixture.some((x) => x.dataset === d.id)))
    docs.push({
      key: `dataset:${d.id}`,
      id: d.id,
      type: 'dataset',
      name: d.name,
      url: `/d/${d.id}/`,
      aliases: d.aliases,
      sub: d.types.map((t) => DATASET_TYPE_LABEL[t] ?? t).join(', '),
      summary: `${d.summary}${n ? ` Used by ${n} catalogued ${n === 1 ? 'model' : 'models'}.` : ''}`,
    })
  }
  for (const b of site.benchmarks) {
    docs.push({
      key: `benchmark:${b.id}`,
      id: b.id,
      type: 'benchmark',
      name: b.name,
      url: `/explore/?p=${encodeURIComponent(b.protocols[0]?.id ?? b.id)}#frontier`,
      aliases: b.aliases,
      sub: `${b.protocols.length} ${b.protocols.length === 1 ? 'protocol' : 'protocols'}`,
      summary: b.summary,
    })
    for (const p of b.protocols) {
      docs.push({
        key: `protocol:${p.id}`,
        id: p.id,
        type: 'protocol',
        name: `${b.name}, ${p.label}`,
        url: `/explore/?p=${encodeURIComponent(p.id)}#frontier`,
        aliases: [],
        sub: p.metric.label,
        summary: p.definition,
      })
    }
  }
  for (const o of site.orgs) {
    const n = modelsIn((m) => m.org.includes(o.id))
    if (!n) continue
    docs.push({
      key: `org:${o.id}`,
      id: o.id,
      type: 'org',
      name: o.name,
      url: `/?org=${o.id}`,
      aliases: [...o.aliases, ...(o.short ? [o.short] : [])],
      sub: `${n} ${n === 1 ? 'model' : 'models'}`,
      summary: `${o.name}: ${n} catalogued ${n === 1 ? 'model' : 'models'}.`,
    })
  }

  // Compare previews: top three diff items for every pair, older → newer.
  const compare: Record<string, string[]> = {}
  const names = new Map<string, string>([
    ...site.datasets.map((d) => [d.id, d.name] as const),
    ...site.benchmarks.flatMap((bm) => bm.protocols.map((p) => [p.id, `${bm.name}, ${p.label}`] as const)),
  ])
  const sorted = [...site.models].sort((a, b) => (a.date.value ?? '').localeCompare(b.date.value ?? ''))
  for (let i = 0; i < sorted.length; i++) {
    for (let j = i + 1; j < sorted.length; j++) {
      const a = sorted[i]!
      const b = sorted[j]!
      const d = diff(a, b, { name: (id) => names.get(id) ?? id })
      compare[`${a.id}|${b.id}`] = d.summary.slice(0, 3).map((s) => s.text)
    }
  }

  return { generatedAt: new Date().toISOString(), docs, compare, facets: buildFacets(site) }
}

