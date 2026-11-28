/**
 * The search engine shared by the build (index), the client (queries) and the tests.
 * Two passes per query: normalized full-text over names, aliases, orgs, facets and summaries, and
 * an exact-or-prefix pass over separator-free name forms, so "pi zero point five" finds π0.5.
 */
import MiniSearch, { type Options, type SearchResult } from 'minisearch'
import { compact, normalize } from '../normalize'
import { CLASS_LABEL, CONTROL_LABEL, controlLabel, ACTION_REP_LABEL } from '../labels'
import type { ModelDoc, SearchData, SearchDoc } from './types'

/** Spellings that normalization can't reach. */
export const SYNONYMS: Record<string, string> = { groot: 'gr00t' }

const synonym = (t: string) => SYNONYMS[t] ?? t

export function queryTokens(text: string): string[] {
  return normalize(text).split(' ').filter(Boolean).map(synonym)
}

export function queryCompact(text: string): string {
  return compact(queryTokens(text).join(' '))
}

interface IndexedDoc {
  key: string
  name: string
  aliases: string
  compact: string
  org: string
  facets: string
  summary: string
}

const FIELDS = ['name', 'aliases', 'compact', 'org', 'facets', 'summary'] as const
const TEXT_FIELDS = ['name', 'aliases', 'org', 'facets', 'summary']

export const MINISEARCH_OPTIONS: Options<IndexedDoc> = {
  idField: 'key',
  fields: [...FIELDS],
  storeFields: [],
  tokenize: (text: string, field?: string) =>
    field === 'compact' ? text.split(' ').filter(Boolean) : normalize(text).split(' ').filter(Boolean).map(synonym),
  processTerm: (term: string) => term,
}

export const compactNames = (d: SearchDoc): string[] =>
  [...new Set([d.name, ...d.aliases, d.id].map((n) => compact(n)).filter(Boolean))]

function facetWords(d: SearchDoc): string {
  if (d.type !== 'model') return d.type
  const m = d as ModelDoc
  return [
    'model',
    m.actionRep ? ACTION_REP_LABEL[m.actionRep] : '',
    CLASS_LABEL[m.cls],
    ...m.clsAlso.map((c) => CLASS_LABEL[c]),
    m.backboneName ?? '',
    m.control ? (m.control === 'multi-system' ? controlLabel(m.control, m.systems) : CONTROL_LABEL[m.control]) : '',
    ...m.embodiment,
    m.opennessLevel >= 4 ? 'open weights' : '',
  ].join(' ; ')
}

export function toIndexed(d: SearchDoc): IndexedDoc {
  return {
    key: d.key,
    name: d.name,
    aliases: d.aliases.join(' ; '),
    compact: compactNames(d).join(' '),
    org: d.type === 'model' ? (d as ModelDoc).orgNames.join(' ; ') : (d.sub ?? ''),
    facets: facetWords(d),
    summary: d.summary ?? '',
  }
}

export function buildIndex(docs: SearchDoc[]): MiniSearch<IndexedDoc> {
  const ms = new MiniSearch<IndexedDoc>(MINISEARCH_OPTIONS)
  ms.addAll(docs.map(toIndexed))
  return ms
}

const TYPE_PRIOR: Record<SearchDoc['type'], number> = {
  model: 1,
  foundation: 0.75,
  lineage: 0.85,
  concept: 0.95,
  method: 0.95,
  dataset: 0.8,
  benchmark: 0.85,
  protocol: 0.55,
  org: 0.8,
}
const TIER_PRIOR = { A: 1.08, B: 1, C: 0.94 }

export interface Ranked {
  doc: SearchDoc
  score: number
  /** The query equals one of the doc's names or aliases once separators are removed. */
  exact: boolean
}

export interface Engine {
  data: SearchData
  docs: Map<string, SearchDoc>
  search(text: string, opts?: { types?: SearchDoc['type'][]; limit?: number }): Ranked[]
}

export function createEngine(data: SearchData, index?: MiniSearch<IndexedDoc>): Engine {
  const ms = index ?? buildIndex(data.docs)
  const docs = new Map(data.docs.map((d) => [d.key, d]))
  const names = new Map(data.docs.map((d) => [d.key, compactNames(d)]))

  function search(text: string, opts: { types?: SearchDoc['type'][]; limit?: number } = {}): Ranked[] {
    const terms = queryTokens(text)
    if (!terms.length) return []
    const q = terms.join(' ')
    const base = {
      fields: TEXT_FIELDS,
      boost: { name: 6, aliases: 5, org: 2, facets: 1.5, summary: 1 },
      prefix: (term: string, i: number, all: string[]) => i === all.length - 1 && term.length >= 2,
      fuzzy: (term: string) => (term.length >= 4 ? 0.2 : false),
    }
    let a: SearchResult[] = ms.search(q, { ...base, combineWith: 'AND' })
    if (!a.length) a = ms.search(q, { ...base, combineWith: 'OR' })
    const cq = queryCompact(text)
    const b: SearchResult[] = cq
      ? ms.search(cq, {
          fields: ['compact'],
          tokenize: (s: string) => [s],
          processTerm: (t: string) => t,
          prefix: true,
          fuzzy: cq.length >= 5 ? 0.15 : false,
        })
      : []

    const scores = new Map<string, number>()
    const top = Math.max(1, ...a.map((r) => r.score))
    const topB = Math.max(1, ...b.map((r) => r.score))
    for (const r of a) scores.set(String(r.id), (r.score / top) * 1)
    for (const r of b) scores.set(String(r.id), (scores.get(String(r.id)) ?? 0) + (r.score / topB) * 1.2)

    const ranked: Ranked[] = []
    for (const [key, s] of scores) {
      const doc = docs.get(key)
      if (!doc) continue
      if (opts.types && !opts.types.includes(doc.type)) continue
      const exact = (names.get(key) ?? []).includes(cq)
      const prefix = !exact && (names.get(key) ?? []).some((n) => n.startsWith(cq))
      let score = s * (exact ? 3 : prefix ? 1.4 : 1) * TYPE_PRIOR[doc.type]
      if (doc.type === 'model') score *= TIER_PRIOR[(doc as ModelDoc).tier]
      ranked.push({ doc, score, exact })
    }
    ranked.sort((x, y) => y.score - x.score || x.doc.name.length - y.doc.name.length || x.doc.key.localeCompare(y.doc.key))
    return opts.limit ? ranked.slice(0, opts.limit) : ranked
  }

  return { data, docs, search }
}

/** Load a serialized index (public/search/index.json) with the same options it was built with. */
export function loadIndex(json: string | object): MiniSearch<IndexedDoc> {
  return MiniSearch.loadJSON<IndexedDoc>(typeof json === 'string' ? json : JSON.stringify(json), MINISEARCH_OPTIONS)
}
