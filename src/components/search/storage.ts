/** Per-viewer conveniences in localStorage. Every access is guarded: the panel works when storage throws. */
const RECENT_QUERIES = 'lineage-recent-queries'
const RECENT_MODELS = 'lineage-recent-models'
export const COMPARE_TRAY = 'lineage-compare'
const MAX_RECENT = 8
export const MAX_COMPARE = 4

function read(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? '[]') as unknown
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

function write(key: string, list: string[]) {
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // storage blocked or full: recents are a convenience only
  }
}

const push = (key: string, item: string, max: number) => write(key, [item, ...read(key).filter((x) => x !== item)].slice(0, max))

export const recentQueries = () => read(RECENT_QUERIES)
export const recentModels = () => read(RECENT_MODELS)
export const rememberQuery = (q: string) => q.trim() && push(RECENT_QUERIES, q.trim(), MAX_RECENT)
export const rememberModel = (id: string) => push(RECENT_MODELS, id, MAX_RECENT)
export const compareTray = () => read(COMPARE_TRAY)

/** Adds a model to the compare tray; returns the tray, or null when it is already full. */
export function addToCompare(id: string): string[] | null {
  const tray = read(COMPARE_TRAY)
  if (tray.includes(id)) return tray
  if (tray.length >= MAX_COMPARE) return null
  const next = [...tray, id]
  write(COMPARE_TRAY, next)
  return next
}
