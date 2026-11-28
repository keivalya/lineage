/**
 * Deterministic synthetic shapes for figures marked "illustrative". Seeded, so server and
 * client render identical SVG and screenshots are stable.
 */
export function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 1_000_000) / 1_000_000
  }
}

/** A smooth trajectory of n points in [-1, 1]: a sum of a few low-frequency sines. */
export function smoothCurve(n: number, seed: number): number[] {
  const r = rng(seed)
  const parts = [0, 1, 2].map((k) => ({ f: 0.4 + k * 0.55 + r() * 0.3, p: r() * Math.PI * 2, a: (0.9 - k * 0.28) * (0.6 + r() * 0.4) }))
  const ys = Array.from({ length: n }, (_, i) => {
    const t = i / Math.max(1, n - 1)
    return parts.reduce((s, q) => s + q.a * Math.sin(q.f * Math.PI * 2 * t + q.p), 0)
  })
  const m = Math.max(...ys.map(Math.abs), 1e-6)
  return ys.map((y) => y / m)
}

/** Gaussian-ish noise via averaged uniforms. */
export function noise(n: number, seed: number): number[] {
  const r = rng(seed)
  return Array.from({ length: n }, () => (r() + r() + r() - 1.5) / 0.75)
}

/** Point on the noise → data path at t ∈ [0, 1]. Flow: straight. Diffusion: curved, with shrinking jitter. */
export function denoisePath(clean: number[], start: number[], t: number, kind: 'flow' | 'diffusion', seed: number): number[] {
  if (kind === 'flow') return clean.map((c, i) => (1 - t) * (start[i] ?? 0) + t * c)
  const jitter = noise(clean.length, seed + Math.round(t * 1000))
  const a = Math.sin((t * Math.PI) / 2) ** 2
  return clean.map((c, i) => (1 - a) * (start[i] ?? 0) + a * c + (1 - t) * 0.35 * (jitter[i] ?? 0))
}
