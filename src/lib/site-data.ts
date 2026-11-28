/**
 * Server-side access to generated/site.json (run `pnpm gen` first; `pnpm dev` and `pnpm build` do).
 * Import only from server components and route files.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import type { ModelView } from './derive'
import type { SiteData } from './site'

let cache: SiteData | null = null

export function getSite(): SiteData {
  if (!cache) {
    const file = path.join(process.cwd(), 'generated', 'site.json')
    cache = JSON.parse(readFileSync(file, 'utf8')) as SiteData
  }
  return cache
}

export const getModel = (id: string): ModelView | undefined => getSite().models.find((m) => m.id === id)
export const getSource = (id: string) => getSite().sources.find((s) => s.id === id)
export const getDataset = (id: string) => getSite().datasets.find((d) => d.id === id)
export const getOrg = (id: string) => getSite().orgs.find((o) => o.id === id)
export const getConcept = (id: string) => getSite().concepts.find((c) => c.id === id)
