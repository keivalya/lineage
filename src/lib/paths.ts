/**
 * Resolve a fact path like "architecture.components.vlm.params" or
 * "training.pretrain.mixture.droid.share" against a model. Array segments
 * match an element by id, dataset, modality or kind, or by numeric index.
 */
const KEYS = ['id', 'dataset', 'modality', 'kind', 'key'] as const

export function resolvePath(root: unknown, path: string): unknown {
  let cur: unknown = root
  for (const seg of path.split('.')) {
    if (cur === undefined || cur === null) return undefined
    if (Array.isArray(cur)) {
      const hit = cur.find(
        (el) => el !== null && typeof el === 'object' && KEYS.some((k) => (el as Record<string, unknown>)[k] === seg),
      )
      cur = hit ?? (/^\d+$/.test(seg) ? cur[Number(seg)] : undefined)
    } else if (typeof cur === 'object') {
      cur = (cur as Record<string, unknown>)[seg]
    } else {
      return undefined
    }
  }
  return cur
}
