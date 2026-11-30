/**
 * SimpleVLA-RL, composed in Remotion. Visual language: rollouts on a table (styleframe A), with the
 * group strip as the ledger where each try's single bit is compared with its group's average.
 *   hook         frame 0 is the closing frame: a group of eight tries from one start, two ending gold
 *                in the ring (one lifted, one pushed), six slate. Heads retrace them; the two flash
 *   problem      the tries fade; the gripper carries the can along the one blue demonstration; the
 *                imitation cloud grows along it and frays at the end: most endings miss
 *   core         the camera pulls back; the cloud loosens (a hotter sampling temperature); group 1 is
 *                traced; each ending is judged 1 or 0 and the colour floods back along the whole try;
 *                the bits fly up into the strip; the average is drawn and the bars re-hang from it;
 *                the tries above it thicken, the rest thin, and the cloud shifts; later groups flicker
 *                past faster and faster, the average climbs, and the cloud gathers into two bundles
 *   evidence     the drawing has gone; Table 5, LIBERO-Long: four rows on one 0-100% scale
 *   implication  the bundles return; both earn the same 1; the demonstration lies over the lifted
 *                bundle only; the push brightens (labelled: RoboTwin 2.0, observed separately); the
 *                cloud thins back to the opening group of eight
 * Every time comes from out/props.json (measured narration, named events in sheet.json). The toy
 * policy is trained with the paper's recipe in miniature (geometry.ts); the drawing is an illustration.
 */
import { FONT } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { clamp01, easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import { CAM_CORE, CAM_HOOK, cloudSeeds, mixCam, mixPolicy, type Policy, type Rgb, T_ROLLOUT, training, type Try, tryPath } from './geometry'
import { Strip, type StripProps, slotX, slotY } from './strip'
import { STYLES } from './styleframes'
import { C, k3, mixRgb, screenOf, SHADOW, type TryDraw, World, type WorldFrame } from './world'

type Props = {
  poster?: boolean
  styleframe?: string
  header: { title: string; credit: string }
  honesty: Honesty[]
  timing: Timing
  events: Record<string, Span>
  chart: ChartSpec
  labels: Record<string, string[]>
  audio: string | null
}

/** Table 5 (p. 13), LIBERO-Long: the storyboard's chart rows must match these. */
const TABLE5 = [0.173, 0.917, 0.865, 0.985]

// ----- the run drawn in the reel (deterministic, computed once) --------------------------------------------
const TR = training()
const SNAP = TR.snapshots
const SEEDS = cloudSeeds(150)
const G1: Try[] = TR.groups[0].tries.map((t, i) => tryPath(t, 0.12, 5 + i))
const R1 = TR.groups[0].rewards
const GROUPS: Try[][] = TR.groups.map((g, k) => g.tries.map((t, i) => tryPath(t, 0.12, 31 * k + i + 5, 54)))
const NG = TR.groups.length // 40
/** Group 1's strip order: failures first, then successes, each left to right as their endings lie. */
const ORDER1 = G1.map((tr, i) => ({ i, r: R1[i], x: screenOf(CAM_CORE, tr.end)[0] }))
  .sort((a, b) => a.r - b.r || a.x - b.x)
  .map((o) => o.i)
const SLOT1 = ORDER1.reduce<number[]>((acc, tryIdx, slot) => ((acc[tryIdx] = slot), acc), [])

const bump = (t: number, a: number, rise: number, fall: number) => (t < a - rise ? 0 : t < a ? ((t - (a - rise)) / rise) ** 2 : Math.exp(-(t - a) / fall))
/** Two rings spreading from the goal from time a. */
const ripple = (t: number, a: number, dur = 1.0) => [(t - a) / dur, (t - a - 0.22) / dur]
const fade = (t: number, s: Span, rise = 0.25, fall = 0.25) => Math.min(clamp01((t - s.start) / rise), clamp01((s.end - t) / fall))

/** Group 1 as it is in the opening and closing frame. */
function loopDraw(i: number, k = 1): TryDraw {
  const tr = G1[i]
  return tr.ok ? { tr, reveal: 1, head: null, color: C.gold, glow: 1 * k, width: 3.4, end: k } : { tr, reveal: 1, head: null, color: C.slate, glow: 0.5 * k, width: 2.0, end: k }
}
const LOOP_DEMO = 0.28
const LOOP_RING = 0.25

/** Montage: group k (index 1..NG-1) is born at this time; births come faster and faster. */
const ACC = 1.8
const birth = (k: number, m: Span) => m.start + (m.end - m.start) * ((k - 1) / (NG - 1)) ** (1 / ACC)
const montageIndex = (t: number, m: Span) => 1 + (NG - 1) * clamp01((t - m.start) / (m.end - m.start)) ** ACC
const policyAt = (c: number): Policy => {
  const i = Math.min(NG - 1, Math.floor(c))
  return mixPolicy(SNAP[i], SNAP[Math.min(NG, i + 1)], clamp01(c - i))
}

const Reel: React.FC<Props> = (props) => {
  const live = useTime()
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing, labels } = props
  const t = props.poster ? ev.groups.start + 0.75 * (ev.groups.end - ev.groups.start) : live
  const scene = (id: string) => timing.scenes.find((s) => s.id === id)!
  const problem = scene('problem').start
  const core = scene('core').start
  const impl = scene('implication').start
  const chartStart = ev.chart.start

  let f: WorldFrame = { cam: CAM_HOOK, alpha: 1, table: 1, demo: { amount: LOOP_DEMO, reveal: 1, head: null, dashed: 1 }, cloud: null, tries: G1.map((_, i) => loopDraw(i)), ringFlash: LOOP_RING }
  let stage = 1
  let strip: StripProps | null = null

  if (t < problem) {
    // ---- hook: the group retraced; the two successes flash; the failures dim ----
    const rt = ramp(t, ev.retrace.start, ev.retrace.end, easeInOut)
    const on = t >= ev.retrace.start && t < ev.retrace.end
    const arrive = bump(t, ev.retrace.end, 0.06, 0.4)
    const win = bump(t, ev.wins.start + 0.05, 0.08, 0.5)
    const dimK = ramp(t, ev.dim.start, ev.dim.end)
    f.tries = G1.map((tr, i) => {
      const d = loopDraw(i)
      if (tr.ok) {
        d.end = 1 + 1.4 * win
        d.glow = 1 + 0.45 * win
      } else {
        d.glow *= 1 - 0.5 * dimK
        d.end = (1 + 0.4 * arrive) * (1 - 0.45 * dimK)
      }
      if (on) {
        d.head = rt
        d.ghost = 0.4
      }
      return d
    })
    f.ringFlash = LOOP_RING + 0.75 * win
    f.ripples = ripple(t, ev.wins.start + 0.05)
  } else if (t < core) {
    // ---- problem: one demonstration carried by the gripper; the imitation cloud frays ----
    const out = ramp(t, ev.fade1.start, ev.fade1.end)
    f.tries = G1.map((tr, i) => {
      const d = loopDraw(i)
      d.glow *= (1 - out) * (tr.ok ? 1 : 0.5)
      d.end *= (1 - out) * (tr.ok ? 1 : 0.55)
      return d
    })
    const dh = ramp(t, ev.demo.start, ev.demo.end, easeInOut)
    const moving = t >= ev.demo.start && t < ev.demo.end + 0.35
    const contactU = tryPath({ contact: 4, carry: 4, px: 4, pz: 4 }).contactU
    const carried = moving && dh >= contactU ? 1 - ramp(t, ev.demo.end, ev.demo.end + 0.35) : 0
    const solid = ramp(t, ev.demo.start - 0.15, ev.demo.start + 0.3)
    f.demo = { amount: LOOP_DEMO + (1 - LOOP_DEMO) * solid, reveal: 1, head: moving ? dh : null, ghost: carried, dashed: 1 - solid }
    f.can = 1 - 0.75 * carried
    f.grip = moving ? 0 : 1
    if (moving) {
      const demo = tryPath({ contact: 4, carry: 4, px: 4, pz: 4 }, 0, 0, 96)
      f.gripAt = demo.path[Math.round(dh * (demo.path.length - 1))]
    }
    const im = ramp(t, ev.imitate.start, ev.imitate.end, easeInOut)
    const fr = ramp(t, ev.fray.start, ev.fray.end)
    f.cloud = { pol: SNAP[0], T: 1, seeds: SEEDS, amount: im, reveal: im, tint: fr, ends: fr, pushFocus: 0, liftFocus: 0 }
    f.ringFlash = LOOP_RING * (1 - 0.4 * fr)
  } else if (t < impl) {
    // ---- core: practice; one bit per try; the group as its own baseline; group after group ----
    const lo = ramp(t, ev.loosen.start, ev.loosen.end, easeInOut)
    f.cam = mixCam(CAM_HOOK, CAM_CORE, lo)
    const m: Span = ev.groups
    const sh = ramp(t, ev.shift.start, ev.shift.end, easeInOut)
    const cv = ramp(t, ev.converged.start, ev.converged.end + 0.3, easeInOut)
    const inMontage = t >= m.start
    const c = inMontage ? montageIndex(t, m) : sh
    const T = 1 + (T_ROLLOUT - 1) * lo * (1 - cv)
    const traceDim = ramp(t, ev.trace.start - 0.2, ev.trace.start + 0.3) * (1 - ramp(t, m.start, m.start + 0.4))
    f.cloud = {
      pol: inMontage ? policyAt(c) : mixPolicy(SNAP[0], SNAP[1], sh),
      T,
      seeds: SEEDS,
      amount: (1 - 0.45 * traceDim) * (1 + 0.35 * cv),
      tint: Math.max(1 - lo, 0.25 + 0.75 * sh),
      ends: (1 - lo) * 1,
      pushFocus: 0,
      liftFocus: 0,
    }
    f.demo = { amount: LOOP_DEMO + (1 - LOOP_DEMO) * (1 - lo) - 0.08 * lo, reveal: 1, head: null, dashed: lo }

    // group 1: traced, judged, flooded, then thickened or thinned
    const sc = ramp(t, ev.score.start, ev.score.end)
    const fl = ramp(t, ev.flood.start, ev.flood.end, easeInOut)
    const gone = 1 - ramp(t, m.start, m.start + 0.35)
    f.tries = G1.map((tr, i) => {
      const rv = ramp(t, ev.trace.start + 0.07 * i, ev.trace.end - 0.07 * (7 - i), easeInOut)
      const to: Rgb = tr.ok ? C.gold : C.slate
      const glow0 = 0.8
      const glow1 = tr.ok ? 1.0 : 0.5
      const glow2 = tr.ok ? 1.5 : 0.14
      const glow = (fl < 1 ? glow0 + (glow1 - glow0) * fl : glow1 + (glow2 - glow1) * sh) * gone
      const width = tr.ok ? 2.4 + 0.9 * fl + 1.2 * sh : 2.4 - 0.4 * fl - 0.8 * sh
      const win = tr.ok ? bump(t, ev.score.start + 0.12, 0.08, 0.45) : 0
      return {
        tr,
        reveal: rv,
        head: rv > 0 && rv < 1 ? rv : null,
        ghost: 0.22 * (1 - sc),
        color: C.fresh,
        glow: glow * (rv > 0 ? 1 : 0),
        width,
        end: rv >= 1 ? (0.8 + 1.3 * win) * gone * (tr.ok ? 1 : 1 - 0.5 * sh) : 0,
        endColor: mixRgb(C.fresh, to, sc),
        flood: { to, front: 1 - fl },
      }
    })
    // later groups: hairlines that flare and fade, faster and faster
    if (inMontage) {
      const latest = Math.min(NG - 1, Math.floor(c))
      for (let k = 1; k <= latest; k++) {
        const age = t - birth(k, m)
        const life = Math.exp(-age / 0.22) * clamp01(age / 0.04)
        if (life < 0.02) continue
        GROUPS[k].forEach((tr) => {
          f.tries.push({ tr, reveal: 1, head: null, color: tr.ok ? C.gold : C.slate, glow: life * (tr.ok ? 1.3 : 0.7), width: 1, end: life * 0.8, hair: true })
        })
      }
    }
    // the bits fly from the endings into the strip
    const sparks: WorldFrame['sparks'] = []
    const arrive: number[] = []
    ORDER1.forEach((i, slot) => {
      const a = ev.score.start + 0.08 + 0.045 * slot
      const u = ramp(t, a, a + 0.42, easeInOut)
      arrive[slot] = ramp(t, a + 0.36, a + 0.5)
      if (u <= 0 || u >= 1) return
      const [ex, ey] = screenOf(f.cam!, G1[i].end)
      const tx = slotX(slot)
      const ty = slotY(R1[i])
      const cx = (ex + tx) / 2
      const cy = Math.min(ey, ty) - 120
      const ok = R1[i] > 0.5
      for (let j = 0; j < 6; j++) {
        const v = Math.max(0, u - j * 0.045)
        const x = (1 - v) ** 2 * ex + 2 * (1 - v) * v * cx + v * v * tx
        const y = (1 - v) ** 2 * ey + 2 * (1 - v) * v * cy + v * v * ty
        sparks.push({ x, y, c: k3(ok ? C.gold : C.slate, (ok ? 1.3 : 0.9) * (1 - j / 6)), s: (ok ? 22 : 15) * (1 - j / 9) })
      }
    })
    f.sparks = sparks
    f.ringFlash = LOOP_RING + 0.7 * bump(t, ev.score.start + 0.12, 0.08, 0.5) + 0.8 * bump(t, ev.converged.start + 0.1, 0.1, 0.5)
    f.ripples = [...ripple(t, ev.score.start + 0.1), ...ripple(t, ev.converged.start + 0.05, 1.1)]

    // the strip: group 1 (bits, average, re-hang), then each new group's bits
    const sa = ramp(t, ev.score.start - 0.05, ev.score.start + 0.3) * (1 - ramp(t, ev.converged.start + 0.05, ev.converged.end + 0.05))
    if (!inMontage) {
      strip = {
        rewards: ORDER1.map((i) => R1[i]),
        bars: arrive,
        rehang: ramp(t, ev.rehang.start, ev.rehang.end, easeInOut),
        alpha: sa,
        line: ramp(t, ev.avg.start, ev.avg.end),
        signs: ramp(t, ev.rehang.end - 0.25, ev.rehang.end + 0.2),
      }
    } else {
      const latest = Math.min(NG - 1, Math.floor(c))
      const rw = [...TR.groups[latest].rewards].sort((a, b) => a - b)
      strip = { rewards: rw, rehang: 0, alpha: sa, line: 1, counter: `group ${latest + 1}` }
    }
    stage = 1 - ramp(t, chartStart - 0.42, chartStart - 0.04)
    if (t >= chartStart) stage = 0
  } else {
    // ---- implication: the bundles return; the same 1 for both; the push nobody showed ----
    stage = ramp(t, ev.back.start, ev.back.end)
    const lp = ramp(t, ev.loop.start, ev.loop.end, easeInOut)
    const wh = bump(t, ev.whether.start + 0.2, 0.15, 0.55) * (1 - lp)
    const nv = ramp(t, ev.never.start, ev.never.end) * (1 - ramp(t, ev.push.end, ev.loop.start + 0.4))
    const pu = ramp(t, ev.push.start, ev.push.end, easeInOut) * (1 - ramp(t, ev.loop.start, ev.loop.start + 0.6))
    f.cloud = lp >= 1 ? null : { pol: SNAP[NG], T: 1, seeds: SEEDS, amount: (1.25 + 0.6 * wh) * (1 - lp), tint: 1, ends: 0.7 * (1 - lp), pushFocus: pu, liftFocus: 0 }
    f.demo = { amount: LOOP_DEMO + 0.55 * nv - 0.08 * pu * (1 - lp), reveal: 1, head: null, dashed: 1 }
    f.tries = G1.map((_, i) => loopDraw(i, lp))
    f.ringFlash = LOOP_RING + 0.75 * wh
    f.ripples = ripple(t, ev.whether.start + 0.15, 1.1)
  }

  const L = (id: string, i: number) => labels[id]?.[i]
  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {stage > 0.002 && (
        <div style={{ position: 'absolute', inset: 0, opacity: clamp01(stage) }}>
          <World f={f} />
          {strip && <Strip {...strip} />}
        </div>
      )}
      {/* explanatory labels: never more than two at once */}
      <TopLabel t={t} span={{ start: ev.demo.start + 0.1, end: ev.imitate.start + 0.6 }} text={L('problem', 0)} />
      <TopLabel t={t} span={{ start: ev.fray.start - 0.4, end: core - 0.05 }} text={L('problem', 1)} />
      <TopLabel t={t} span={{ start: ev.loosen.start + 0.5, end: ev.score.start - 0.15 }} text={L('core', 0)} />
      <TopLabel t={t} span={{ start: ev.score.start, end: ev.avg.start + 0.4 }} text={L('core', 1)} />
      <TopLabel t={t} span={{ start: ev.rehang.start - 0.3, end: ev.groups.start - 0.02 }} text={L('core', 2)} />
      <TopLabel t={t} span={{ start: ev.never.start, end: ev.loop.start + 0.2 }} text={L('implication', 0)} />
      <TopLabel t={t} span={{ start: ev.push.start - 0.1, end: ev.loop.start + 0.2 }} text={L('implication', 1)} row={1} muted />
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

// ----- overlays -----------------------------------------------------------------------------------
const TopLabel: React.FC<{ t: number; span: Span; text?: string; row?: number; muted?: boolean }> = ({ t, span, text, row = 0, muted }) => {
  const o = fade(t, span)
  if (!text || o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top + row * 50, fontFamily: FONT, opacity: o, transform: `translateY(${(1 - o) * 8}px)`, textShadow: SHADOW, fontSize: row ? 30 : 35, fontWeight: row ? 480 : 540, fontStretch: '82%', color: muted ? palette.muted : palette.ink, letterSpacing: '0.005em', whiteSpace: 'nowrap' }}>
      {text}
    </div>
  )
}

/** Table 5, LIBERO-Long: four rows on one 0-100% scale, in two pairs (one demonstration, fifty). */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(clamp01((t - span.start - 0.3) / 0.35), clamp01((span.end - 0.1 - t) / 0.3))
  if (o <= 0) return null
  chart.rows.forEach((r, i) => {
    if (Math.abs(r.value - TABLE5[i]) > 1e-9) throw new Error('storyboard chart rows no longer match Table 5 (TABLE5 in Reel.tsx)')
  })
  const X0 = SAFE.left
  const BARW = 600
  const rowEv = [ev.row1, ev.row2, ev.row3, ev.row4]
  const grow = (i: number) => ramp(t, rowEv[i].start, rowEv[i].start + 0.8, easeOut)
  const ROW = [550, 684, 850, 984]
  const AXIS = 1104
  const note = ramp(t, ev.note.start, ev.note.end)
  const gold = palette.diffusion
  return (
    <div style={{ position: 'absolute', inset: 0, opacity: o, fontFamily: FONT }}>
      <div style={{ position: 'absolute', left: X0, right: 1080 - SAFE.right, top: STAGE.top + 18 }}>
        <div style={{ fontSize: 44, fontWeight: 600, fontStretch: '92%', color: palette.ink, letterSpacing: '-0.005em' }}>{chart.head}</div>
        <div style={{ marginTop: 10, fontSize: 28, fontWeight: 440, fontStretch: '86%', color: palette.muted }}>{chart.sub}</div>
      </div>
      {chart.rows.map((r, i) => {
        const g = grow(i)
        const rl = i % 2 === 1
        const color = rl ? (r.highlight ? gold : '#B39A4E') : '#56627D'
        return (
          <div key={r.label} style={{ position: 'absolute', left: X0, width: SAFE.right - SAFE.left, top: ROW[i], opacity: clamp01(g * 4) }}>
            <div style={{ fontSize: 32, fontWeight: r.highlight ? 580 : 500, fontStretch: '80%', color: r.highlight ? palette.ink : palette.muted }}>{r.label}</div>
            <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 22, height: 58 }}>
              <div style={{ height: 50, width: Math.max(2, BARW * r.value * g), background: color, boxShadow: r.highlight ? `0 0 26px ${gold}55` : 'none' }} />
              <div style={{ fontSize: r.highlight ? 58 : 50, fontWeight: r.highlight ? 660 : 600, color: r.highlight ? palette.ink : '#C9D0DC', opacity: clamp01((g - 0.55) / 0.45), fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
            </div>
          </div>
        )
      })}
      {/* the shared 0-100% scale under the bars */}
      <div style={{ position: 'absolute', left: X0, top: AXIS, width: BARW, height: 2, background: '#2A3550', opacity: grow(0) }} />
      {[0, 0.5, 1].map((v) => (
        <div key={v} style={{ position: 'absolute', left: X0 + BARW * v - (v === 0 ? 0 : v === 1 ? 70 : 35), width: 70, textAlign: v === 0 ? 'left' : v === 1 ? 'right' : 'center', top: AXIS + 10, fontSize: 24, fontWeight: 460, color: palette.muted, opacity: grow(0) }}>
          {v === 0 ? '0' : `${v * 100}%`}
        </div>
      ))}
      <div style={{ position: 'absolute', left: X0, right: 1080 - SAFE.right, top: AXIS + 56, fontSize: 25, lineHeight: 1.36, fontWeight: 440, fontStretch: '78%', color: palette.muted, opacity: note, whiteSpace: 'nowrap' }}>
        <div>All rows: the paper's own OpenVLA-OFT, rebuilt to output action tokens.</div>
        <div>All four LIBERO suites: 48.9% to 96.9% with RL; 91.0% from all demos.</div>
        <div>RL needs first successes: from 0%, it stayed at 0% (RoboTwin 2.0, Table 7).</div>
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 66, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    One bit per try.
  </div>
)

export default Reel
