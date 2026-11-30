/**
 * Server-side access to reels through reels/registry.json, the index the reel pipeline writes
 * (`pnpm reels index`). The site shows a reel when the registry marks it shown (validated or
 * published) and its content-hashed assets are present under public/ (the deploy step fetches them
 * from the storage release; `pnpm reels register <id>` copies them for a local build).
 * Import only from server components and route files.
 */
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

export type Reel = {
  id: string
  lineageId: string
  title: string
  video: string
  poster: string
  durationSeconds: number
  transcript: string
  oneSentence: string
  keyFinding: { text: string; evaluationContext: string }
  limitation: string
  hasAudio: boolean
  paperTitle: string
}

type Asset = { sha256: string; bytes: number; site: string | null; release: string | null }
type Entry = {
  reel_id: string
  lineage_id: string
  title: string
  paper_title: string
  shown: boolean
  duration_seconds: number
  one_sentence: string
  key_finding: string
  evaluation_context: string
  limitation: string
  transcript: string
  has_audio: boolean
  assets: { web: Asset; poster: Asset }
}

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? ''
let cache: Map<string, Reel> | null = null

function load(): Map<string, Reel> {
  const file = path.join(process.cwd(), 'reels', 'registry.json')
  const out = new Map<string, Reel>()
  if (!existsSync(file)) return out
  const registry = JSON.parse(readFileSync(file, 'utf8')) as { reels: Entry[] }
  for (const r of registry.reels) {
    const video = r.assets.web.site
    const poster = r.assets.poster.site
    if (!r.shown || !video || !poster) continue
    const present = [video, poster].every((p) => existsSync(path.join(process.cwd(), 'public', p)))
    if (!present) {
      if (process.env.REELS_STRICT) throw new Error(`reel ${r.reel_id} is shown but ${video} is missing; run \`pnpm reels:fetch\` first`)
      continue
    }
    if (out.has(r.lineage_id)) continue // first reel per paper is the primary one
    out.set(r.lineage_id, {
      id: r.reel_id,
      lineageId: r.lineage_id,
      title: r.title,
      video: BASE + video,
      poster: BASE + poster,
      durationSeconds: r.duration_seconds,
      transcript: r.transcript,
      oneSentence: r.one_sentence,
      keyFinding: { text: r.key_finding, evaluationContext: r.evaluation_context },
      limitation: r.limitation,
      hasAudio: r.has_audio,
      paperTitle: r.paper_title,
    })
  }
  return out
}

/** Shown reels keyed by the Lineage id (model, method, concept or foundation) they explain. */
export function getReels(): Map<string, Reel> {
  cache ??= load()
  return cache
}

export const getReel = (lineageId: string): Reel | undefined => getReels().get(lineageId)
