/**
 * The drawn task over time: where the plan is at time t (the hook plays it backwards), and the
 * fingertips, gripper opening and can at a plan position. Shared by the composition and the
 * layout check.
 */
import { CLOSED, GRIP_Y, type V3, type buildPlan, catmull, lerp } from './geometry'

type Span = { start: number; end: number }
type Plan = ReturnType<typeof buildPlan>
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)

export const STEP_NAMES = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']

/** Continuous plan position: 0 = home, k = after action k. The hook plays it backwards from 9. */
export function playhead(t: number, ev: Record<string, Span>): { s: number; rewinding: boolean } {
  if (t < ev.rewind.start) return { s: 9, rewinding: false }
  if (t < ev.rewind.end) return { s: 9 * (1 - easeInOut((t - ev.rewind.start) / (ev.rewind.end - ev.rewind.start))), rewinding: true }
  for (let k = 0; k < 9; k++) {
    const sp = ev[STEP_NAMES[k]]
    if (t < sp.start) return { s: k, rewinding: false }
    if (t < sp.end) return { s: k + (t - sp.start) / (sp.end - sp.start), rewinding: false }
  }
  return { s: 9, rewinding: false }
}

export function stateAt(sc: { plan: Plan }, s: number, linear: boolean) {
  const { steps, states } = sc.plan
  const canStart: V3 = [states[4].tip[0], 0, states[4].tip[2]]
  const canGoal: V3 = [states[8].tip[0], 0, states[8].tip[2]]
  if (s >= 9) return { tip: states[9].tip, grip: states[9].grip, can: canGoal }
  const k = Math.max(0, Math.floor(s))
  const u = s - k
  const st = steps[k]
  const closing = st.gripFrom !== st.gripTo && st.gripTo === CLOSED
  const pu = linear ? u : easeInOut(clamp01(u / (closing ? 0.7 : 1)))
  const gu = st.gripFrom === st.gripTo ? 0 : linear ? u : easeInOut(clamp01(closing ? (u - 0.6) / 0.4 : u))
  const S = states.map((x) => x.tip)
  const tip = catmull(S[Math.max(0, k - 1)], S[k], S[k + 1], S[Math.min(9, k + 2)], pu)
  const grip = lerp(st.gripFrom, st.gripTo, gu)
  const can: V3 = st.holding ? [tip[0], tip[1] - GRIP_Y, tip[2]] : k < 4 ? canStart : canGoal
  return { tip, grip, can }
}
