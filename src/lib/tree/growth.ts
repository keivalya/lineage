/** Smooth, monotone density used for the foundation braid's width and strand emergence. */
export function smoothstep(lo: number, hi: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - lo) / (hi - lo)))
  return t * t * (3 - 2 * t)
}

export function foundationGrowth(x: number, releases: readonly number[]): number {
  if (!releases.length) return 0
  return releases.reduce((sum, release) => sum + smoothstep(release - 1.6, release + 1.6, x), 0) / releases.length
}
