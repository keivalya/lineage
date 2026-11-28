/**
 * Query language: free text plus facet tokens ("org:nvidia", "params:<3b") that become chips.
 * Pure functions shared by the panel and the tests.
 */
import { compact, normalize } from '../normalize'
import type { FacetCatalog, FacetKey, FacetValue, ModelDoc } from './types'

export const FACET_KEYS: FacetKey[] = [
  'org',
  'class',
  'head',
  'backbone',
  'year',
  'after',
  'before',
  'open',
  'bench',
  'params',
  'control',
  'embodiment',
  'lineage',
  'tier',
]

export const FACET_LABEL: Record<FacetKey, string> = {
  org: 'org',
  class: 'class',
  head: 'action head',
  backbone: 'backbone',
  year: 'year',
  after: 'after',
  before: 'before',
  open: 'openness',
  bench: 'benchmark',
  params: 'params',
  control: 'control',
  embodiment: 'embodiment',
  lineage: 'lineage',
  tier: 'tier',
}

/** Keys whose values are free-form (dates, numbers) rather than picked from a list. */
const FREE_KEYS = new Set<FacetKey>(['year', 'after', 'before', 'params'])

export type Op = '<' | '<=' | '>' | '>=' | '='

export interface Chip {
  key: FacetKey
  value: string
  /** "org: NVIDIA", "params: < 3B" */
  label: string
  op?: Op
  num?: number
}

export interface Parsed {
  chips: Chip[]
  /** Free text left after removing facet tokens. */
  text: string
  /** The last token is an unfinished facet token: autocomplete its values. */
  pending?: { key: FacetKey; partial: string; token: string }
}

const MULT: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9, t: 1e12 }

export function parseNumber(s: string): { op: Op; num: number } | null {
  const m = s.trim().toLowerCase().match(/^(<=|>=|<|>|=)?\s*(\d+(?:\.\d+)?(?:e\d+)?)\s*([kmbt])?$/)
  if (!m || !m[2]) return null
  return { op: (m[1] as Op) ?? '=', num: Number(m[2]) * (m[3] ? (MULT[m[3]] ?? 1) : 1) }
}

const showCount = (n: number) => {
  for (const [v, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k']] as const) if (n >= v) return `${Number((n / v).toPrecision(3))}${s}`
  return String(n)
}

/** Match a facet value by its value, label or alias, ignoring case and separators. */
export function resolveValue(key: FacetKey, raw: string, facets: FacetCatalog): FacetValue | undefined {
  const want = compact(raw)
  if (!want) return undefined
  return (facets[key] ?? []).find((v) => [v.value, v.label, ...v.aliases].some((x) => compact(x) === want))
}

export function makeChip(key: FacetKey, raw: string, facets: FacetCatalog): Chip | null {
  const v = raw.trim()
  if (!v) return null
  if (key === 'params') {
    const n = parseNumber(v)
    return n ? { key, value: `${n.op}${n.num}`, label: `params ${n.op === '=' ? '' : `${n.op} `}${showCount(n.num)}`, ...n } : null
  }
  if (key === 'year') return /^\d{4}$/.test(v) ? { key, value: v, label: `year ${v}` } : null
  if (key === 'after' || key === 'before') {
    return /^\d{4}(-\d{2}(-\d{2})?)?$/.test(v) ? { key, value: v, label: `${key} ${v}` } : null
  }
  if (key === 'tier') {
    const t = v.toUpperCase()
    return ['A', 'B', 'C'].includes(t) ? { key, value: t, label: `tier ${t}` } : null
  }
  const hit = resolveValue(key, v, facets)
  return hit ? { key, value: hit.value, label: `${FACET_LABEL[key]}: ${hit.label}` } : null
}

const KEY_RE = new RegExp(`^(${FACET_KEYS.join('|')}):(.*)$`, 'i')

/** Split raw input into chips and free text. The trailing token stays pending while it is a bare or partial key. */
export function parseQuery(raw: string, facets: FacetCatalog): Parsed {
  const tokens = raw.split(/\s+/).filter(Boolean)
  const chips: Chip[] = []
  const free: string[] = []
  let pending: Parsed['pending']
  tokens.forEach((tok, i) => {
    const m = tok.match(KEY_RE)
    if (!m) return free.push(tok)
    const key = m[1]!.toLowerCase() as FacetKey
    const value = m[2] ?? ''
    const last = i === tokens.length - 1 && !/\s$/.test(raw)
    const chip = makeChip(key, value, facets)
    if (chip && !(last && !FREE_KEYS.has(key) && autocomplete(key, value, facets).length > 1 && !resolveValue(key, value, facets))) {
      chips.push(chip)
    } else if (last) {
      pending = { key, partial: value, token: tok }
    } else {
      free.push(tok)
    }
  })
  return { chips, text: free.join(' '), pending }
}

/** Values for a key that start with (then contain) the partial text. */
export function autocomplete(key: FacetKey, partial: string, facets: FacetCatalog): FacetValue[] {
  const values = facets[key] ?? []
  const p = compact(partial)
  if (!p) return values.slice(0, 12)
  const score = (v: FacetValue) => {
    const forms = [v.value, v.label, ...v.aliases].map(compact)
    if (forms.some((f) => f === p)) return 3
    if (forms.some((f) => f.startsWith(p))) return 2
    if (forms.some((f) => f.includes(p))) return 1
    return 0
  }
  return values
    .map((v) => ({ v, s: score(v) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.v.label.localeCompare(b.v.label))
    .map((x) => x.v)
    .slice(0, 12)
}

/** Facets that a phrase of 1–3 normalized words names exactly ("flow" → head: flow matching). */
const LEXICON_KEYS: FacetKey[] = ['head', 'class', 'control', 'open', 'embodiment', 'org', 'backbone', 'bench']

function phraseLookup(words: string[], facets: FacetCatalog): Chip | null {
  const phrase = words.join(' ')
  for (const key of LEXICON_KEYS) {
    for (const v of facets[key] ?? []) {
      const forms = [v.label, ...v.aliases, ...(key === 'org' || key === 'bench' ? [v.value] : [])]
      if (forms.some((f) => normalize(f) === phrase)) return { key, value: v.value, label: `${FACET_LABEL[key]}: ${v.label}` }
    }
  }
  return null
}

/** Greedy longest-match of free text into facet chips. `rest` holds words that matched nothing. */
export function phraseToChips(text: string, facets: FacetCatalog, ignore: string[] = []): { chips: Chip[]; rest: string[] } {
  const words = normalize(text).split(' ').filter(Boolean)
  const chips: Chip[] = []
  const rest: string[] = []
  let i = 0
  while (i < words.length) {
    let hit: Chip | null = null
    let len = 0
    for (let n = Math.min(3, words.length - i); n >= 1 && !hit; n--) {
      hit = phraseLookup(words.slice(i, i + n), facets)
      if (hit) len = n
    }
    if (hit) {
      if (!chips.some((c) => c.key === hit!.key && c.value === hit!.value)) chips.push(hit)
      i += len
    } else {
      if (!ignore.includes(words[i]!)) rest.push(words[i]!)
      i += 1
    }
  }
  return { chips, rest }
}

/** Suggestion chips for free text that names a facet value ("flow" → head: flow matching). */
export function suggestChips(text: string, facets: FacetCatalog, existing: Chip[] = []): Chip[] {
  const { chips } = phraseToChips(text, facets)
  return chips.filter((c) => !existing.some((e) => e.key === c.key && e.value === c.value)).slice(0, 3)
}

const cmpDate = (a: string, b: string) => {
  const n = Math.min(a.length, b.length)
  return a.slice(0, n).localeCompare(b.slice(0, n))
}

const compare = (x: number, op: Op, y: number) =>
  op === '<' ? x < y : op === '<=' ? x <= y : op === '>' ? x > y : op === '>=' ? x >= y : Math.abs(x - y) <= y * 0.05

export function matchesChip(m: ModelDoc, c: Chip): boolean {
  switch (c.key) {
    case 'org':
      return m.orgIds.includes(c.value)
    case 'class':
      return m.cls === c.value || m.clsAlso.includes(c.value as never)
    case 'head':
      return m.actionRep === c.value
    case 'backbone':
      return m.backboneFamily === c.value || (!!m.backboneName && compact(m.backboneName).includes(compact(c.value)))
    case 'year':
      return !!m.date?.startsWith(c.value)
    case 'after':
      return !!m.date && cmpDate(m.date, c.value) >= 0
    case 'before':
      return !!m.date && cmpDate(m.date, c.value) < 0
    case 'open':
      if (c.value === 'paper') return m.openness.includes('paper-only')
      if (c.value === 'blog') return m.openness.includes('blog-only')
      return m.openness.includes(c.value)
    case 'bench':
      return m.benchmarks.includes(c.value) || m.protocols.includes(c.value)
    case 'params':
      return m.params !== undefined && c.op !== undefined && c.num !== undefined && compare(m.params, c.op, c.num)
    case 'control':
      if (c.value === 'dual-system') return m.control === 'multi-system' && m.systems === 2
      return m.control === c.value
    case 'embodiment':
      return m.embodiment.includes(c.value)
    case 'lineage':
      return m.lineage === c.value
    case 'tier':
      return m.tier === c.value
  }
}

export const matchesChips = (m: ModelDoc, chips: Chip[]) => chips.every((c) => matchesChip(m, c))

/** Remove the words that produced `chip` from free text, keeping everything else. */
export function removePhrase(text: string, chip: Chip, facets: FacetCatalog): string {
  const words = normalize(text).split(' ').filter(Boolean)
  for (let n = Math.min(3, words.length); n >= 1; n--) {
    for (let i = 0; i + n <= words.length; i++) {
      const hit = phraseLookupPublic(words.slice(i, i + n), facets)
      if (hit && hit.key === chip.key && hit.value === chip.value) {
        return [...words.slice(0, i), ...words.slice(i + n)].join(' ')
      }
    }
  }
  return text
}

const phraseLookupPublic = phraseLookup
