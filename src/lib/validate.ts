/**
 * Catalog validation (PLAN §4.2). Pure: takes raw entries, returns parsed entities and issues.
 * Errors fail `pnpm validate`; warnings are reported but don't.
 */
import path from 'node:path'
import type { z } from 'zod'
import {
  Annotation,
  Benchmark,
  Capability,
  ChangelogEntry,
  Concept,
  Dataset,
  Embodiment,
  Foundation,
  Lane,
  Lineage,
  Method,
  Model,
  Modality,
  Org,
  OutputKind,
  Source,
  hasValue,
  type Fact,
  type SourceRef,
} from '@/schema'
import { ENTITY_DIRS, byId, type Catalog, type EntityKind, type RawCatalog, type RawEntry } from './catalog'
import { compact } from './normalize'
import { resolvePath } from './paths'

export type Level = 'error' | 'warning'
export interface Issue {
  level: Level
  file: string
  path?: string
  message: string
}
export interface ValidateOptions {
  /** YYYY-MM-DD; facts dated after this are errors. */
  today: string
  /** Warn when lastVerified is older than this many days. */
  staleDays?: number
}
export interface ValidationResult {
  catalog: Catalog
  issues: Issue[]
}

const SCHEMAS: Record<EntityKind, z.ZodType> = {
  models: Model,
  foundations: Foundation,
  methods: Method,
  sources: Source,
  orgs: Org,
  embodiments: Embodiment,
  datasets: Dataset,
  benchmarks: Benchmark,
  concepts: Concept,
  lineages: Lineage,
  annotations: Annotation,
}

const MODALITIES = new Set<string>(Modality.options)
const OUTPUTS = new Set<string>(OutputKind.options)

// ── small helpers ───────────────────────────────────────────────────
const fmtPath = (p: readonly PropertyKey[]): string => p.map((s) => String(s)).join('.')

/** Compare ISO dates that may have month precision. Returns <0, 0, >0. */
export function compareDates(a: string, b: string): number {
  const len = Math.min(a.length, b.length)
  return a.slice(0, len).localeCompare(b.slice(0, len))
}

const daysBetween = (a: string, b: string): number => (Date.parse(b) - Date.parse(a)) / 86_400_000

/** Half a unit in the last significant digit of strings like "3.3B", "~300M", "1.2k". */
export function precisionOf(asReported: string | undefined): number {
  if (!asReported) return 0
  const m = asReported.replace(/,/g, '').match(/(\d+(?:\.(\d+))?)\s*([kKmMbBtT])?/)
  if (!m || !m[1]) return 0
  const mult = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 }[(m[3] ?? '').toLowerCase() as 'k' | 'm' | 'b' | 't'] ?? 1
  const decimals = m[2]?.length ?? 0
  if (decimals > 0) return 0.5 * 10 ** -decimals * mult
  const digits = m[1].replace(/^0+/, '')
  const trailingZeros = digits.length - digits.replace(/0+$/, '').length
  return 0.5 * 10 ** trailingZeros * mult
}

type Visit = (key: string, value: unknown, path: string) => void
function walk(node: unknown, visit: Visit, p = ''): void {
  if (Array.isArray(node)) {
    node.forEach((el, i) => walk(el, visit, p ? `${p}.${i}` : String(i)))
  } else if (node !== null && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      const next = p ? `${p}.${k}` : k
      visit(k, v, next)
      walk(v, visit, next)
    }
  }
}

const isFact = (v: unknown): v is Fact<unknown> =>
  v !== null && typeof v === 'object' && 'status' in v && 'sources' in v && Array.isArray((v as Fact<unknown>).sources)

// ── main ────────────────────────────────────────────────────────────
export function validateCatalog(raw: RawCatalog, opts: ValidateOptions): ValidationResult {
  const issues: Issue[] = []
  const err = (file: string, message: string, p?: string) => issues.push({ level: 'error', file, message, path: p })
  const warn = (file: string, message: string, p?: string) => issues.push({ level: 'warning', file, message, path: p })
  const staleDays = opts.staleDays ?? 180

  const catalog: Catalog = {
    models: [], foundations: [], methods: [], sources: [], orgs: [], embodiments: [], datasets: [], benchmarks: [],
    concepts: [], lineages: [], annotations: [], lanes: [], capabilities: [], changelog: [], files: new Map(),
  }

  // 1. Parse every file; file name must equal id.
  const kindOf = new Map<string, EntityKind>()
  for (const kind of ENTITY_DIRS) {
    for (const entry of raw.entities[kind]) {
      const res = SCHEMAS[kind].safeParse(entry.data)
      if (!res.success) {
        for (const iss of res.error.issues) err(entry.file, iss.message, fmtPath(iss.path))
        continue
      }
      const ent = res.data as { id: string }
      const base = path.basename(entry.file, '.ts')
      if (base !== ent.id) err(entry.file, `file name must equal id "${ent.id}"`)
      const prev = catalog.files.get(ent.id)
      if (prev) {
        err(entry.file, `id "${ent.id}" is already used by ${prev}`)
        continue
      }
      catalog.files.set(ent.id, entry.file)
      kindOf.set(ent.id, kind)
      ;(catalog[kind] as unknown[]).push(ent)
    }
  }
  const parseList = <T>(entry: RawEntry | null, schema: z.ZodType<T>, into: T[]) => {
    if (!entry) return
    if (!Array.isArray(entry.data)) return err(entry.file, 'default export must be an array')
    entry.data.forEach((item, i) => {
      const res = schema.safeParse(item)
      if (res.success) into.push(res.data)
      else for (const iss of res.error.issues) err(entry.file, iss.message, fmtPath([i, ...iss.path]))
    })
  }
  parseList(raw.lanes, Lane, catalog.lanes)
  parseList(raw.capabilities, Capability, catalog.capabilities)
  for (const entry of raw.changelog) parseList(entry, ChangelogEntry, catalog.changelog)

  const fileOf = (id: string) => catalog.files.get(id) ?? 'data/?'
  const listFile = (name: string) => `data/${name}.ts`
  for (const [list, name] of [[catalog.lanes, 'lanes'], [catalog.capabilities, 'capabilities']] as const) {
    const seen = new Set<string>()
    for (const x of list) {
      if (seen.has(x.id)) err(listFile(name), `duplicate id "${x.id}"`)
      seen.add(x.id)
      if (catalog.files.has(x.id)) err(listFile(name), `id "${x.id}" collides with ${catalog.files.get(x.id)}`)
    }
  }

  // 2. Alias collisions after normalization.
  const named: { id: string; kind: string; names: string[] }[] = [
    ...catalog.models.map((m) => ({ id: m.id, kind: 'models', names: [m.name, ...m.aliases] })),
    ...catalog.foundations.map((f) => ({ id: f.id, kind: 'foundations', names: [f.name, ...f.aliases] })),
    ...catalog.methods.map((m) => ({ id: m.id, kind: 'methods', names: [m.name, ...m.aliases] })),
    ...catalog.datasets.map((d) => ({ id: d.id, kind: 'datasets', names: [d.name, ...d.aliases] })),
    ...catalog.benchmarks.map((b) => ({ id: b.id, kind: 'benchmarks', names: [b.name, ...b.aliases] })),
    ...catalog.orgs.map((o) => ({ id: o.id, kind: 'orgs', names: [o.name, ...o.aliases, ...(o.short ? [o.short] : [])] })),
    ...catalog.concepts.map((c) => ({ id: c.id, kind: 'concepts', names: [c.name, ...c.aliases] })),
    ...catalog.embodiments.map((e) => ({ id: e.id, kind: 'embodiments', names: [e.name, ...e.aliases] })),
  ]
  const owner = new Map<string, { id: string; kind: string }>()
  for (const ent of named) {
    for (const n of ent.names) {
      const key = compact(n)
      if (!key) continue
      const o = owner.get(key)
      if (!o) owner.set(key, { id: ent.id, kind: ent.kind })
      else if (o.id !== ent.id) {
        const msg = `name or alias "${n}" normalizes to "${key}", already used by ${o.id}`
        if (o.kind === ent.kind) err(fileOf(ent.id), msg)
        else warn(fileOf(ent.id), `${msg} (${o.kind}); search will show both`)
      }
    }
  }

  // 3. References.
  const has = (kinds: EntityKind[], id: string) => kinds.includes(kindOf.get(id) as EntityKind)
  const ref = (file: string, kinds: EntityKind[], id: string | undefined, p: string) => {
    if (id !== undefined && !has(kinds, id)) err(file, `unknown ${kinds.join(' or ')} id "${id}"`, p)
  }
  const sourcesById = byId(catalog.sources)
  const usedSources = new Set<string>()
  const lanes = new Set(catalog.lanes.map((l) => l.id))
  const capabilities = new Set(catalog.capabilities.map((c) => c.id))
  const benchmarks = byId(catalog.benchmarks)
  const models = byId(catalog.models)

  // Every SourceRef anywhere, plus fact-level checks that need the catalog.
  const allEntities: { id: string; ent: unknown }[] = ENTITY_DIRS.flatMap((k) =>
    (catalog[k] as { id: string }[]).map((e) => ({ id: e.id, ent: e as unknown })),
  )
  const extra: { file: string; ent: unknown }[] = [
    { file: listFile('lanes'), ent: catalog.lanes },
    { file: listFile('capabilities'), ent: catalog.capabilities },
    ...catalog.changelog.map((c) => ({ file: 'data/changelog', ent: c })),
  ]
  const checkRefs = (file: string, ent: unknown) =>
    walk(ent, (key, value, p) => {
      if (key === 'sources' && Array.isArray(value)) {
        value.forEach((r: SourceRef, i) => {
          usedSources.add(r.id)
          if (!sourcesById.has(r.id)) err(file, `unknown source "${r.id}"`, `${p}.${i}`)
        })
      }
    })
  for (const { id, ent } of allEntities) checkRefs(fileOf(id), ent)
  for (const { file, ent } of extra) checkRefs(file, ent)

  for (const s of catalog.sources) {
    const f = fileOf(s.id)
    s.orgs?.forEach((o, i) => ref(f, ['orgs'], o, `orgs.${i}`))
    if (compareDates(s.date, opts.today) > 0) err(f, `date ${s.date} is in the future`, 'date')
    if (compareDates(s.accessed, s.date) < 0) err(f, 'accessed before it was published', 'accessed')
    if ((s.kind === 'blog' || s.kind === 'model-card') && !s.archive) warn(f, 'blog or model card without an archive URL', 'archive')
  }

  for (const d of catalog.datasets) {
    const f = fileOf(d.id)
    d.org?.forEach((o, i) => ref(f, ['orgs'], o, `org.${i}`))
    d.includes?.forEach((x, i) => ref(f, ['datasets'], x, `includes.${i}`))
    d.embodiments?.value?.forEach((e, i) => ref(f, ['embodiments'], e, `embodiments.value.${i}`))
  }
  for (const b of catalog.benchmarks) {
    if (b.sources.length === 0) warn(fileOf(b.id), 'benchmark has no sources yet')
    b.protocols.forEach((p, i) => {
      if (p.sources.length === 0) warn(fileOf(b.id), `protocol ${p.id} has no sources yet`, `protocols.${i}.sources`)
    })
  }
  for (const c of catalog.concepts) {
    c.related.forEach((r, i) => ref(fileOf(c.id), ['concepts', 'methods'], r, `related.${i}`))
  }
  const foundations = byId(catalog.foundations)
  for (const fnd of catalog.foundations) {
    const f = fileOf(fnd.id)
    fnd.org.forEach((o, i) => ref(f, ['orgs'], o, `org.${i}`))
    if (fnd.date.value && compareDates(fnd.date.value, opts.today) > 0) err(f, 'release date is in the future', 'date')
    if (daysBetween(fnd.lastVerified, opts.today) > staleDays) warn(f, `lastVerified is older than ${staleDays} days`)
    fnd.parents?.forEach((p, i) => {
      ref(f, ['foundations'], p.parent, `parents.${i}.parent`)
      if (p.parent === fnd.id) err(f, 'a foundation cannot be its own parent', `parents.${i}.parent`)
      const parent = foundations.get(p.parent)
      if (parent?.date.value && fnd.date.value && compareDates(fnd.date.value, parent.date.value) < 0) {
        warn(f, `dated before its parent "${p.parent}"`, `parents.${i}`)
      }
    })
  }
  const fParentsOf = new Map(catalog.foundations.map((fnd) => [fnd.id, (fnd.parents ?? []).map((p) => p.parent)]))
  const fState = new Map<string, 'visiting' | 'done'>()
  const fVisit = (id: string, trail: string[]): void => {
    if (fState.get(id) === 'done') return
    if (fState.get(id) === 'visiting') {
      err(fileOf(id), `foundation parent cycle: ${[...trail, id].join(' → ')}`)
      return
    }
    fState.set(id, 'visiting')
    for (const p of fParentsOf.get(id) ?? []) fVisit(p, [...trail, id])
    fState.set(id, 'done')
  }
  for (const fnd of catalog.foundations) fVisit(fnd.id, [])
  for (const m of catalog.methods) {
    const f = fileOf(m.id)
    m.org.forEach((o, i) => ref(f, ['orgs'], o, `org.${i}`))
    ref(f, ['concepts'], m.concept, 'concept')
    m.appliedTo.forEach((a, i) => {
      ref(f, ['models'], a.model, `appliedTo.${i}.model`)
      ref(f, ['models'], a.result, `appliedTo.${i}.result`)
      const target = models.get(a.model)
      if (a.stage && target && !target.training?.some((s) => s.id === a.stage)) {
        err(f, `model "${a.model}" has no stage "${a.stage}"`, `appliedTo.${i}.stage`)
      }
    })
  }
  for (const l of catalog.lineages) {
    const f = fileOf(l.id)
    l.orgs.forEach((o, i) => ref(f, ['orgs'], o, `orgs.${i}`))
    l.spine.forEach((s, i) => ref(f, ['models', 'methods'], s, `spine.${i}`))
    if (l.lane && !lanes.has(l.lane)) err(f, `unknown lane "${l.lane}"`, 'lane')
    const dates = l.spine.map((s) => models.get(s)?.date.value ?? catalog.methods.find((m) => m.id === s)?.date.value)
    for (let i = 1; i < dates.length; i++) {
      const a = dates[i - 1]
      const b = dates[i]
      if (a && b && compareDates(b, a) < 0) err(f, `spine is not chronological at "${l.spine[i]}"`, `spine.${i}`)
    }
  }
  for (const lane of catalog.lanes) {
    lane.orgs?.forEach((o) => ref(listFile('lanes'), ['orgs'], o, lane.id))
    lane.lineages?.forEach((x) => ref(listFile('lanes'), ['lineages'], x, lane.id))
  }
  for (const a of catalog.annotations) {
    a.anchors.forEach((x, i) => ref(fileOf(a.id), ['models', 'methods'], x, `anchors.${i}`))
    if (a.lane && !lanes.has(a.lane)) err(fileOf(a.id), `unknown lane "${a.lane}"`, 'lane')
  }
  for (const c of catalog.changelog) {
    c.ids.forEach((id) => {
      if (!catalog.files.has(id)) err('data/changelog', `changelog refers to unknown id "${id}"`)
    })
  }

  // 4. Models: references, dates, params, stages, facets, evals.
  for (const m of catalog.models) {
    const f = fileOf(m.id)
    m.org.forEach((o, i) => ref(f, ['orgs'], o, `org.${i}`))
    if (m.lane && !lanes.has(m.lane)) err(f, `unknown lane "${m.lane}"`, 'lane')
    if (m.date.value && compareDates(m.date.value, opts.today) > 0) err(f, 'release date is in the future', 'date')
    if (daysBetween(m.lastVerified, opts.today) > staleDays) warn(f, `lastVerified is older than ${staleDays} days`)
    ref(f, ['foundations', 'models', 'methods'], m.facets.backbone?.value?.ref, 'facets.backbone.value.ref')
    m.embodiments?.value?.forEach((e, i) => ref(f, ['embodiments'], e, `embodiments.value.${i}`))
    m.milestones?.forEach((ms, i) => {
      if (!capabilities.has(ms.capability)) err(f, `unknown capability "${ms.capability}"`, `milestones.${i}.capability`)
    })

    // lineage
    m.lineage?.forEach((e, i) => {
      ref(f, ['models', 'methods', 'foundations'], e.parent, `lineage.${i}.parent`)
      if (e.parent === m.id) err(f, 'a model cannot be its own parent', `lineage.${i}.parent`)
      const parent = models.get(e.parent) ?? foundations.get(e.parent)
      if (parent?.date.value && m.date.value && compareDates(m.date.value, parent.date.value) < 0) {
        const msg = `dated before its parent "${e.parent}"`
        if (e.relation === 'successor' || e.relation === 'variant') err(f, msg, `lineage.${i}`)
        else warn(f, msg, `lineage.${i}`)
      }
    })
    if (m.tier !== 'C' && (m.lineage?.length ?? 0) > 0 && !m.delta) warn(f, 'has a lineage parent but no delta sentence', 'delta')

    // architecture
    const arch = m.architecture
    const compIds = new Set(arch?.components.map((c) => c.id) ?? [])
    if (arch) {
      const comps = byId(arch.components)
      if (compIds.size !== arch.components.length) err(f, 'duplicate component ids', 'architecture.components')
      arch.components.forEach((c, i) => {
        const p = `architecture.components.${i}`
        if (c.parent !== undefined) {
          if (!compIds.has(c.parent)) err(f, `unknown parent component "${c.parent}"`, `${p}.parent`)
          // no cycles
          const seen = new Set([c.id])
          let cur: string | undefined = c.parent
          while (cur !== undefined) {
            if (seen.has(cur)) {
              err(f, 'component parent chain has a cycle', `${p}.parent`)
              break
            }
            seen.add(cur)
            cur = comps.get(cur)?.parent
          }
        }
        ref(f, ['methods'], c.method, `${p}.method`)
        ref(f, ['foundations', 'models', 'methods'], c.initFrom?.value?.ref, `${p}.initFrom.value.ref`)
      })
      const ioIn = new Set(m.io?.inputs.map((x) => x.modality) ?? [])
      const ioOut = new Set(m.io?.outputs.map((x) => x.kind) ?? [])
      arch.edges.forEach((e, i) => {
        for (const end of [e.from, e.to] as const) {
          const p = `architecture.edges.${i}`
          if (end.startsWith('in:')) {
            const mod = end.slice(3)
            if (!MODALITIES.has(mod)) err(f, `"${end}" is not an input modality`, p)
            else if (m.io && !ioIn.has(mod as never)) warn(f, `edge uses "${end}" but io.inputs has no ${mod}`, p)
          } else if (end.startsWith('out:')) {
            const out = end.slice(4)
            if (!OUTPUTS.has(out)) err(f, `"${end}" is not an output kind`, p)
            else if (m.io && !ioOut.has(out as never)) warn(f, `edge uses "${end}" but io.outputs has no ${out}`, p)
          } else if (!compIds.has(end)) {
            err(f, `edge endpoint "${end}" is not a component`, p)
          }
        }
      })
      arch.systems.forEach((s, i) =>
        s.components.forEach((c) => {
          if (!compIds.has(c)) err(f, `system "${s.id}" lists unknown component "${c}"`, `architecture.systems.${i}`)
        }),
      )

      // params: leaves sum to total; compound nodes sum to children
      const children = (id: string) => arch.components.filter((c) => c.parent === id)
      const leaves = arch.components.filter((c) => children(c.id).length === 0)
      const tol = (fact: Fact<number>) => Math.max(0.05 * (fact.value ?? 0), precisionOf(fact.asReported))
      const total = arch.totalParams
      if (total.status === 'reported' && leaves.length > 0 && leaves.every((c) => c.params?.status === 'reported')) {
        const sum = leaves.reduce((s, c) => s + (c.params?.value ?? 0), 0)
        if (Math.abs(sum - (total.value ?? 0)) > tol(total)) {
          err(f, `leaf params sum to ${sum.toExponential(3)}, reported total is ${total.value?.toExponential(3)}; outside tolerance, so mark the total derived or note the gap`, 'architecture.totalParams')
        }
      }
      arch.components.forEach((c, i) => {
        const kids = children(c.id)
        if (kids.length && c.params?.status === 'reported' && kids.every((k) => k.params?.status === 'reported')) {
          const sum = kids.reduce((s, k) => s + (k.params?.value ?? 0), 0)
          if (Math.abs(sum - (c.params.value ?? 0)) > tol(c.params)) {
            err(f, `children of "${c.id}" sum to ${sum.toExponential(3)}, not ${c.params.value?.toExponential(3)}`, `architecture.components.${i}.params`)
          }
        }
      })

      // control ⇔ systems
      const control = m.facets.control?.value
      if (control === 'multi-system' && arch.systems.length < 2) err(f, 'multi-system control needs two or more systems', 'architecture.systems')
      if (control && control !== 'multi-system' && arch.systems.length >= 2) err(f, `${arch.systems.length} systems but control is ${control}`, 'facets.control')

      // actionRep ⇔ producing component
      const rep = m.facets.actionRep?.value
      const producers = arch.components.filter((c) => c.produces)
      if (rep && m.tier !== 'C' && !producers.some((c) => c.produces === rep.primary)) {
        err(f, `no component produces the primary action representation "${rep.primary}"`, 'architecture.components')
      }
      producers.forEach((c) => {
        if (rep && c.produces !== rep.primary && !rep.also.includes(c.produces!)) {
          warn(f, `component "${c.id}" produces "${c.produces}", which is not listed in facets.actionRep`)
        }
      })
    }

    // derived facts: inputs resolve; sums that look like sums add up
    walk(m, (_key, value, p) => {
      if (!isFact(value) || value.status !== 'derived') return
      for (const inp of value.inputs ?? []) {
        const target = resolvePath(m, inp)
        if (!isFact(target)) err(f, `derived input "${inp}" does not resolve to a fact`, p)
      }
      // Only plain sums are checked: a spaced minus, or any of / * × ÷, means another operation.
      const isSum = typeof value.value === 'number' && value.formula && !/\s[-−]\s|[/*×÷]/.test(value.formula)
      if (isSum) {
        const vals = (value.inputs ?? []).map((inp) => resolvePath(m, inp)).filter(isFact)
        if (vals.length === value.inputs?.length && vals.every((v) => hasValue(v) && typeof v.value === 'number')) {
          const sum = vals.reduce((s, v) => s + (v.value as number), 0)
          if (Math.abs(sum - (value.value as number)) > 0.01 * Math.abs(sum)) {
            err(f, `derived value ${String(value.value)} does not equal the sum of its inputs (${sum})`, p)
          }
        }
      }
      if (value.confidence === 'low') warn(f, 'low-confidence fact', p)
    })
    walk(m, (_key, value, p) => {
      if (isFact(value) && value.status === 'reported' && typeof value.value === 'number') {
        const kinds = value.sources.map((s) => sourcesById.get(s.id)?.kind)
        if (kinds.length > 0 && kinds.every((k) => k === 'social')) warn(f, 'number rests only on a social post', p)
      }
      if (isFact(value) && value.confidence === 'low' && value.status !== 'derived') warn(f, 'low-confidence fact', p)
    })

    // stages
    const stageIds = new Set<string>()
    m.training?.forEach((s, i) => {
      const p = `training.${i}`
      if (stageIds.has(s.id)) err(f, `duplicate stage id "${s.id}"`, p)
      stageIds.add(s.id)
      for (const c of [...s.trainable, ...s.frozen]) if (!compIds.has(c)) err(f, `stage "${s.id}" lists unknown component "${c}"`, p)
      const overlap = s.trainable.filter((c) => s.frozen.includes(c))
      if (overlap.length) err(f, `stage "${s.id}" lists ${overlap.join(', ')} as both trainable and frozen`, p)
      ref(f, ['methods'], s.method, `${p}.method`)
      ref(f, ['models'], s.startsFrom?.model, `${p}.startsFrom.model`)
      s.mixture.forEach((x, j) => ref(f, ['datasets'], x.dataset, `${p}.mixture.${j}.dataset`))
      const shares = s.mixture.map((x) => x.share)
      if (shares.length > 0 && shares.every((x) => x?.status === 'reported')) {
        const sum = shares.reduce((a, x) => a + (x?.value ?? 0), 0)
        if (Math.abs(sum - 1) > 0.02) err(f, `stage "${s.id}" shares sum to ${sum.toFixed(3)}, not 1`, `${p}.mixture`)
      }
      if (s.kind === 'rl' && !s.rl) err(f, `rl stage "${s.id}" needs an rl spec`, p)
      if (s.kind !== 'rl' && s.rl) warn(f, `stage "${s.id}" has an rl spec but kind ${s.kind}`, p)
      const rep = m.facets.actionRep?.value
      if (s.actionRep && rep && s.actionRep !== rep.primary && !rep.also.includes(s.actionRep)) {
        err(f, `stage "${s.id}" trains "${s.actionRep}", which facets.actionRep doesn't list`, `${p}.actionRep`)
      }
    })
    m.training?.forEach((s, i) => {
      if (s.startsFrom?.stage && !stageIds.has(s.startsFrom.stage)) err(f, `unknown stage "${s.startsFrom.stage}"`, `training.${i}.startsFrom.stage`)
    })

    // evals
    if (m.tier === 'A' && m.evals?.length === 0) warn(f, 'tier A model with no evals')
    m.evals?.forEach((e, i) => {
      const p = `evals.${i}`
      const b = benchmarks.get(e.benchmark)
      if (!b) return err(f, `unknown benchmark "${e.benchmark}"`, p)
      const proto = b.protocols.find((x) => x.id === e.protocol)
      if (!proto) return err(f, `benchmark "${b.id}" has no protocol "${e.protocol}"`, p)
      if (proto.metric.id !== e.metric) err(f, `protocol ${proto.id} measures "${proto.metric.id}", not "${e.metric}"`, p)
      if (e.value !== undefined) {
        const [lo, hi] = proto.metric.range
        if (e.value < lo || e.value > hi) err(f, `value ${e.value} is outside ${lo}–${hi}`, p)
      } else if (proto.comparable) {
        err(f, 'a comparable protocol needs a value', p)
      }
      if (proto.setting && proto.setting !== e.setting) err(f, `protocol ${proto.id} is ${proto.setting}, eval says ${e.setting}`, p)
      if (!proto.comparable && !e.claim) err(f, 'results on a non-comparable protocol need a claim sentence', p)
      for (const c of proto.conditions ?? []) {
        const v = e.conditions?.[c.key]
        if (v === undefined) err(f, `protocol ${proto.id} needs condition "${c.key}" (${c.values.join(' | ')})`, p)
        else if (!c.values.includes(v)) err(f, `condition ${c.key}="${v}" is not one of ${c.values.join(' | ')}`, p)
      }
      for (const k of Object.keys(e.conditions ?? {})) {
        if (!proto.conditions?.some((c) => c.key === k)) err(f, `protocol ${proto.id} has no condition "${k}"`, p)
      }
    })
  }

  // 5. Lineage graph is acyclic.
  const parentsOf = new Map(catalog.models.map((m) => [m.id, (m.lineage ?? []).map((e) => e.parent)]))
  const state = new Map<string, 'visiting' | 'done'>()
  const visit = (id: string, trail: string[]): void => {
    if (state.get(id) === 'done') return
    if (state.get(id) === 'visiting') {
      err(fileOf(id), `lineage cycle: ${[...trail, id].join(' → ')}`)
      return
    }
    state.set(id, 'visiting')
    for (const p of parentsOf.get(id) ?? []) visit(p, [...trail, id])
    state.set(id, 'done')
  }
  for (const m of catalog.models) visit(m.id, [])

  // 6. Component id drift inside a lineage.
  for (const m of catalog.models) {
    for (const e of m.lineage ?? []) {
      if (e.relation !== 'successor' && e.relation !== 'variant') continue
      const parent = models.get(e.parent)
      if (!parent?.architecture || !m.architecture) continue
      const mine = new Set(m.architecture.components.map((c) => c.id))
      for (const pc of parent.architecture.components) {
        if (mine.has(pc.id)) continue
        const twin = m.architecture.components.find(
          (c) => c.kind === pc.kind && !parent.architecture!.components.some((x) => x.id === c.id),
        )
        if (twin) warn(fileOf(m.id), `component "${twin.id}" has the same kind as "${pc.id}" in ${parent.id}; reuse the id if it's the same part`)
      }
    }
  }

  // 7. Unused sources.
  for (const s of catalog.sources) if (!usedSources.has(s.id)) warn(fileOf(s.id), 'source is not referenced anywhere')

  return { catalog, issues }
}
