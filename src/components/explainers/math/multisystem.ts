/** Tick times for a slow and a fast system over a window, and which slow output each fast tick uses. */
export interface Ticks {
  slow: number[]
  fast: { t: number; uses: number }[]
}

export function ticks(slowHz: number, fastHz: number, seconds = 1): Ticks {
  const slow: number[] = []
  for (let k = 0; k * (1 / slowHz) < seconds - 1e-9; k++) slow.push(k / slowHz)
  const fast: { t: number; uses: number }[] = []
  for (let k = 0; k * (1 / fastHz) < seconds - 1e-9; k++) {
    const t = k / fastHz
    let uses = 0
    for (let i = 0; i < slow.length; i++) if (slow[i]! <= t + 1e-9) uses = i
    fast.push({ t, uses })
  }
  return { slow, fast }
}
