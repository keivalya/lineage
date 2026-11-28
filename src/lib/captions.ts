/**
 * One plain sentence under each figure, generated from data (PLAN §5, DECISIONS "captions").
 * A model's `captions` field overrides any of these. Unknown values are left out, never guessed.
 */
import { hasValue, type FigureId } from '@/schema'
import type { ModelView } from './derive'
import { formatCount, formatSeconds } from './format'
import { ACTION_REP_LABEL, STAGE_LABEL, controlLabel } from './labels'
import type { ProtocolPanel, RelNode } from './page-types'

const list = (xs: string[]): string =>
  xs.length <= 1 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`

const INPUT_WORDS: Record<string, string> = {
  rgb: 'camera images',
  depth: 'depth',
  proprio: 'robot state',
  language: 'an instruction',
  history: 'history',
  tactile: 'touch',
  force: 'force',
  audio: 'audio',
  metadata: 'metadata',
}

export function architectureCaption(m: ModelView): string | undefined {
  const arch = m.architecture
  if (!arch) return undefined
  const producer = arch.components.find((c) => c.produces)
  const backbone = m.facets.backbone?.value
  const via = backbone?.name ?? (backbone ? `a ${backbone.family} backbone` : undefined)
  const rep = m.facets.actionRep?.value?.primary
  const head = producer && rep ? `${producer.label.replace(/^./, (c) => c.toLowerCase())} produces ${ACTION_REP_LABEL[rep]}` : undefined
  const parts = [`${m.name} reads ${list((m.io?.inputs ?? []).map((i) => INPUT_WORDS[i.modality] ?? i.modality))}${via ? ` through ${via}` : ''}`]
  if (head) parts.push(head)
  let s = parts.join(', and its ')
  if (arch.systems.length >= 2) {
    const rates = arch.systems.map((x) => (hasValue(x.rateHz) ? `${x.rateHz.value} Hz` : 'an undisclosed rate'))
    s += `; ${controlLabel('multi-system', arch.systems.length)} control runs at ${list(rates)}`
  }
  return `${s}.`
}

export function ioCaption(m: ModelView): string | undefined {
  const out = m.io?.outputs.find((o) => o.kind === 'action-chunk')
  if (!m.io || !out) return undefined
  const h = hasValue(out.horizon) ? out.horizon.value : undefined
  const d = hasValue(out.dims) ? out.dims.value : undefined
  const hz = hasValue(m.inference?.controlHz) ? m.inference!.controlHz!.value : undefined
  const secs = hasValue(m.derived.horizonSec) ? m.derived.horizonSec.value : undefined
  const what = h !== undefined ? `${h === 1 ? 'one action' : `${h} actions`}${d !== undefined ? ` of ${d} dimensions` : ''}` : 'actions'
  let s = `Each prediction returns ${what}`
  if (secs !== undefined && hz !== undefined && h !== undefined && h > 1) s += `, ${formatSeconds(secs)} of motion at ${hz} Hz`
  else if (hz !== undefined) s += ` at up to ${hz} Hz`
  return `${s}; trajectory shapes are illustrative.`
}

export function trainingCaption(m: ModelView, proportional: boolean): string | undefined {
  const t = m.training
  if (!t?.length) return undefined
  const names = t.map((s) => s.label ?? STAGE_LABEL[s.kind])
  const n = t.length === 1 ? 'one stage' : `${t.length} stages`
  const tail = t.length > 1 ? (proportional ? '; widths follow training steps' : '; widths are equal because the stages do not report a common measure') : ''
  return `${m.name} trains in ${n}: ${list(names)}${tail}.`
}

export function mixtureCaption(m: ModelView): string | undefined {
  const t = m.training?.filter((s) => s.mixture.length)
  if (!t?.length) return undefined
  const total = new Set(t.flatMap((s) => s.mixture.map((x) => x.dataset))).size
  const hidden = t.flatMap((s) => s.mixture).filter((x) => x.share?.status !== 'reported' && x.share?.status !== 'derived').length
  const shares = hidden ? `; hatched segments mark ${hidden === 1 ? 'a share' : 'shares'} the sources do not give` : ''
  return `${total === 1 ? 'One dataset feeds' : `${total} datasets feed`} ${t.length === 1 ? 'training' : `${t.length} stages`}, shaded from robot data (dark) to web data (light)${shares}.`
}

export function evaluationCaption(m: ModelView, panels: ProtocolPanel[]): string | undefined {
  const claims = (m.evals ?? []).filter((e) => e.benchmark === 'real-world').length
  if (!panels.length && !claims) return undefined
  const parts: string[] = []
  if (panels.length) {
    const others = new Set(panels.flatMap((p) => p.peers.filter((x) => !x.self).map((x) => x.id))).size
    parts.push(
      `${m.name} reports ${panels.length === 1 ? 'one benchmark protocol' : `${panels.length} benchmark protocols`}, plotted against ${others === 0 ? 'no other catalogued model yet' : others === 1 ? 'one other model' : `${others} other models`} on the same protocol`,
    )
  }
  if (claims) parts.push(`${claims} real-world ${claims === 1 ? 'result is' : 'results are'} listed as author statements, off any shared axis`)
  return `${list(parts)}.`
}

export function lineageCaption(m: ModelView, rel: { parents: RelNode[]; children: RelNode[]; siblings: RelNode[] }): string {
  const p = rel.parents
  const c = rel.children.length
  if (!p.length && !c) return `${m.name} has no catalogued parent or descendant yet.`
  const parentText = p.length && p.every(x => x.relation === 'built-on') ? `${m.name} builds on ${list(p.map(x => x.name))}` : p.length ? `${m.name} is ${list(p.map((x) => `${/^[aeiou]/.test(x.relation) ? 'an' : 'a'} ${x.relation.replace('-', ' ')} of ${x.name}`))}` : `${m.name} starts its lineage here`
  const childText = c ? `${c === 1 ? 'one catalogued model' : `${c} catalogued models`} build on it` : 'nothing in the catalog builds on it yet'
  return `${parentText}; ${childText}.`
}

export function sourcesCaption(n: number): string {
  return `${n === 1 ? 'One source supports' : `${n} sources support`} the facts on this page; hover any number to see its locator.`
}

export function captionsFor(
  m: ModelView,
  panels: ProtocolPanel[],
  rel: { parents: RelNode[]; children: RelNode[]; siblings: RelNode[] },
  proportionalTraining: boolean,
): Partial<Record<FigureId | 'sources', string>> {
  const generated = {
    architecture: architectureCaption(m),
    io: ioCaption(m),
    training: trainingCaption(m, proportionalTraining),
    mixture: mixtureCaption(m),
    evaluation: evaluationCaption(m, panels),
    lineage: lineageCaption(m, rel),
    sources: sourcesCaption(m.derived.sources.length),
  }
  return { ...generated, ...(m.captions ?? {}) }
}

export { formatCount }
