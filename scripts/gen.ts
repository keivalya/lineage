/**
 * pnpm gen — validate, derive, lay out and index. Writes generated/site.json and public/search/*.
 * Fails on any validation error, so a broken data file can never reach a page.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { deriveModel } from '@/lib/derive'
import { layoutModel } from '@/lib/layout/architecture'
import type { ModelLayouts } from '@/lib/layout/types'
import { loadRawCatalog } from '@/lib/load'
import { writeSearchIndex } from '@/lib/search/build'
import type { SiteData } from '@/lib/site'
import { validateCatalog } from '@/lib/validate'

const started = Date.now()
const today = new Date().toISOString().slice(0, 10)
const { catalog, issues } = validateCatalog(await loadRawCatalog(), { today })
const errors = issues.filter((i) => i.level === 'error')
if (errors.length) {
  for (const e of errors) console.error(`${e.file} ${e.path ?? ''} ${e.message}`)
  console.error(`gen: ${errors.length} validation errors; run pnpm validate`)
  process.exit(1)
}

const models = catalog.models.map((m) => deriveModel(m, catalog)).sort((a, b) => (a.date.value ?? '').localeCompare(b.date.value ?? ''))
const layouts: Record<string, ModelLayouts> = {}
for (const m of models) {
  const l = await layoutModel(m)
  if (l) layouts[m.id] = l
}
const lineageLayouts: Record<string, ModelLayouts> = {}
for (const lineage of catalog.lineages) {
  const members = lineage.spine.map((id) => models.find((m) => m.id === id)).filter((m): m is (typeof models)[number] => !!m?.architecture)
  if (!members.length) continue
  const components = [...new Map(members.flatMap((m) => m.architecture!.components).map((c) => [c.id, c])).values()]
  const edges = [...new Map(members.flatMap((m) => m.architecture!.edges).map((e) => [`${e.from}|${e.to}|${e.carries}`, e])).values()]
  const synthetic = { ...members[0]!, architecture: { ...members[0]!.architecture!, components, edges, systems: [] } }
  const layout = await layoutModel(synthetic)
  if (layout) lineageLayouts[lineage.id] = layout
}

const { files: _files, ...rest } = catalog
const site: SiteData = { ...rest, models, layouts, lineageLayouts, generatedAt: new Date().toISOString() }
mkdirSync('generated', { recursive: true })
writeFileSync(path.join('generated', 'site.json'), JSON.stringify(site))
await writeSearchIndex(site, path.join('public', 'search'))
console.log(`gen: ${models.length} models, ${Object.keys(layouts).length} layouts in ${Date.now() - started} ms`)
