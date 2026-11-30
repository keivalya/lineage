/**
 * The reels feed: what each slide shows, the order slides come in, and the viewer's own likes and
 * dislikes. Votes never leave the browser; they live in localStorage under VOTES_KEY.
 */

export type FeedItem = {
  id: string
  name: string
  /** The model page, when the reel explains a model in the atlas. */
  href: string | null
  video: string
  poster: string
  seconds: number
  sentence: string
  /** The paper's talk or lecture on YouTube, when the atlas links one. */
  talk: { url: string; title: string; channel: string; label: string } | null
}

export type Vote = 'up' | 'down'
export type Votes = Readonly<Record<string, Vote>>

export const VOTES_KEY = 'lineage.reels.votes'

/**
 * A fresh random order for each visit (Fisher–Yates), with reels the viewer disliked moved to the
 * end and `first` (a shared link's reel) leading.
 */
export function feedOrder<T extends { id: string }>(items: readonly T[], votes: Votes, first?: string | null, random: () => number = Math.random): T[] {
  const shuffled = [...items]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const held = shuffled[i] as T
    shuffled[i] = shuffled[j] as T
    shuffled[j] = held
  }
  const rank = (x: T) => (x.id === first ? 0 : votes[x.id] === 'down' ? 2 : 1)
  return shuffled
    .map((x, i) => ({ x, i }))
    .sort((a, b) => rank(a.x) - rank(b.x) || a.i - b.i)
    .map(({ x }) => x)
}

/** Stored votes, ignoring anything malformed. */
export function parseVotes(raw: string | null): Votes {
  if (!raw) return {}
  try {
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
    return Object.fromEntries(Object.entries(value).filter(([, v]) => v === 'up' || v === 'down')) as Votes
  } catch {
    return {}
  }
}

/** Pressing the active vote again clears it; the other vote replaces it. */
export function toggleVote(votes: Votes, id: string, vote: Vote): Votes {
  const next: Record<string, Vote> = { ...votes }
  if (next[id] === vote) delete next[id]
  else next[id] = vote
  return next
}
