/**
 * Timing helpers. Everything is in seconds of the measured timing plan (out/timing.json), so the
 * picture changes when the voice does. Events come from the reel's sheet.json, resolved by Python.
 */
import { useCurrentFrame, useVideoConfig } from 'remotion'

export type Cue = { index: number; scene: string; start: number; end: number; text: string }
export type Window = { id: string; start: number; end: number }
export type Timing = { duration: number; scenes: Window[]; cues: Cue[] }
export type Span = { start: number; end: number }

export function useTime(): number {
  const frame = useCurrentFrame()
  const { fps } = useVideoConfig()
  return frame / fps
}

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))

/** 0 before a, 1 after b, eased in between. */
export function ramp(t: number, a: number, b: number, ease: (x: number) => number = easeInOut): number {
  if (b <= a) return t >= a ? 1 : 0
  return ease(clamp01((t - a) / (b - a)))
}

export const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)
export const easeIn = (x: number) => x * x * x
export const linear = (x: number) => x

export function cuesOf(timing: Timing, scene: string): Cue[] {
  return timing.cues.filter((c) => c.scene === scene)
}

export function windowOf(timing: Timing, scene: string): Window {
  const w = timing.scenes.find((s) => s.id === scene)
  if (!w) throw new Error(`no scene ${scene} in timing`)
  return w
}
