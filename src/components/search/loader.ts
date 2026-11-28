/** Fetches the prebuilt index and docs once, on first open or on prefetch. Lives in the lazy chunk. */
import { createEngine, loadIndex, type Engine } from '@/lib/search/engine'
import type { SearchData } from '@/lib/search/types'

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
let pending: Promise<Engine> | null = null

export function loadSearch(): Promise<Engine> {
  pending ??= Promise.all([
    fetch(`${BASE}/search/index.json`).then((r) => {
      if (!r.ok) throw new Error(`search index: ${r.status}`)
      return r.text()
    }),
    fetch(`${BASE}/search/docs.json`).then((r) => {
      if (!r.ok) throw new Error(`search docs: ${r.status}`)
      return r.json() as Promise<SearchData>
    }),
  ])
    .then(([index, data]) => createEngine(data, loadIndex(index)))
    .catch((e: unknown) => {
      pending = null
      throw e
    })
  return pending
}
