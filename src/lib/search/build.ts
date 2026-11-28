/**
 * Build time: writes public/search/index.json (serialized MiniSearch) and public/search/docs.json.
 * Called by scripts/gen.ts.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import type { SiteData } from '../site'
import { buildSearchData } from './docs'
import { buildIndex } from './engine'

export async function writeSearchIndex(site: SiteData, outDir: string): Promise<void> {
  const data = buildSearchData(site)
  const index = buildIndex(data.docs)
  mkdirSync(outDir, { recursive: true })
  writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(index))
  writeFileSync(path.join(outDir, 'docs.json'), JSON.stringify(data))
}
