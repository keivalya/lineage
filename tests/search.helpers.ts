import { deriveModel } from '@/lib/derive'
import { loadRawCatalog } from '@/lib/load'
import { buildSearchData } from '@/lib/search/docs'
import { createEngine, type Engine } from '@/lib/search/engine'
import type { SiteData } from '@/lib/site'
import { validateCatalog } from '@/lib/validate'

let cached: Promise<Engine> | null = null

/** The real catalog, indexed exactly as the build does (without layouts, which only feed thumbnails). */
export function realEngine(): Promise<Engine> {
  cached ??= (async () => {
    const { catalog } = validateCatalog(await loadRawCatalog(), { today: '2026-11-28' })
    const { files: _files, ...rest } = catalog
    const site: SiteData = {
      ...rest,
      models: catalog.models.map((m) => deriveModel(m, catalog)),
      layouts: {},
      generatedAt: 'test',
    }
    return createEngine(buildSearchData(site))
  })()
  return cached
}
