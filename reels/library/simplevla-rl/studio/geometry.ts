/**
 * The SimpleVLA-RL scene model: a table, a can, a pot with a goal ring beside it, a gripper, and a
 * toy policy that decides each try with four action tokens. The toy is trained with the paper's
 * recipe in miniature (GRPO, §2.3 and §3): groups of 8 tries sampled at temperature 1.6, a reward
 * of 1 or 0 from a geometric success check, advantages (R - mean) / std inside the group, one
 * policy-gradient step on the token logits per group, groups with identical rewards resampled
 * (dynamic sampling), no KL term. It is an illustration of the mechanism, not the paper's model.
 *
 * Everything is deterministic and dependency-free (run it under plain Node to print statistics).
 * World axes: [x right, y up, z toward the camera]; the table is y = 0.
 */
export type V3 = [number, number, number]
export type V2 = [number, number]
export type Rgb = [number, number, number]

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u
export const lerp3 = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
export const smooth = (x: number) => {
  const u = clamp01(x)
  return u * u * (3 - 2 * u)
}
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k]
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const norm = (a: V3): V3 => mul(a, 1 / Math.hypot(a[0], a[1], a[2]))

/** mulberry32: a small seeded PRNG. */
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ----- the scene ------------------------------------------------------------------------------------------------
export const START: V3 = [-1.68, 2.05, 0.92] // the gripper waits here, above the can
export const CAN = { c: [-1.55, 0, 1.0] as V3, r: 0.25, h: 0.6 }
export const POT = { c: [2.35, 0, -0.75] as V3, r: 0.6, h: 0.5 }
export const GOAL = { c: [1.3, 0, 0.45] as V3, r: 0.34 }
export const TABLE = { x0: -4.3, x1: 4.3, z0: -2.9, z1: 2.5 }
const GRIP_Y = 0.32 // the gripper's height when it holds or pushes the can
export const U: V3 = norm([GOAL.c[0] - CAN.c[0], 0, GOAL.c[2] - CAN.c[2]]) // can-to-goal direction on the table
export const N: V3 = [-U[2], 0, U[0]] // across it
export { GRIP_Y }

// ----- the camera: perspective, projected on the CPU into the FlatStage's screen units (120 px each) ---------
export type Cam = { eye: V3; target: V3; f: number; shift: V2 }
export const CAM: Cam = { eye: [0.35, 9.0, 8.4], target: [0.0, 0.5, -0.4], f: 13.0, shift: [0.05, -0.55] }
/** A camera orbiting `target`: azimuth and elevation in degrees, distance d, focal f, screen shift. */
export function orbit(target: V3, az: number, el: number, d: number, f: number, shift: V2): Cam {
  const a = (az * Math.PI) / 180
  const e = (el * Math.PI) / 180
  return { eye: [target[0] + d * Math.cos(e) * Math.sin(a), target[1] + d * Math.sin(e), target[2] + d * Math.cos(e) * Math.cos(a)], target, f, shift }
}
const AIM: V3 = [0.4, 0.8, 0.1]
/** The opening and closing view: close, the scene on a diagonal from the can (front left) to the ring. */
export const CAM_HOOK: Cam = orbit(AIM, -24, 43, 12.2, 20.5, [0.32, 1.2])
/** The practice view: pulled back and lower, so the group strip fits above the arcs. */
export const CAM_CORE: Cam = orbit(AIM, -20, 41, 12.2, 16.5, [0.345, -0.15])
export const mixCam = (a: Cam, b: Cam, u: number): Cam => ({ eye: lerp3(a.eye, b.eye, u), target: lerp3(a.target, b.target, u), f: lerp(a.f, b.f, u), shift: [lerp(a.shift[0], b.shift[0], u), lerp(a.shift[1], b.shift[1], u)] })

export function projector(cam: Cam): (p: V3) => V3 {
  const fwd = norm(sub(cam.target, cam.eye))
  const right = norm(cross(fwd, [0, 1, 0]))
  const up = cross(right, fwd)
  return (p: V3) => {
    const d = sub(p, cam.eye)
    const z = Math.max(0.05, dot(d, fwd))
    return [(cam.f * dot(d, right)) / z + cam.shift[0], (cam.f * dot(d, up)) / z + cam.shift[1], 0]
  }
}
/** Screen units (y up, origin at centre) to pixels. */
export const toPx = (x: number, y: number): V2 => [540 + x * 120, 960 - y * 120]

// ----- tokens ---------------------------------------------------------------------------------------------------
/** Four action tokens decide a try: where the gripper meets the can, how high it carries, where it sets down. */
export const BINS = { contact: 9, carry: 6, px: 9, pz: 9 } as const
export type TokenName = keyof typeof BINS
export const TOKENS: TokenName[] = ['contact', 'carry', 'px', 'pz']
export type Tokens = Record<TokenName, number> // bin indices; fractional values are allowed for the cloud
const CONTACT_STEP = 0.13 // m per contact bin, across the approach
const PLACE_STEP = 0.2 // m per placement bin
const CARRY_STEP = 0.46 // lift height per carry bin; bin 0 slides the can along the table (a push)
export const DEMO: Tokens = { contact: 4, carry: 4, px: 4, pz: 4 }

export const contactOk = (k: number) => Math.abs(k - 4) <= 1.0001
export const placeOff = (t: Tokens): V2 => [(t.px - 4) * PLACE_STEP, (t.pz - 4) * PLACE_STEP]
export const placeOk = (t: Tokens) => Math.hypot(...placeOff(t)) < 0.3
export const success = (t: Tokens) => contactOk(t.contact) && placeOk(t)
export const isPush = (t: Tokens) => t.carry < 0.5

// ----- paths ----------------------------------------------------------------------------------------------------
/** Centripetal-free uniform Catmull-Rom through the control points, n samples. */
function spline(ctrl: V3[], n: number): V3[] {
  const P = [ctrl[0], ...ctrl, ctrl[ctrl.length - 1]]
  const out: V3[] = []
  const segs = ctrl.length - 1
  for (let i = 0; i <= n; i++) {
    const g = (i / n) * segs
    const s = Math.min(segs - 1, Math.floor(g))
    const t = g - s
    const [p0, p1, p2, p3] = [P[s], P[s + 1], P[s + 2], P[s + 3]]
    const t2 = t * t
    const t3 = t2 * t
    const c = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3)
    out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1]), c(p0[2], p1[2], p2[2], p3[2])])
  }
  return out
}

export type Try = {
  tokens: Tokens
  path: V3[] // the gripper's path
  end: V3 // where the can ends (or where the gripper stopped, for a miss), on the table
  ok: boolean
  push: boolean
  missed: boolean
  contactU: number // fraction of the path at which the gripper meets the can
}

/**
 * The gripper's path for a set of tokens. Lifting approaches from above, grasps, carries over an arc
 * and sets the can down; pushing (carry bin 0) comes in low behind the can and slides it. Fractional
 * carry values blend the two, so the cloud can morph smoothly. `jit` adds a small smooth wobble.
 */
export function tryPath(t: Tokens, jit = 0, seed = 0, n = 72): Try {
  const r = rng(seed * 7919 + 17)
  const w = (): V3 => [(r() - 0.5) * jit, (r() - 0.5) * jit * 0.6, (r() - 0.5) * jit]
  const s = smooth(t.carry) // 0 push, 1 lift
  const H = Math.max(t.carry, 0) * CARRY_STEP
  const coff = (t.contact - 4) * CONTACT_STEP
  const Q: V3 = add(add(CAN.c, mul(N, coff)), [0, GRIP_Y, 0]) // where the gripper meets the can
  const above: V3 = add(Q, [0, 1.0, 0])
  const behind: V3 = add(sub(Q, mul(U, 0.46)), [0, 0.02, 0])
  const approach = lerp3(behind, above, s)
  const pre = lerp3(START, approach, 0.55)
  pre[1] = lerp(START[1], approach[1], 0.35) + 0.15 * s
  const [dx, dz] = placeOff(t)
  const P: V3 = [GOAL.c[0] + dx, GRIP_Y, GOAL.c[2] + dz] // the can's centre at the end, at grip height
  const missed = !contactOk(t.contact)
  let ctrl: V3[]
  let end: V3
  if (missed) {
    // The gripper closes on air beside the can and stops.
    const after = lerp3(add(Q, mul(U, 0.32)), add(Q, [0, 0.32, 0]), s)
    ctrl = [START, add(pre, w()), add(approach, w()), Q, after]
    end = [after[0], 0, after[2]]
  } else {
    // Lift: up, over an arc of height H, down onto P. Push: slide low from Q to just behind P.
    const apex = add(lerp3(Q, P, 0.5), [0, H, 0])
    const rise = add(lerp3(Q, P, 0.16), [0, H * 0.72, 0])
    const fall = add(lerp3(Q, P, 0.84), [0, H * 0.72, 0])
    const pushEnd = sub(P, mul(U, CAN.r * 0.9))
    const slide1 = add(lerp3(Q, pushEnd, 0.34), [0, 0.01, 0])
    const slide2 = add(lerp3(Q, pushEnd, 0.67), [0, 0.01, 0])
    const mid1 = lerp3(slide1, rise, s)
    const mid2 = lerp3(add(lerp3(Q, pushEnd, 0.5), [0, 0.01, 0]), apex, s)
    const mid3 = lerp3(slide2, fall, s)
    const last = lerp3(pushEnd, P, s)
    ctrl = [START, add(pre, w()), add(approach, w()), Q, add(mid1, w()), add(mid2, w()), add(mid3, w()), last]
    end = [P[0], 0, P[2]]
  }
  return { tokens: t, path: spline(ctrl, n), end, ok: success(t), push: isPush(t) && !missed, missed, contactU: 3 / (ctrl.length - 1) }
}

// ----- the toy policy -------------------------------------------------------------------------------------------
export type Policy = Record<TokenName, number[]> // logits per token

/** After imitating one demonstration: peaked on the demonstrated bins, loose at the end of the task. */
export function imitationPolicy(): Policy {
  const lg = (p: number[]) => p.map((x) => Math.log(x))
  return {
    contact: lg([0.02, 0.04, 0.09, 0.16, 0.38, 0.16, 0.09, 0.04, 0.02]),
    carry: lg([0.03, 0.03, 0.08, 0.2, 0.5, 0.16]),
    px: lg([0.05, 0.08, 0.12, 0.14, 0.22, 0.14, 0.12, 0.08, 0.05]),
    pz: lg([0.05, 0.08, 0.12, 0.14, 0.22, 0.14, 0.12, 0.08, 0.05]),
  }
}

export function probs(logits: number[], T: number): number[] {
  const m = Math.max(...logits)
  const e = logits.map((l) => Math.exp((l - m) / T))
  const s = e.reduce((a, b) => a + b, 0)
  return e.map((x) => x / s)
}
const pick = (p: number[], u: number) => {
  let c = 0
  for (let i = 0; i < p.length; i++) {
    c += p[i]
    if (u < c) return i
  }
  return p.length - 1
}
/** Continuous inverse CDF: bin i covers [i - 0.5, i + 0.5]; used by the cloud so it morphs smoothly. */
export function quantile(p: number[], u: number): number {
  let c = 0
  for (let i = 0; i < p.length; i++) {
    if (u < c + p[i] || i === p.length - 1) return i - 0.5 + clamp01((u - c) / Math.max(1e-9, p[i]))
    c += p[i]
  }
  return p.length - 1
}

/** Exact success rate of a policy sampled at temperature T. */
export function successRate(pol: Policy, T: number): number {
  const pc = probs(pol.contact, T)
  const px = probs(pol.px, T)
  const pz = probs(pol.pz, T)
  let c = 0
  for (let k = 0; k < 9; k++) if (contactOk(k)) c += pc[k]
  let pl = 0
  for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if (placeOk({ contact: 4, carry: 4, px: i, pz: j })) pl += px[i] * pz[j]
  return c * pl
}
export const pushShare = (pol: Policy, T: number) => probs(pol.carry, T)[0]

export const G = 8 // tries per group (§4.1)
export const T_ROLLOUT = 1.6 // §3.3
export type Group = { tries: Tokens[]; rewards: number[]; adv: number[]; resampled: number }

function sampleTokens(pol: Policy, T: number, r: () => number): Tokens {
  const out = {} as Tokens
  for (const k of TOKENS) out[k] = pick(probs(pol[k], T), r())
  return out
}

/** Eq. 8: (R - mean) / std inside the group (population std, as the formula reads). */
export function advantages(R: number[]): number[] {
  const m = R.reduce((a, b) => a + b, 0) / R.length
  const sd = Math.sqrt(R.reduce((a, b) => a + (b - m) ** 2, 0) / R.length)
  return R.map((x) => (sd > 0 ? (x - m) / sd : 0))
}

/** One policy-gradient step on the logits: d/dlogits log softmax(l / T)[b] = (onehot(b) - p) / T. */
function step(pol: Policy, g: Group, lr: number, T: number): Policy {
  const next = {} as Policy
  for (const k of TOKENS) {
    const p = probs(pol[k], T)
    const grad = p.map(() => 0)
    g.tries.forEach((t, i) => {
      for (let b = 0; b < p.length; b++) grad[b] += (g.adv[i] * ((b === t[k] ? 1 : 0) - p[b])) / T / g.tries.length
    })
    next[k] = pol[k].map((l, b) => l + lr * grad[b])
  }
  return next
}

export type Training = { snapshots: Policy[]; groups: Group[] }

/** One group sampled from `pol`, resampled until its rewards are mixed (dynamic sampling, §3.3). */
function sampleGroup(pol: Policy, r: () => number): Group | null {
  let resampled = 0
  for (let a = 0; a < 40; a++) {
    const tries = Array.from({ length: G }, () => sampleTokens(pol, T_ROLLOUT, r))
    const rewards: number[] = tries.map((t) => (success(t) ? 1 : 0))
    const s = rewards.reduce((x, y) => x + y, 0)
    if (s > 0 && s < G) return { tries, rewards, adv: advantages(rewards), resampled }
    resampled++ // a group of all successes or all failures has zero advantage everywhere
  }
  return null
}

/**
 * Train for `n` groups. groups[k] is sampled from snapshots[k]; snapshots[k + 1] is the policy after
 * it. The first group draws from its own random stream (seedA), the rest from seedB.
 */
export function train(seedA: number, seedB: number, n = 40, lr = 2.4): Training {
  let pol = imitationPolicy()
  const snapshots = [pol]
  const groups: Group[] = []
  const rA = rng(seedA)
  const rB = rng(seedB)
  for (let k = 0; k < n; k++) {
    const g = sampleGroup(pol, k === 0 ? rA : rB)
    if (!g) break
    groups.push(g)
    pol = step(pol, g, lr, T_ROLLOUT)
    snapshots.push(pol)
  }
  return { snapshots, groups }
}

/** Group 1 as drawn: two successes, one lifted and one pushed; failures of both kinds. */
export function firstGroupOk(g: Group | null): boolean {
  if (!g) return false
  const wins = g.tries.filter((t) => success(t))
  if (wins.length !== 2) return false
  if (!(wins.some((t) => t.carry === 0) && wins.some((t) => t.carry >= 3))) return false
  if (g.tries.filter((t) => t.carry === 0).length !== 1) return false // the only push in the group succeeds
  const misses = g.tries.filter((t) => !contactOk(t.contact)).length
  return misses >= 1 && misses <= 3
}

/** The rest of training: converges, keeps both ways of succeeding, and visibly improves group by group. */
export function trainingOk(tr: Training): boolean {
  if (tr.groups.length < 40) return false
  const last = tr.snapshots[tr.snapshots.length - 1]
  const sr = successRate(last, 1)
  const ps = pushShare(last, 1)
  const wins = tr.groups.map((g) => g.rewards.reduce((a, b) => a + b, 0))
  const early = (wins[1] + wins[2] + wins[3]) / 3
  const late = (wins[4] + wins[5] + wins[6]) / 3
  return sr > 0.9 && ps > 0.3 && ps < 0.6 && late > early + 1
}

export function findSeeds(): [number, number] {
  let a = 1
  while (!firstGroupOk(sampleGroup(imitationPolicy(), rng(a)))) a++
  for (let b = 1; b < 50000; b++) if (trainingOk(train(a, b))) return [a, b]
  throw new Error('no acceptable training seed')
}

// ----- the cloud: possible tries under a policy, one fixed set of uniforms per path ------------------------------
export type CloudSeed = { u: Record<TokenName, number>; seed: number }
export function cloudSeeds(n: number, seed = 404): CloudSeed[] {
  const r = rng(seed)
  return Array.from({ length: n }, (_, i) => ({ u: { contact: r(), carry: r(), px: r(), pz: r() }, seed: 1000 + i }))
}
export function cloudTokens(pol: Policy, T: number, c: CloudSeed): Tokens {
  const out = {} as Tokens
  for (const k of TOKENS) out[k] = quantile(probs(pol[k], T), c.u[k])
  return out
}
/** A policy between two snapshots (logits interpolated), for smooth morphs. */
export function mixPolicy(a: Policy, b: Policy, u: number): Policy {
  const out = {} as Policy
  for (const k of TOKENS) out[k] = a[k].map((x, i) => lerp(x, b[k][i], u))
  return out
}

// ----- the run drawn in the reel ---------------------------------------------------------------------------------
/** Found by findSeeds() (checked by reels/studio/out/simplevla-rl/stats.ts); fixed so every frame agrees. */
export const SEED_A = 4
export const SEED_B = 170
let cached: Training | null = null
export function training(): Training {
  if (!cached) cached = train(SEED_A, SEED_B)
  return cached
}
