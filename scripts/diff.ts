/**
 * pnpm diff <from-id> <to-id>
 * Prints what changed between two models, using the same engine as the evolve view.
 */
import { byId } from '@/lib/catalog'
import { deriveModel } from '@/lib/derive'
import { diff, type Change } from '@/lib/diff'
import { loadRawCatalog } from '@/lib/load'
import { validateCatalog } from '@/lib/validate'

const [fromId, toId] = process.argv.slice(2)
if (!fromId || !toId) {
  console.error('usage: pnpm diff <from-id> <to-id>')
  process.exit(2)
}
const { catalog } = validateCatalog(await loadRawCatalog(), { today: new Date().toISOString().slice(0, 10) })
const models = byId(catalog.models)
const a = models.get(fromId)
const b = models.get(toId)
if (!a || !b) {
  console.error(`unknown model: ${!a ? fromId : toId}`)
  process.exit(2)
}
const names = new Map<string, string>([
  ...catalog.datasets.map((d) => [d.id, d.name] as const),
  ...catalog.benchmarks.flatMap((bm) => bm.protocols.map((p) => [p.id, `${bm.name}, ${p.label}`] as const)),
])
const d = diff(deriveModel(a, catalog), deriveModel(b, catalog), { name: (id) => names.get(id) ?? id })

const fmt = (c: Change) =>
  `${c.kind === 'changed' ? '~' : c.kind === 'disclosed' ? '+?' : '-?'} ${c.path}: ${JSON.stringify(c.before) ?? '∅'} → ${JSON.stringify(c.after) ?? '∅'}`

console.log(`${a.name} → ${b.name}\n`)
console.log('Summary')
for (const s of d.summary) console.log(`  ${s.text}`)
const section = (title: string, lines: string[]) => {
  if (!lines.length) return
  console.log(`\n${title}`)
  for (const l of lines) console.log(`  ${l}`)
}
section('Components', [
  ...d.components.added.map((c) => `+ ${c.id} (${c.label})`),
  ...d.components.removed.map((c) => `- ${c.id} (${c.label})`),
  ...d.components.changed.flatMap((c) => c.changes.map(fmt)),
])
section('Edges', [...d.edges.added.map((e) => `+ ${e.from} → ${e.to} (${e.carries})`), ...d.edges.removed.map((e) => `- ${e.from} → ${e.to} (${e.carries})`)])
section('Facets', d.facets.map(fmt))
section('Inference', d.inference.map(fmt))
section('Stages', [
  ...d.stages.added.map((s) => `+ ${s.id}`),
  ...d.stages.removed.map((s) => `- ${s.id}`),
  ...d.stages.changed.flatMap((s) => [
    ...s.changes.map(fmt),
    ...s.mixture.added.map((x) => `+ ${s.id} data ${x}`),
    ...s.mixture.removed.map((x) => `- ${s.id} data ${x}`),
    ...s.mixture.changed.map(fmt),
  ]),
])
section('Evals on shared protocols', d.evals.map((e) => `${names.get(e.protocol) ?? e.protocol}: ${e.before} → ${e.after} (${e.delta >= 0 ? '+' : ''}${e.delta})`))
