import { describe, expect, it } from 'vitest'
import { rollout } from '@/components/explainers/math/chunking'
import { binIndices, dct, fastEncode, idct, maxAbsError, trajectory, unbin } from '@/components/explainers/math/dct'
import { diffusionPath, flowPath, meanEndError, samplePairs } from '@/components/explainers/math/flow'
import { ticks } from '@/components/explainers/math/multisystem'

describe('flow matching paths', () => {
  const pairs = samplePairs(40)
  it('are deterministic', () => {
    expect(samplePairs(40)).toEqual(pairs)
  })
  it('land on the data with any number of steps when the path is straight', () => {
    for (const steps of [1, 4, 50]) expect(meanEndError(pairs.map((p) => flowPath(p, steps)), pairs)).toBeLessThan(1e-9)
  })
  it('miss with few steps on a curved path and converge as steps grow', () => {
    const err = (steps: number) => meanEndError(pairs.map((p, i) => diffusionPath(p, steps, i)), pairs)
    expect(err(1)).toBeGreaterThan(err(4))
    expect(err(4)).toBeGreaterThan(err(50))
    expect(err(50)).toBeLessThan(0.05)
  })
})

describe('DCT and tokenization', () => {
  const x = trajectory(50)
  it('round-trips through DCT and inverse DCT', () => {
    expect(maxAbsError(idct(dct(x)), x)).toBeLessThan(1e-9)
  })
  it('bins with small error and one token per step', () => {
    const idx = binIndices(x)
    expect(idx).toHaveLength(50)
    expect(maxAbsError(unbin(idx), x)).toBeLessThan(1 / 255 + 1e-9)
  })
  it('needs fewer non-zero coefficients than steps, with error falling as more are kept', () => {
    const few = fastEncode(x, 4)
    const many = fastEncode(x, 20)
    expect(many.nonZero).toBeLessThan(x.length)
    expect(maxAbsError(many.reconstruction, x)).toBeLessThan(maxAbsError(few.reconstruction, x))
  })
})

describe('chunking', () => {
  it('queries every k steps without ensembling and every step with it', () => {
    expect(rollout(40, 10, 10, false).queries).toHaveLength(4)
    expect(rollout(40, 10, 10, true).queries).toHaveLength(40)
  })
  it('smooths chunk boundaries with temporal ensembling', () => {
    expect(rollout(40, 10, 10, true).maxJump).toBeLessThan(rollout(40, 10, 10, false).maxJump)
  })
})

describe('multi-rate ticks', () => {
  it('counts ticks per second and links fast ticks to the latest slow output', () => {
    const t = ticks(10, 120)
    expect(t.slow).toHaveLength(10)
    expect(t.fast).toHaveLength(120)
    expect(t.fast[13]!.uses).toBe(1)
    expect(t.fast.every((f) => t.slow[f.uses]! <= f.t + 1e-9)).toBe(true)
  })
})
