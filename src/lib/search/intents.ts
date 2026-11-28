/**
 * Instant answers, computed deterministically from the search data. The first matching intent wins:
 * compare, fact, superlative, who-uses, count, facet phrase.
 */
import { compact, normalize } from '../normalize'
import type { Engine } from './engine'
import { matchesChips, phraseToChips, type Chip } from './query'
import type { FactAnswer, FactKey, ModelDoc, SearchDoc } from './types'

export type Answer =
  | { kind: 'fact'; model: ModelDoc; key: FactKey; label: string; fact: FactAnswer; url: string }
  | { kind: 'compare'; a: ModelDoc; b: ModelDoc; items: string[] }
  | { kind: 'list'; title: string; models: ModelDoc[]; chips?: Chip[] }
  | { kind: 'count'; title: string; n: number; models: ModelDoc[]; chips: Chip[] }

export const FACT_LABEL: Record<FactKey, string> = {
  params: 'Parameters',
  chunk: 'Action chunk',
  controlHz: 'Control rate',
  backbone: 'Backbone',
  released: 'Released',
  denoiseSteps: 'Denoising steps',
  actionHead: 'Action head',
  license: 'License',
}

/** Which figure a fact lives in, so Enter opens the model page at it. */
const FACT_FIGURE: Record<FactKey, string> = {
  params: 'architecture',
  chunk: 'io',
  controlHz: 'io',
  backbone: 'architecture',
  released: 'sources',
  denoiseSteps: 'io',
  actionHead: 'io',
  license: 'sources',
}

const FACT_WORDS: [string, FactKey][] = [
  ['parameter count', 'params'],
  ['number of parameters', 'params'],
  ['params', 'params'],
  ['parameters', 'params'],
  ['size', 'params'],
  ['how big is', 'params'],
  ['how many params', 'params'],
  ['chunk size', 'chunk'],
  ['chunk length', 'chunk'],
  ['action chunk', 'chunk'],
  ['chunk', 'chunk'],
  ['control rate', 'controlHz'],
  ['control frequency', 'controlHz'],
  ['hz', 'controlHz'],
  ['frequency', 'controlHz'],
  ['rate', 'controlHz'],
  ['backbone', 'backbone'],
  ['base model', 'backbone'],
  ['vlm', 'backbone'],
  ['release date', 'released'],
  ['released', 'released'],
  ['release', 'released'],
  ['when was', 'released'],
  ['date', 'released'],
  ['denoising steps', 'denoiseSteps'],
  ['denoise steps', 'denoiseSteps'],
  ['integration steps', 'denoiseSteps'],
  ['action head', 'actionHead'],
  ['action representation', 'actionHead'],
  ['license', 'license'],
  ['licence', 'license'],
]

const FILLER = new Set(['of', 'the', 'is', 'does', 'do', 'have', 'has', 'what', 'whats', 's', 'for', 'a'])

const strip = (words: string[]) => words.filter((w) => !FILLER.has(w))

/** Resolve text to one model: an exact name or alias wins, then the best model search hit. */
export function resolveModel(text: string, engine: Engine): ModelDoc | undefined {
  const t = text.trim()
  if (!t) return undefined
  const hits = engine.search(t, { types: ['model'], limit: 3 })
  const exact = hits.find((h) => h.exact)
  if (exact) return exact.doc as ModelDoc
  const top = hits[0]
  if (!top) return undefined
  const c = compact(t)
  const names = [top.doc.name, ...top.doc.aliases].map((n) => compact(n))
  return names.some((n) => n.startsWith(c) || c.startsWith(n)) ? (top.doc as ModelDoc) : undefined
}

function factIntent(words: string[], engine: Engine): Answer | null {
  const text = words.join(' ')
  for (const [phrase, key] of FACT_WORDS) {
    let modelText: string | undefined
    if (text.startsWith(`${phrase} `)) modelText = text.slice(phrase.length + 1)
    else if (text.endsWith(` ${phrase}`)) modelText = text.slice(0, -phrase.length - 1)
    if (modelText === undefined) continue
    const rest = strip(modelText.replace(/\breleased\b/, '').split(' ').filter(Boolean)).join(' ')
    const model = resolveModel(rest, engine)
    if (!model) continue
    return {
      kind: 'fact',
      model,
      key,
      label: FACT_LABEL[key],
      fact: model.facts[key],
      url: `${model.url}#${FACT_FIGURE[key]}`,
    }
  }
  return null
}

function compareIntent(raw: string, engine: Engine): Answer | null {
  const parts = raw.split(/\s+(?:vs\.?|versus|v\.?|compared (?:to|with))\s+/i)
  if (parts.length !== 2) return null
  const a = resolveModel(parts[0]!, engine)
  const b = resolveModel(parts[1]!, engine)
  if (!a || !b || a.id === b.id) return null
  const [x, y] = (a.date ?? '') <= (b.date ?? '') ? [a, b] : [b, a]
  return { kind: 'compare', a: x, b: y, items: engine.data.compare[`${x.id}|${y.id}`] ?? [] }
}

const MODEL_WORDS = ['model', 'models', 'policy', 'policies', 'one']

function allModels(engine: Engine): ModelDoc[] {
  return engine.data.docs.filter((d): d is ModelDoc => d.type === 'model')
}

function superlativeIntent(words: string[], engine: Engine): Answer | null {
  const m = words.join(' ').match(/^(latest|newest|most recent|first|earliest|oldest|largest|biggest|smallest)\s*(.*)$/)
  if (!m) return null
  const which = m[1]!
  const rest = m[2] ?? ''
  const { chips, rest: left } = phraseToChips(rest, engine.data.facets, MODEL_WORDS)
  if (left.length) return null
  let models = allModels(engine).filter((d) => matchesChips(d, chips))
  const byDate = (a: ModelDoc, b: ModelDoc) => (a.date ?? '').localeCompare(b.date ?? '')
  if (which === 'largest' || which === 'biggest' || which === 'smallest') {
    models = models.filter((d) => d.params !== undefined).sort((a, b) => a.params! - b.params!)
    if (which !== 'smallest') models.reverse()
  } else {
    models = models.filter((d) => d.date).sort(byDate)
    if (which === 'latest' || which === 'newest' || which === 'most recent') models.reverse()
  }
  if (!models.length) return null
  const scope = chips.length ? chips.map((c) => c.label.replace(/^[^:]+: /, '')).join(', ') : 'model'
  return { kind: 'list', title: `${which[0]!.toUpperCase()}${which.slice(1)} ${scope}: ${models[0]!.name}`, models: models.slice(0, 3), chips }
}

function whoUsesIntent(words: string[], engine: Engine): Answer | null {
  const m = words.join(' ').match(/^(?:who|which|what)(?: models?)? (?:uses?|use|used|trains? (?:on|with)|is built on|are built on|built on)\s+(.+)$/)
  if (!m) return null
  const target = m[1]!
  const models = allModels(engine)
  const c = compact(target)
  const named = (d: SearchDoc) => [d.name, ...d.aliases, d.id].some((n) => compact(n) === c)
  const method = engine.data.docs.find((d) => d.type === 'method' && named(d))
  if (method) {
    const hit = models.filter((d) => d.methods.includes(method.id))
    return { kind: 'list', title: `Models that use ${method.name}: ${hit.length}`, models: hit }
  }
  const dataset = engine.data.docs.find((d) => d.type === 'dataset' && named(d))
  if (dataset) {
    const hit = models.filter((d) => d.datasets.includes(dataset.id))
    return { kind: 'list', title: `Models trained on ${dataset.name}: ${hit.length}`, models: hit }
  }
  const { chips, rest } = phraseToChips(target, engine.data.facets)
  const head = chips.find((x) => x.key === 'head')
  if (head && !rest.length) {
    const hit = models.filter((d) => d.reps.includes(head.value as never))
    return { kind: 'list', title: `Models that use ${head.label.replace(/^[^:]+: /, '')}: ${hit.length}`, models: hit }
  }
  const backbone = models.filter((d) => d.backboneName && compact(d.backboneName).includes(c))
  if (backbone.length) return { kind: 'list', title: `Models built on ${target}: ${backbone.length}`, models: backbone }
  return null
}

function countIntent(words: string[], engine: Engine): Answer | null {
  const m = words.join(' ').match(/^how many\s+(.+?)(?:\s+(?:are there|exist|do you have))?$/)
  if (!m) return null
  const { chips, rest } = phraseToChips(m[1]!, engine.data.facets, [...MODEL_WORDS, 'are', 'there', 'catalogued'])
  if (rest.length) return null
  const models = allModels(engine).filter((d) => matchesChips(d, chips))
  const scope = chips.length ? chips.map((c) => c.label.replace(/^[^:]+: /, '')).join(', ') : 'all'
  return { kind: 'count', title: `${models.length} ${models.length === 1 ? 'model' : 'models'}: ${scope}`, n: models.length, models, chips }
}

function phraseIntent(words: string[], engine: Engine): Answer | null {
  if (words.length < 2) return null
  const { chips, rest } = phraseToChips(words.join(' '), engine.data.facets, MODEL_WORDS)
  if (rest.length || chips.length < 2) return null
  const models = allModels(engine)
    .filter((d) => matchesChips(d, chips))
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
  return {
    kind: 'count',
    title: `${models.length} ${models.length === 1 ? 'model' : 'models'}: ${chips.map((c) => c.label.replace(/^[^:]+: /, '')).join(', ')}`,
    n: models.length,
    models,
    chips,
  }
}

export function answerQuery(raw: string, engine: Engine): Answer | null {
  const text = raw.trim().replace(/\?+$/, '')
  if (!text) return null
  const words = normalize(text).split(' ').filter(Boolean)
  return (
    compareIntent(text, engine) ??
    factIntent(words, engine) ??
    superlativeIntent(words, engine) ??
    whoUsesIntent(words, engine) ??
    countIntent(words, engine) ??
    phraseIntent(words, engine)
  )
}
