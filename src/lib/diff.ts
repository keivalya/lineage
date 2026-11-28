/**
 * diff(a, b): what changed from model a to model b (PLAN §4.3).
 * Pure and deterministic. Components and stages match by id only; the engine never guesses.
 * Powers the evolve morph, lineage edge labels and compare mode.
 */
import {
  INFERENCE_KEYS,
  type Component,
  type Edge,
  type Eval,
  type Fact,
  type Model,
  type Stage,
  type System,
} from '@/schema'
import { ACTION_REP_LABEL, CLASS_LABEL, STAGE_LABEL, controlLabel } from './labels'

export type ChangeKind = 'changed' | 'disclosed' | 'withdrawn'
export interface Change {
  path: string
  before?: unknown
  after?: unknown
  kind: ChangeKind
}

export interface EvalDelta {
  benchmark: string
  protocol: string
  metric: string
  setting: string
  conditions?: Record<string, string>
  before: number
  after: number
  delta: number
  reportedByDiffers: boolean
}

export type DeltaKind =
  | 'class-change'
  | 'backbone-swap'
  | 'action-rep-change'
  | 'control-change'
  | 'component-added'
  | 'component-removed'
  | 'component-resized'
  | 'stage-added'
  | 'stage-removed'
  | 'objective-change'
  | 'memory-added'
  | 'reasoning-added'
  | 'data-added'
  | 'data-removed'
  | 'chunk-change'
  | 'rate-change'
  | 'denoise-change'
  | 'async-change'
  | 'eval-delta'

export interface DeltaItem {
  kind: DeltaKind
  text: string
  weight: number
  paths: string[]
}

export interface StageChange {
  id: string
  changes: Change[]
  mixture: { added: string[]; removed: string[]; changed: Change[] }
}

export interface ModelDiff {
  from: string
  to: string
  facets: Change[]
  components: { added: Component[]; removed: Component[]; changed: { id: string; changes: Change[] }[]; same: string[] }
  edges: { added: Edge[]; removed: Edge[] }
  systems: { added: System[]; removed: System[]; changed: { id: string; changes: Change[] }[] }
  totalParams: Change | null
  io: Change[]
  inference: Change[]
  stages: { added: Stage[]; removed: Stage[]; changed: StageChange[] }
  evals: EvalDelta[]
  summary: DeltaItem[]
}

export interface DiffOptions {
  /** Display name for a dataset, protocol or other id. Defaults to the id. */
  name?: (id: string) => string
}

export const DELTA_WEIGHT: Record<DeltaKind, number> = {
  'class-change': 100,
  'backbone-swap': 95,
  'action-rep-change': 90,
  'control-change': 85,
  'component-added': 70,
  'component-removed': 70,
  'stage-added': 60,
  'stage-removed': 60,
  'memory-added': 55,
  'reasoning-added': 55,
  'objective-change': 50,
  'component-resized': 45,
  'data-added': 40,
  'data-removed': 40,
  'chunk-change': 35,
  'rate-change': 33,
  'denoise-change': 30,
  'async-change': 30,
  'eval-delta': 20,
}

// ── value comparison ────────────────────────────────────────────────
const NA = 'not-applicable'

/** Canonical JSON: object keys sorted, arrays of primitives sorted (order doesn't carry meaning in this schema). */
export function canon(x: unknown): string {
  const norm = (v: unknown): unknown => {
    if (Array.isArray(v)) {
      const items = v.map(norm)
      return items.every((i) => typeof i !== 'object' || i === null) ? [...items].sort() : items
    }
    if (v !== null && typeof v === 'object') {
      return Object.fromEntries(
        Object.keys(v)
          .filter((k) => (v as Record<string, unknown>)[k] !== undefined)
          .sort()
          .map((k) => [k, norm((v as Record<string, unknown>)[k])]),
      )
    }
    return v
  }
  return JSON.stringify(norm(x))
}
const same = (a: unknown, b: unknown) => canon(a) === canon(b)

type FactState = 'value' | 'na' | 'unknown'
const stateOf = (f: Fact<unknown> | undefined): FactState =>
  f === undefined || f.status === 'undisclosed'
    ? 'unknown'
    : f.status === 'not-applicable'
      ? 'na'
      : f.value === undefined
        ? 'unknown'
        : 'value'

/** Compare two facts. Disclosure-only changes are kept apart from real changes. */
export function compareFact(path: string, a: Fact<unknown> | undefined, b: Fact<unknown> | undefined): Change | null {
  const sa = stateOf(a)
  const sb = stateOf(b)
  if (sa === 'unknown' && sb === 'unknown') return null
  const val = (f: Fact<unknown> | undefined, s: FactState) => (s === 'na' ? NA : f?.value)
  if (sa === 'unknown') return { path, after: val(b, sb), kind: 'disclosed' }
  if (sb === 'unknown') return { path, before: val(a, sa), kind: 'withdrawn' }
  const va = val(a, sa)
  const vb = val(b, sb)
  return same(va, vb) ? null : { path, before: va, after: vb, kind: 'changed' }
}

const plain = (path: string, a: unknown, b: unknown): Change | null =>
  same(a, b) ? null : { path, before: a, after: b, kind: 'changed' }

const compact = <T>(xs: (T | null)[]): T[] => xs.filter((x): x is T => x !== null)

// ── parts ───────────────────────────────────────────────────────────
function diffComponents(a: Model, b: Model): ModelDiff['components'] {
  const ac = a.architecture?.components ?? []
  const bc = b.architecture?.components ?? []
  const bIds = new Set(bc.map((c) => c.id))
  const aIds = new Set(ac.map((c) => c.id))
  const changed: { id: string; changes: Change[] }[] = []
  const unchanged: string[] = []
  for (const ca of ac) {
    const cb = bc.find((c) => c.id === ca.id)
    if (!cb) continue
    const p = `architecture.components.${ca.id}`
    const changes = compact([
      plain(`${p}.kind`, ca.kind, cb.kind),
      plain(`${p}.label`, ca.label, cb.label),
      plain(`${p}.parent`, ca.parent, cb.parent),
      plain(`${p}.method`, ca.method, cb.method),
      plain(`${p}.produces`, ca.produces, cb.produces),
      compareFact(`${p}.params`, ca.params, cb.params),
      compareFact(`${p}.initFrom`, ca.initFrom, cb.initFrom),
    ])
    if (changes.length) changed.push({ id: ca.id, changes })
    else unchanged.push(ca.id)
  }
  return {
    added: bc.filter((c) => !aIds.has(c.id)),
    removed: ac.filter((c) => !bIds.has(c.id)),
    changed,
    same: unchanged,
  }
}

export const edgeKey = (e: Edge) => `${e.from}>${e.to}:${e.carries}`

function diffEdges(a: Model, b: Model): ModelDiff['edges'] {
  const ae = a.architecture?.edges ?? []
  const be = b.architecture?.edges ?? []
  const ak = new Set(ae.map(edgeKey))
  const bk = new Set(be.map(edgeKey))
  return { added: be.filter((e) => !ak.has(edgeKey(e))), removed: ae.filter((e) => !bk.has(edgeKey(e))) }
}

function diffSystems(a: Model, b: Model): ModelDiff['systems'] {
  const as = a.architecture?.systems ?? []
  const bs = b.architecture?.systems ?? []
  const changed: { id: string; changes: Change[] }[] = []
  for (const sa of as) {
    const sb = bs.find((s) => s.id === sa.id)
    if (!sb) continue
    const p = `architecture.systems.${sa.id}`
    const changes = compact([
      plain(`${p}.label`, sa.label, sb.label),
      plain(`${p}.components`, sa.components, sb.components),
      compareFact(`${p}.rateHz`, sa.rateHz, sb.rateHz),
    ])
    if (changes.length) changed.push({ id: sa.id, changes })
  }
  return {
    added: bs.filter((s) => !as.some((x) => x.id === s.id)),
    removed: as.filter((s) => !bs.some((x) => x.id === s.id)),
    changed,
  }
}

function diffIo(a: Model, b: Model): Change[] {
  const out: Change[] = []
  const ai = a.io?.inputs ?? []
  const bi = b.io?.inputs ?? []
  for (const mod of new Set([...ai, ...bi].map((i) => i.modality))) {
    const x = ai.find((i) => i.modality === mod)
    const y = bi.find((i) => i.modality === mod)
    const p = `io.inputs.${mod}`
    if (!x || !y) {
      out.push({ path: p, before: x, after: y, kind: 'changed' })
      continue
    }
    out.push(
      ...compact([
        compareFact(`${p}.count`, x.count, y.count),
        compareFact(`${p}.resolution`, x.resolution, y.resolution),
        plain(`${p}.placement`, x.placement, y.placement),
      ]),
    )
  }
  const ao = a.io?.outputs ?? []
  const bo = b.io?.outputs ?? []
  for (const kind of new Set([...ao, ...bo].map((o) => o.kind))) {
    const x = ao.find((o) => o.kind === kind)
    const y = bo.find((o) => o.kind === kind)
    const p = `io.outputs.${kind}`
    if (!x || !y) {
      out.push({ path: p, before: x, after: y, kind: 'changed' })
      continue
    }
    out.push(
      ...compact([
        compareFact(`${p}.dims`, x.dims, y.dims),
        compareFact(`${p}.horizon`, x.horizon, y.horizon),
        compareFact(`${p}.space`, x.space, y.space),
      ]),
    )
  }
  return out
}

function diffStages(a: Model, b: Model): ModelDiff['stages'] {
  const as = a.training ?? []
  const bs = b.training ?? []
  const changed: StageChange[] = []
  for (const sa of as) {
    const sb = bs.find((s) => s.id === sa.id)
    if (!sb) continue
    const p = `training.${sa.id}`
    const changes = compact([
      plain(`${p}.kind`, sa.kind, sb.kind),
      plain(`${p}.label`, sa.label, sb.label),
      plain(`${p}.disclosure`, sa.disclosure, sb.disclosure),
      compareFact(`${p}.objective`, sa.objective, sb.objective),
      plain(`${p}.objectiveKinds`, sa.objectiveKinds, sb.objectiveKinds),
      plain(`${p}.actionRep`, sa.actionRep, sb.actionRep),
      plain(`${p}.startsFrom`, sa.startsFrom, sb.startsFrom),
      plain(`${p}.trainable`, sa.trainable, sb.trainable),
      plain(`${p}.frozen`, sa.frozen, sb.frozen),
      plain(`${p}.method`, sa.method, sb.method),
      plain(`${p}.rl`, sa.rl, sb.rl),
      ...(['hardware', 'gpuHours', 'steps', 'batch', 'tokens'] as const).map((k) =>
        compareFact(`${p}.compute.${k}`, sa.compute?.[k], sb.compute?.[k]),
      ),
    ])
    const am = sa.mixture
    const bm = sb.mixture
    const mixture = {
      added: bm.filter((x) => !am.some((y) => y.dataset === x.dataset)).map((x) => x.dataset),
      removed: am.filter((x) => !bm.some((y) => y.dataset === x.dataset)).map((x) => x.dataset),
      changed: am.flatMap((x) => {
        const y = bm.find((z) => z.dataset === x.dataset)
        if (!y) return []
        const q = `${p}.mixture.${x.dataset}`
        return compact([compareFact(`${q}.share`, x.share, y.share), compareFact(`${q}.amount`, x.amount, y.amount)])
      }),
    }
    if (changes.length || mixture.added.length || mixture.removed.length || mixture.changed.length) {
      changed.push({ id: sa.id, changes, mixture })
    }
  }
  return {
    added: bs.filter((s) => !as.some((x) => x.id === s.id)),
    removed: as.filter((s) => !bs.some((x) => x.id === s.id)),
    changed,
  }
}

const evalKey = (e: Eval) => `${e.benchmark}|${e.protocol}|${e.metric}|${e.setting}|${canon(e.conditions ?? {})}`

/** Prefer the default checkpoint (no variant) for each comparability key. */
function pickEvals(evals: Eval[]): Map<string, Eval> {
  const out = new Map<string, Eval>()
  for (const e of evals) {
    if (e.value === undefined) continue
    const k = evalKey(e)
    const cur = out.get(k)
    if (!cur || (cur.variant !== undefined && e.variant === undefined)) out.set(k, e)
  }
  return out
}

function diffEvals(a: Model, b: Model): EvalDelta[] {
  const ea = pickEvals(a.evals ?? [])
  const eb = pickEvals(b.evals ?? [])
  const out: EvalDelta[] = []
  for (const [k, x] of ea) {
    const y = eb.get(k)
    if (!y || x.value === undefined || y.value === undefined) continue
    out.push({
      benchmark: x.benchmark,
      protocol: x.protocol,
      metric: x.metric,
      setting: x.setting,
      ...(x.conditions ? { conditions: x.conditions } : {}),
      before: x.value,
      after: y.value,
      delta: Math.round((y.value - x.value) * 1e6) / 1e6,
      reportedByDiffers: x.reportedBy !== y.reportedBy,
    })
  }
  return out.sort((p, q) => p.protocol.localeCompare(q.protocol))
}

function diffFacets(a: Model, b: Model): Change[] {
  const fa = a.facets
  const fb = b.facets
  return compact([
    plain('facets.class', fa.class, fb.class),
    compareFact('facets.actionRep', fa.actionRep, fb.actionRep),
    compareFact('facets.wamPattern', fa.wamPattern, fb.wamPattern),
    compareFact('facets.backbone', fa.backbone, fb.backbone),
    compareFact('facets.control', fa.control, fb.control),
    compareFact('facets.reasoning', fa.reasoning, fb.reasoning),
    compareFact('facets.memory', fa.memory, fb.memory),
    compareFact('facets.adjacentRole', fa.adjacentRole, fb.adjacentRole),
  ])
}

// ── summary ─────────────────────────────────────────────────────────
export function formatCount(n: number): string {
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k']]
  for (const [v, s] of units) {
    if (Math.abs(n) >= v) return `${Number((n / v).toPrecision(3))}${s}`
  }
  return String(Number(n.toPrecision(3)))
}

const show = (v: unknown): string => (v === NA ? 'none' : v === undefined ? 'none' : typeof v === 'string' ? v : canon(v))

function summarize(a: Model, b: Model, d: Omit<ModelDiff, 'summary'>, name: (id: string) => string): DeltaItem[] {
  const items: DeltaItem[] = []
  const add = (kind: DeltaKind, text: string, paths: string[]) => items.push({ kind, text, weight: DELTA_WEIGHT[kind], paths })

  if (a.facets.class.primary !== b.facets.class.primary) {
    add('class-change', `Class: ${CLASS_LABEL[a.facets.class.primary]} → ${CLASS_LABEL[b.facets.class.primary]}`, ['facets.class'])
  }
  const bbA = a.facets.backbone?.value
  const bbB = b.facets.backbone?.value
  if (bbA && bbB && (bbA.family !== bbB.family || bbA.name !== bbB.name)) {
    add('backbone-swap', `Backbone: ${bbA.name ?? bbA.family} → ${bbB.name ?? bbB.family}`, ['facets.backbone'])
  }
  const repA = a.facets.actionRep?.value?.primary
  const repB = b.facets.actionRep?.value?.primary
  if (repA && repB && repA !== repB) {
    add('action-rep-change', `Action head: ${ACTION_REP_LABEL[repA]} → ${ACTION_REP_LABEL[repB]}`, ['facets.actionRep'])
  }
  const cA = a.facets.control?.value
  const cB = b.facets.control?.value
  const nA = a.architecture?.systems.length ?? 0
  const nB = b.architecture?.systems.length ?? 0
  if (cA && cB && (cA !== cB || (cA === 'multi-system' && nA !== nB))) {
    add('control-change', `Control: ${controlLabel(cA, nA)} → ${controlLabel(cB, nB)}`, ['facets.control'])
  }
  for (const c of d.components.added) add('component-added', `Adds ${c.label}`, [`architecture.components.${c.id}`])
  for (const c of d.components.removed) add('component-removed', `Drops ${c.label}`, [`architecture.components.${c.id}`])
  for (const c of d.components.changed) {
    const p = c.changes.find((x) => x.path.endsWith('.params') && x.kind === 'changed')
    if (p && typeof p.before === 'number' && typeof p.after === 'number') {
      const label = b.architecture?.components.find((x) => x.id === c.id)?.label ?? c.id
      add('component-resized', `${label}: ${formatCount(p.before)} → ${formatCount(p.after)} params`, [p.path])
    }
  }
  for (const s of d.stages.added) add('stage-added', `Adds a ${s.label ?? STAGE_LABEL[s.kind]} stage`, [`training.${s.id}`])
  for (const s of d.stages.removed) add('stage-removed', `Drops the ${s.label ?? STAGE_LABEL[s.kind]} stage`, [`training.${s.id}`])
  for (const s of d.stages.changed) {
    const o = s.changes.find((x) => x.path.endsWith('.objectiveKinds'))
    if (o) {
      const fmt = (v: unknown) => (Array.isArray(v) ? v.join(', ') : show(v))
      add('objective-change', `${STAGE_LABEL[b.training!.find((x) => x.id === s.id)!.kind]} objective: ${fmt(o.before)} → ${fmt(o.after)}`, [o.path])
    }
  }
  const gained = (x?: string[], y?: string[]) => (y ?? []).filter((v) => !(x ?? []).includes(v))
  const mem = gained(a.facets.memory?.value, b.facets.memory?.value)
  if (mem.length) add('memory-added', `Adds memory: ${mem.join(', ')}`, ['facets.memory'])
  const rea = gained(a.facets.reasoning?.value, b.facets.reasoning?.value)
  if (rea.length) add('reasoning-added', `Adds reasoning: ${rea.join(', ')}`, ['facets.reasoning'])

  const datasetsOf = (m: Model) => new Set((m.training ?? []).flatMap((s) => s.mixture.map((x) => x.dataset)))
  const dA = datasetsOf(a)
  const dB = datasetsOf(b)
  for (const x of [...dB].filter((x) => !dA.has(x)).sort()) add('data-added', `Adds data: ${name(x)}`, [`datasets.${x}`])
  for (const x of [...dA].filter((x) => !dB.has(x)).sort()) add('data-removed', `Drops data: ${name(x)}`, [`datasets.${x}`])

  for (const c of d.inference) {
    if (c.kind !== 'changed') continue
    if (c.path === 'inference.chunk') add('chunk-change', `Chunk: ${show(c.before)} → ${show(c.after)} actions`, [c.path])
    if (c.path === 'inference.controlHz') add('rate-change', `Control rate: ${show(c.before)} → ${show(c.after)} Hz`, [c.path])
    if (c.path === 'inference.denoiseSteps') add('denoise-change', `Denoising steps: ${show(c.before)} → ${show(c.after)}`, [c.path])
    if (c.path === 'inference.async' && c.after === true) add('async-change', 'Inference becomes asynchronous', [c.path])
    if (c.path === 'inference.async' && c.after === false) add('async-change', 'Inference becomes synchronous', [c.path])
  }
  for (const s of d.systems.changed) {
    const r = s.changes.find((x) => x.path.endsWith('.rateHz') && x.kind === 'changed')
    if (r) add('rate-change', `${s.id} rate: ${show(r.before)} → ${show(r.after)} Hz`, [r.path])
  }
  for (const e of d.evals) {
    const sign = e.delta > 0 ? '+' : ''
    add('eval-delta', `${name(e.protocol)}: ${e.before} → ${e.after} (${sign}${e.delta})`, [`evals.${e.protocol}`])
  }
  // Stable: weight, then insertion order.
  return items.map((it, i) => ({ it, i })).sort((x, y) => y.it.weight - x.it.weight || x.i - y.i).map((x) => x.it)
}

// ── public ──────────────────────────────────────────────────────────
export function diff(a: Model, b: Model, opts: DiffOptions = {}): ModelDiff {
  const name = opts.name ?? ((id: string) => id)
  const totalA = 'derived' in a ? (a as Model & { derived: { totalParams: Fact<number> } }).derived.totalParams : a.architecture?.totalParams
  const totalB = 'derived' in b ? (b as Model & { derived: { totalParams: Fact<number> } }).derived.totalParams : b.architecture?.totalParams
  const parts: Omit<ModelDiff, 'summary'> = {
    from: a.id,
    to: b.id,
    facets: diffFacets(a, b),
    components: diffComponents(a, b),
    edges: diffEdges(a, b),
    systems: diffSystems(a, b),
    totalParams: compareFact('architecture.totalParams', totalA, totalB),
    io: diffIo(a, b),
    inference: compact(INFERENCE_KEYS.map((k) => compareFact(`inference.${k}`, a.inference?.[k], b.inference?.[k]))),
    stages: diffStages(a, b),
    evals: diffEvals(a, b),
  }
  return { ...parts, summary: summarize(a, b, parts, name) }
}
