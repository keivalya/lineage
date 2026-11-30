/**
 * FAST geometry and arithmetic, shared by the reel and its styleframes.
 *
 * The drawn motion: one second of a two-joint arm (elbow and shoulder), already normalized to
 * [-1, 1] as FAST's quantile normalization would leave it. Each joint is a few low cosines plus a
 * very small smooth residual, so its spectrum is honest: a few large coefficients and a long tail
 * of tiny ones that rounding removes. Every number the reel shows inside the drawing is computed
 * here from that motion (storyboard simplifications):
 *   bins          256 uniform bins over [-1, 1], one token per joint per step (per-step binning)
 *   coefficients  orthonormal DCT-II of each joint at 800 samples, scaled by 10 and rounded
 *   flattening    low frequencies first, the two joints alternating (elbow, shoulder)
 *   capsules      a schematic byte-pair merge of that sequence into seven tokens
 *
 * Screen units: 120 px per unit, origin at the frame centre, y up (the FlatStage's own units).
 */

export type V2 = [number, number]
export type V3 = [number, number, number]
export type Rgb = [number, number, number]

export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (x: number) => {
  const u = clamp01(x)
  return u * u * (3 - 2 * u)
}
export const toPx = (x: number, y: number): V2 => [540 + x * 120, 960 - y * 120]

// ----- the drawn motion ---------------------------------------------------------------------------
/** Cosine amplitudes, cos(pi k t) on t in [0, 1]: the elbow dips and lifts, the shoulder sweeps down. */
const ELBOW_C = [-0.02, -0.4, 0.3, -0.12, 0.06, -0.03]
const SHOULDER_C = [0.02, 0.52, 0.1, -0.08, 0.03]

const cosSum = (c: number[], t: number) => c.reduce((s, ck, k) => s + ck * Math.cos(Math.PI * k * t), 0)

export const elbow = (t: number) => cosSum(ELBOW_C, t) + 0.006 * (t ** 3 - 0.75 * t ** 2)
export const shoulder = (t: number) => cosSum(SHOULDER_C, t) + 0.006 * (t ** 2 - t ** 4)
export const JOINTS = [elbow, shoulder] as const

// ----- per-step binning ------------------------------------------------------------------------------
export const bin = (v: number) => Math.min(255, Math.max(0, Math.floor(((v + 1) / 2) * 256)))

/** Bin tokens of one joint sampled n times in one second (sample i at (i + 0.5) / n). */
export function bins(f: (t: number) => number, n: number): number[] {
  return Array.from({ length: n }, (_, i) => bin(f((i + 0.5) / n)))
}

// ----- the discrete cosine transform ----------------------------------------------------------------
export const N_DCT = 800

/** Orthonormal DCT-II of x (first `keep` coefficients). */
export function dct(x: number[], keep = x.length): number[] {
  const N = x.length
  const out: number[] = []
  for (let k = 0; k < keep; k++) {
    let s = 0
    for (let n = 0; n < N; n++) s += x[n] * Math.cos((Math.PI * (2 * n + 1) * k) / (2 * N))
    out.push(s * (k === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N)))
  }
  return out
}

export type Spectrum = {
  raw: number[] // 10 x coefficient, before rounding (first KEEP)
  ints: number[] // rounded
  amp: number[] // each cosine's amplitude in curve units: x(t) = sum_k amp_k cos(pi k t)
  ampRounded: number[]
}

export const KEEP = 40
const SCALE = 10

function spectrum(f: (t: number) => number): Spectrum {
  const x = Array.from({ length: N_DCT }, (_, n) => f((n + 0.5) / N_DCT))
  const c = dct(x, KEEP)
  const norm = (k: number) => (k === 0 ? Math.sqrt(1 / N_DCT) : Math.sqrt(2 / N_DCT))
  const raw = c.map((v) => v * SCALE)
  const ints = raw.map((v) => Math.round(v) || 0)
  return { raw, ints, amp: c.map((v, k) => v * norm(k)), ampRounded: ints.map((v, k) => (v / SCALE) * norm(k)) }
}

let _spectra: Spectrum[] | null = null
/** [elbow, shoulder], computed once. */
export function spectra(): Spectrum[] {
  if (!_spectra) _spectra = JOINTS.map(spectrum)
  return _spectra
}

/** Lane j of the waterfall: frequency k = floor(j / 2), joint j % 2 (0 elbow, 1 shoulder): the flattening order. */
export const LANES = 2 * 20
export const laneOf = (j: number) => ({ k: Math.floor(j / 2), joint: j % 2 })

/** The flattened sequence: low frequencies first, joints alternating, up to the last non-zero. */
export function flattened(): { value: number; k: number; joint: number }[] {
  const s = spectra()
  const out: { value: number; k: number; joint: number }[] = []
  for (let j = 0; j < LANES; j++) {
    const { k, joint } = laneOf(j)
    out.push({ value: s[joint].ints[k], k, joint })
  }
  let last = out.length - 1
  while (last > 0 && out[last].value === 0) last--
  return out.slice(0, last + 1)
}

/**
 * The schematic merge: frequent pairs fold into one token each and the run of zeros into one.
 * Capsule i holds flattened indices CAPSULES[i]; the last stands for the zero run. Decoding
 * capsule i adds frequency k = i to the rebuilt motion (the pairs are one frequency of both joints).
 */
export const CAPSULES: number[][] = [[0, 1], [2, 3], [4, 5], [6, 7], [8, 9], [10], []]

/** Rebuilt joint value from the rounded coefficients with frequency below `kMax` (fractional: the last fades in). */
export function partial(joint: number, t: number, kMax: number): number {
  const a = spectra()[joint].ampRounded
  let s = 0
  for (let k = 0; k < a.length; k++) {
    const w = clamp01(kMax - k)
    if (w <= 0) break
    s += w * a[k] * Math.cos(Math.PI * k * t)
  }
  return s
}

// ----- layout ------------------------------------------------------------------------------------------
/** The flat panel: one second of time across, joint value up. */
export const PANEL = { x0: -3.3, x1: 3.3, y0: 1.25, amp: 1.0, axis: 0.02 }
/** The token band under the label slot. */
export const BAND = { y: 3.5, x0: -3.3, x1: 3.3, h: 0.19 }
/** The waterfall: depth recedes up the frame toward a horizon. */
export const FALL = { yFront: -2.0, amp: 1.1, horizon: 5.5, kappa: 0.052, width: 6.8 }

/** Where (t, v) at depth d lands, for tilt u (0 flat panel, 1 waterfall). Depth 0 is the motion itself. */
export function place(t: number, v: number, d: number, u: number): [number, number, number] {
  const fx = lerp(PANEL.x0, PANEL.x1, t)
  const fy = PANEL.y0 + v * PANEL.amp
  const s = 1 / (1 + FALL.kappa * d)
  const wx = (t - 0.5) * FALL.width * s
  const base = FALL.horizon - (FALL.horizon - FALL.yFront) * s
  const wy = base + v * FALL.amp * s
  return [lerp(fx, wx, u), lerp(fy, wy, u), s]
}

// ----- the arm -------------------------------------------------------------------------------------------
export const ARM = { base: [-1.3, -2.55] as V2, l1: 1.5, l2: 1.3, table: -2.79 }

export type ArmPose = { base: V2; shoulder: V2; elbow: V2; wrist: V2; fingers: V2[][]; dir: V2 }

/** Joint values (normalized) to a planar two-link pose with a small parallel gripper. */
export function armPose(qShoulder: number, qElbow: number): ArmPose {
  const th1 = ((64 + 26 * qShoulder) * Math.PI) / 180
  const th2 = ((-80 - 40 * qElbow) * Math.PI) / 180
  const [bx, by] = ARM.base
  const sh: V2 = [bx, by + 0.12]
  const el: V2 = [sh[0] + ARM.l1 * Math.cos(th1), sh[1] + ARM.l1 * Math.sin(th1)]
  const a = th1 + th2
  const dir: V2 = [Math.cos(a), Math.sin(a)]
  const wr: V2 = [el[0] + ARM.l2 * dir[0], el[1] + ARM.l2 * dir[1]]
  const nrm: V2 = [-dir[1], dir[0]]
  const half = 0.09
  const len = 0.17
  const palmA: V2 = [wr[0] + nrm[0] * half, wr[1] + nrm[1] * half]
  const palmB: V2 = [wr[0] - nrm[0] * half, wr[1] - nrm[1] * half]
  const fingers: V2[][] = [
    [palmA, palmB],
    [palmA, [palmA[0] + dir[0] * len, palmA[1] + dir[1] * len]],
    [palmB, [palmB[0] + dir[0] * len, palmB[1] + dir[1] * len]],
  ]
  return { base: [bx, by], shoulder: sh, elbow: el, wrist: wr, fingers, dir }
}

/** Plinth and table under the arm. */
export function armStand(): V2[][] {
  const [bx, by] = ARM.base
  return [
    [[bx - 0.32, ARM.table], [bx - 0.2, by + 0.02], [bx + 0.2, by + 0.02], [bx + 0.32, ARM.table]],
    [[-3.1, ARM.table], [3.1, ARM.table]],
  ]
}

// ----- small helpers -----------------------------------------------------------------------------------
export function circlePts(c: V2, r: number, n = 40): V2[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / n
    return [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)] as V2
  })
}

/** A rounded rectangle outline centred at c (screen units). */
export function capsulePts(c: V2, w: number, h: number, n = 10): V2[] {
  const r = Math.min(h / 2, w / 2)
  const pts: V2[] = []
  const arc = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= n; i++) {
      const a = a0 + (Math.PI / 2) * (i / n)
      pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)])
    }
  }
  arc(c[0] + w / 2 - r, c[1] + h / 2 - r, 0)
  arc(c[0] - w / 2 + r, c[1] + h / 2 - r, Math.PI / 2)
  arc(c[0] - w / 2 + r, c[1] - h / 2 + r, Math.PI)
  arc(c[0] + w / 2 - r, c[1] - h / 2 + r, (3 * Math.PI) / 2)
  pts.push(pts[0])
  return pts
}

/** Centres and widths of the seven capsules in the band. */
export function capsuleSlots(): { c: V2; w: number }[] {
  const widths = CAPSULES.map((g) => (g.length === 2 ? 0.86 : g.length === 1 ? 0.6 : 0.74))
  const gap = 0.12
  const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1)
  let x = -total / 2
  return widths.map((w) => {
    const c: V2 = [x + w / 2, BAND.y]
    x += w + gap
    return { c, w }
  })
}

/** Slots of the flattened integers (and the trailing zeros) across the band. */
export function numeralSlots(count: number): V2[] {
  return Array.from({ length: count }, (_, i) => [lerp(BAND.x0 + 0.2, BAND.x1 - 0.2, i / Math.max(1, count - 1)), BAND.y] as V2)
}

/** Deterministic RNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
