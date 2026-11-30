/**
 * The Lineage reel palette for computational art: a near-black ground and a few luminous hues,
 * each with one job across every reel. Action families keep the site's colours (src/styles/tokens.css).
 */
export const palette = {
  ground: '#06080F',
  ink: '#EEF1F7',
  muted: '#8E99AE',
  hairline: '#1A2236',
  field: '#5FD3FF', // vector fields, grids, demonstrations
  ember: '#FF9F45', // trajectories in motion, samples on their way
  diffusion: '#FFD556', // site: --rep-diffusion-stroke
  regression: '#5DDCAF', // site: --rep-regression-stroke
  tokens: '#62B9FB', // site: --rep-tokens-discrete-stroke
  flow: '#FFA056', // site: --rep-flow-stroke
  object: '#F2896B', // physical objects
  noise: '#A98BFF', // pure noise, latent
} as const

export type Palette = typeof palette

/** Linear interpolation between two hex colours, returned as [r, g, b] in 0..1. */
export function mix(a: string, b: string, t: number): [number, number, number] {
  const pa = hex(a)
  const pb = hex(b)
  const u = Math.min(1, Math.max(0, t))
  return [pa[0] + (pb[0] - pa[0]) * u, pa[1] + (pb[1] - pa[1]) * u, pa[2] + (pb[2] - pa[2]) * u]
}

export function hex(c: string): [number, number, number] {
  const n = parseInt(c.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}
