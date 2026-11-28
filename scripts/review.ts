/**
 * pnpm review [--top N] [--write]
 * Lists the lowest-confidence facts. --write produces REVIEW.md for hand checking.
 */
import { writeFileSync } from 'node:fs'
import { loadRawCatalog } from '@/lib/load'
import { scoreCatalog } from '@/lib/review'
import { validateCatalog } from '@/lib/validate'

const args = process.argv.slice(2)
const topIdx = args.indexOf('--top')
const top = topIdx >= 0 ? Number(args[topIdx + 1]) : 30
const today = new Date().toISOString().slice(0, 10)
const { catalog } = validateCatalog(await loadRawCatalog(), { today })
const scored = scoreCatalog(catalog)
const pick = scored.slice(0, top)

const show = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v))
const lines = pick.map((f, i) => {
  const src = f.sources.map((s) => `${s.id} ${s.locator}${s.quote ? ` "${s.quote}"` : ''}${s.url ? ` <${s.url}>` : ''}`).join('; ')
  return `${i + 1}. **${f.entity}** \`${f.path}\` = ${show(f.value)}${f.asReported ? ` (as reported "${f.asReported}")` : ''}  \n   score ${f.score.toFixed(2)}, ${f.status}${f.confidence ? `, ${f.confidence} confidence` : ''}  \n   ${src || 'no direct sources (derived)'}${f.note ? `  \n   note: ${f.note}` : ''}`
})

if (args.includes('--write')) {
  const body = `# Review\n\nThe ${pick.length} lowest-confidence facts out of ${scored.length}, generated ${today} by \`pnpm review --write\`. Check each against its source; fix the data file, or raise its confidence once checked.\n\n${lines.join('\n')}\n`
  writeFileSync('REVIEW.md', body)
  console.log(`wrote REVIEW.md (${pick.length} of ${scored.length} facts)`)
} else {
  console.log(lines.join('\n'))
  console.log(`\n${pick.length} of ${scored.length} facts`)
}
