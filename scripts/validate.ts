/**
 * pnpm validate [--only id,id,...] [--quiet]
 * Parses every data file, checks references, sources, tiers and tolerances.
 * Exits 1 on any error. --only limits the report to the given ids (references are still checked against everything).
 */
import { loadRawCatalog } from '@/lib/load'
import { validateCatalog, type Issue } from '@/lib/validate'

const args = process.argv.slice(2)
const onlyIdx = args.indexOf('--only')
const only = onlyIdx >= 0 ? new Set((args[onlyIdx + 1] ?? '').split(',').filter(Boolean)) : null
const quiet = args.includes('--quiet')
const today = new Date().toISOString().slice(0, 10)

const raw = await loadRawCatalog()
const { catalog, issues } = validateCatalog(raw, { today })

const fileMatches = (file: string) =>
  !only || [...only].some((id) => file.endsWith(`/${id}.ts`) || file === id)
const shown = issues.filter((i) => fileMatches(i.file))
const errors = shown.filter((i) => i.level === 'error')
const warnings = shown.filter((i) => i.level === 'warning')

const byFile = new Map<string, Issue[]>()
for (const i of shown) {
  if (quiet && i.level === 'warning') continue
  byFile.set(i.file, [...(byFile.get(i.file) ?? []), i])
}
for (const [file, list] of [...byFile].sort(([a], [b]) => a.localeCompare(b))) {
  console.log(file)
  for (const i of list) console.log(`  ${i.level === 'error' ? 'error  ' : 'warning'} ${i.path ? `${i.path}: ` : ''}${i.message}`)
}

const counts = [
  `${catalog.models.length} models`,
  `${catalog.foundations.length} foundations`,
  `${catalog.methods.length} methods`,
  `${catalog.datasets.length} datasets`,
  `${catalog.benchmarks.length} benchmarks`,
  `${catalog.sources.length} sources`,
  `${catalog.orgs.length} orgs`,
  `${catalog.embodiments.length} embodiments`,
]
console.log(`\n${counts.join(', ')}`)
console.log(`${errors.length} errors, ${warnings.length} warnings${only ? ` (filtered to ${[...only].join(', ')})` : ''}`)
process.exit(errors.length > 0 ? 1 : 0)
