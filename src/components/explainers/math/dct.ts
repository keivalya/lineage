/**
 * Orthonormal DCT-II and its inverse, uniform binning, and the FAST-style quantization used by the
 * action tokenization explainer. FAST scales DCT coefficients and rounds them (scale 10 in the paper,
 * §V-B), then compresses with BPE; here "kept coefficients" low-passes before rounding.
 */
export function dct(x: number[]): number[] {
  const n = x.length
  return x.map((_, k) => {
    let s = 0
    for (let i = 0; i < n; i++) s += x[i]! * Math.cos((Math.PI / n) * (i + 0.5) * k)
    return s * Math.sqrt((k === 0 ? 1 : 2) / n)
  })
}

export function idct(c: number[]): number[] {
  const n = c.length
  return c.map((_, i) => {
    let s = 0
    for (let k = 0; k < n; k++) s += c[k]! * Math.sqrt((k === 0 ? 1 : 2) / n) * Math.cos((Math.PI / n) * (i + 0.5) * k)
    return s
  })
}

/** Uniform bins over [lo, hi]; returns bin indices. 256 bins as in RT-2 and OpenVLA. */
export function binIndices(x: number[], bins = 256, lo = -1, hi = 1): number[] {
  return x.map((v) => Math.max(0, Math.min(bins - 1, Math.round(((v - lo) / (hi - lo)) * (bins - 1)))))
}

export function unbin(idx: number[], bins = 256, lo = -1, hi = 1): number[] {
  return idx.map((b) => lo + (b / (bins - 1)) * (hi - lo))
}

export interface FastResult {
  coefficients: number[]
  quantized: number[]
  reconstruction: number[]
  /** Non-zero quantized coefficients among the kept ones: what BPE then compresses. */
  nonZero: number
}

export function fastEncode(x: number[], kept: number, scale = 10): FastResult {
  const coefficients = dct(x)
  const quantized = coefficients.map((c, k) => (k < kept ? Math.round(c * scale) : 0))
  const reconstruction = idct(quantized.map((q) => q / scale))
  return { coefficients, quantized, reconstruction, nonZero: quantized.filter((q) => q !== 0).length }
}

export const maxAbsError = (a: number[], b: number[]) => a.reduce((m, v, i) => Math.max(m, Math.abs(v - b[i]!)), 0)

/** A smooth illustrative action trajectory in [−1, 1]. */
export function trajectory(n: number, seed = 3): number[] {
  const phase = seed * 0.37
  return Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1)
    return 0.62 * Math.sin(2 * Math.PI * (0.9 * t + phase)) + 0.22 * Math.sin(2 * Math.PI * (2.3 * t + 0.4)) + 0.08 * Math.cos(2 * Math.PI * 5.1 * t)
  })
}
