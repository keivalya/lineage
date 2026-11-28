/**
 * Confidence scoring for REVIEW.md (PLAN §4.4). Pure.
 * score = source kind × locator precision × status × conflict × researcher confidence × quote
 */
import type { Fact, Source, SourceKind } from '@/schema'
import type { Catalog } from './catalog'
import { resolvePath } from './paths'

export const KIND_WEIGHT: Record<SourceKind, number> = {
  paper: 1,
  'tech-report': 0.85,
  blog: 0.85,
  'model-card': 0.8,
  code: 0.8,
  docs: 0.8,
  talk: 0.6,
  'third-party': 0.5,
  social: 0.4,
}

export interface ScoredFact {
  entity: string
  path: string
  status: Fact<unknown>['status']
  value: unknown
  asReported?: string
  sources: { id: string; locator: string; quote?: string; kind?: SourceKind; url?: string }[]
  note?: string
  confidence?: string
  score: number
}

const PRECISE_LOCATOR = /^(§|table|tab\.|fig|figure|app|appendix|eq|sec|alg|listing)|:/i
const CONFLICT = /conflict|differs|disagree|inconsistent|contradict/i

const isFact = (v: unknown): v is Fact<unknown> =>
  v !== null && typeof v === 'object' && 'status' in v && 'sources' in v && Array.isArray((v as Fact<unknown>).sources)

export function scoreFact(f: Fact<unknown>, sources: Map<string, Source>, root?: unknown, depth = 0): number {
  if (f.status === 'undisclosed' || f.status === 'not-applicable') return 1
  if (f.status === 'derived') {
    if (!root || depth > 3) return 0.9
    const inputs = (f.inputs ?? []).map((p) => resolvePath(root, p)).filter(isFact)
    return inputs.length ? Math.min(...inputs.map((x) => scoreFact(x, sources, root, depth + 1))) : 0.9
  }
  const best = Math.max(0, ...f.sources.map((r) => KIND_WEIGHT[sources.get(r.id)?.kind ?? 'third-party']))
  const locator = f.sources.some((r) => PRECISE_LOCATOR.test(r.locator.trim())) ? 1 : 0.8
  const status = f.status === 'estimated' ? 0.6 : 1
  const conflict = f.note && CONFLICT.test(f.note) ? 0.7 : 1
  const researcher = f.confidence === 'low' ? 0.5 : f.confidence === 'medium' ? 0.8 : 1
  const quote = typeof f.value === 'number' && !f.sources.some((r) => r.quote) ? 0.9 : 1
  return best * locator * status * conflict * researcher * quote
}

export function scoreCatalog(catalog: Catalog): ScoredFact[] {
  const sources = new Map(catalog.sources.map((s) => [s.id, s]))
  const out: ScoredFact[] = []
  const roots: { id: string; ent: unknown }[] = [
    ...catalog.models.map((m) => ({ id: m.id, ent: m })),
    ...catalog.methods.map((m) => ({ id: m.id, ent: m })),
    ...catalog.datasets.map((d) => ({ id: d.id, ent: d })),
    ...catalog.embodiments.map((e) => ({ id: e.id, ent: e })),
  ]
  for (const { id, ent } of roots) {
    const visit = (node: unknown, path: string) => {
      if (isFact(node)) {
        if (node.status === 'reported' || node.status === 'estimated' || node.status === 'derived') {
          out.push({
            entity: id,
            path,
            status: node.status,
            value: node.value,
            asReported: node.asReported,
            sources: node.sources.map((r) => ({ ...r, kind: sources.get(r.id)?.kind, url: sources.get(r.id)?.url })),
            note: node.note,
            confidence: node.confidence,
            score: scoreFact(node, sources, ent),
          })
        }
        return
      }
      if (Array.isArray(node)) {
        node.forEach((el, i) => {
          const key = el && typeof el === 'object' ? ((el as Record<string, unknown>).id ?? (el as Record<string, unknown>).dataset ?? (el as Record<string, unknown>).modality ?? (el as Record<string, unknown>).kind ?? i) : i
          visit(el, `${path}.${String(key)}`)
        })
      } else if (node && typeof node === 'object') {
        for (const [k, v] of Object.entries(node)) visit(v, path ? `${path}.${k}` : k)
      }
    }
    visit(ent, '')
  }
  return out.sort((a, b) => a.score - b.score || a.entity.localeCompare(b.entity) || a.path.localeCompare(b.path))
}
