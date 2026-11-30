/**
 * π0.5, composed in Remotion. Visual language: borrowed light (styleframe A), with the atlas of
 * homes (styleframe B) for the problem beat.
 *   hook         the opening frame, also the last: a kitchen it has never seen, the plate over the
 *                sink, the subtask it wrote, faint threads arriving from above into the model's ring;
 *                the task rewinds
 *   problem      the camera rises until the kitchen is one dark tile in a lattice of homes; 104
 *                tiles light, all on screen, the homes in its mobile robots' data; a dashed ring marks this one
 *   core         the lit homes fly up into a small cluster, a band of sources fills above the kitchen
 *                (other robots, web data, labelled steps and coaching) and thousands of threads run
 *                into the ring; each source is named and its threads pulse into the arm, the plate or
 *                the words; the ring writes 'pick up plate', the arm picks it up, writes 'put plate in
 *                the sink' and carries it
 *   evidence     the drawing leaves; Fig. 8 as two groups of bars with their whiskers (the 104-location
 *                value is the figure's line point, its band drawn as an outlined box)
 *   implication  the drawing returns; the band is drawn into the ring and the threads thin to the
 *                opening's: the opening frame
 * Every time comes from out/props.json (measured narration); geometry is geometry.ts, drawing world.tsx.
 */
import { FONT, loadFonts } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { easeInOut, easeOut, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React from 'react'
import { Audio, staticFile } from 'remotion'
import {
  CAM_ATLAS, CAM_KITCHEN, CHUNK_A, CHUNK_B, FIG8, PLATE_HOME, type SourceKind, type V3, WRIST_REST, WRIST_SINK,
  add3, along3, clamp01, lerp, lerpCam, plateUnder, smoothstep,
} from './geometry'
import { PlateTag, SHADOW, STYLES, Subtask } from './styleframes'
import { anchors, PiWorld, type WorldFrame, ZERO_FOCUS } from './world'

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

const FAINT = 0.24 // thread intensity of the opening and closing frame
const STEP1 = 'pick up plate'
const STEP2 = 'put plate in the sink'
const win = (t: number, s: Span, fin = 0.3, fout = 0.3) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))
const frac = (x: number) => x - Math.floor(x)
const bump = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? ((t - at + rise) / rise) ** 2 : Math.exp(-(t - at) / fall))
const all = (v: number): Record<SourceKind, number> => ({ homes: v, robots: v, web: v, words: v })

type Arm = { wrist: V3; grip: number; plate: V3; held: boolean; chunkA: WorldFrame['chunkA']; chunkB: WorldFrame['chunkB'] }
/** The task's end state: the opening and closing frame. */
const END: Arm = { wrist: WRIST_SINK, grip: 0, plate: plateUnder(WRIST_SINK), held: true, chunkA: { from: 0, to: 0, k: 0 }, chunkB: { from: 0, to: 1, k: 1 } }

function armAt(t: number, ev: Record<string, Span>): Arm {
  const rest: Arm = { wrist: WRIST_REST, grip: 1, plate: PLATE_HOME, held: false, chunkA: { from: 0, to: 0, k: 0 }, chunkB: { from: 0, to: 0, k: 0 } }
  if (t < ev.rewind.start) return END
  if (t < ev.rewind.end) {
    // the task plays backwards: carry, release, reach
    const p = ramp(t, ev.rewind.start, ev.rewind.end, easeInOut)
    if (p < 0.6) {
      const v = p / 0.6
      const w = along3(CHUNK_B, 1 - v)
      return { ...END, wrist: w, plate: plateUnder(w), chunkB: { from: 0, to: 1 - v, k: 1 } }
    }
    if (p < 0.72) return { ...rest, wrist: CHUNK_A[CHUNK_A.length - 1], grip: (p - 0.6) / 0.12 }
    return { ...rest, wrist: along3(CHUNK_A, 1 - (p - 0.72) / 0.28) }
  }
  if (t < ev.pick.start) {
    // a small flex as the other robots' threads reach the arm
    const fl = Math.sin(Math.PI * clamp01((t - ev.flex.start) / (ev.flex.end - ev.flex.start)))
    return { ...rest, wrist: add3(WRIST_REST, [0, 0.07 * fl, 0.02 * fl]), grip: 1 - 0.6 * fl }
  }
  if (t < ev.carry.start) {
    const u = clamp01((t - ev.pick.start) / (ev.pick.end - ev.pick.start))
    const reach = easeInOut(clamp01(u / 0.78))
    const grip = 1 - clamp01((u - 0.8) / 0.18)
    const w = along3(CHUNK_A, reach)
    return { wrist: w, grip, plate: grip < 0.5 ? plateUnder(w) : PLATE_HOME, held: grip < 0.5, chunkA: { from: 0, to: reach, k: 1 }, chunkB: { from: 0, to: 0, k: 0 } }
  }
  if (t < ev.carry.end) {
    const v = ramp(t, ev.carry.start, ev.carry.end, easeInOut)
    const w = along3(CHUNK_B, v)
    return { wrist: w, grip: 0, plate: plateUnder(w), held: true, chunkA: { from: 0, to: 1, k: 1 - v }, chunkB: { from: 0, to: v, k: 1 } }
  }
  return END
}

type Resolved = {
  f: WorldFrame
  stage: number
  sub: { text: string; chars: number; alpha: number }
  plateTag: number
  top: { text: string; alpha: number; quote: boolean }[]
}

function resolve(t: number, ev: Record<string, Span>, T: number, labels: Record<string, string[]>): Resolved {
  // ---- camera: the kitchen, a rise to the atlas of homes, and back ----
  const span = (s: Span, a: number, b: number): [number, number] => [lerp(s.start, s.end, a), lerp(s.start, s.end, b)]
  const up = ramp(t, ev.rise.start, ev.rise.end, easeInOut)
  const down = ramp(t, ev.gather.start, ev.gather.end, easeInOut)
  const upE = ramp(t, ...span(ev.rise, 0, 0.62), easeInOut)
  const downE = ramp(t, ...span(ev.gather, 0.4, 1), easeInOut)
  const atlas = up * (1 - down)
  const cam = lerpCam(CAM_KITCHEN, CAM_ATLAS, atlas)
  cam.elev = lerp(CAM_KITCHEN.elev, CAM_ATLAS.elev, upE * (1 - downE))
  const kitchenView = 1 - atlas
  const w = (2 * Math.PI * t) / T
  cam.az += 1.1 * Math.sin(w) * kitchenView
  cam.elev += 0.4 * Math.sin(2 * w) * kitchenView

  const inCore = t >= ev.gather.start && t < ev.chart.start
  const inImpl = t >= ev.back.start
  const arm = armAt(t, ev)

  // ---- the sources ----
  const homesIn = ramp(t, ...span(ev.gather, 0.55, 1), easeOut)
  const othersIn = ramp(t, ev.band.start, ev.band.start + 0.8, easeOut)
  const grow = ramp(t, ev.band.start, ev.band.end, easeOut)
  let band = { ...ZERO_FOCUS }
  let threads = all(FAINT * (1 - ramp(t, ev.rise.start, ev.rise.start + 0.5)))
  let threadGrow = 1
  let focus = { ...ZERO_FOCUS }
  let pulses = { ...ZERO_FOCUS }
  let pulsePhase = frac(t / 0.95)
  let collapse = 0
  let out = { arm: 0.25, words: 0.25, plate: 0 }
  let ring = 1 - ramp(t, ev.rise.start, ev.rise.start + 0.5)
  let ringFlash = 0
  if (inCore) {
    band = { homes: homesIn, robots: othersIn, web: othersIn, words: othersIn }
    threads = { homes: homesIn * grow, robots: othersIn * grow, web: othersIn * grow, words: othersIn * grow }
    threadGrow = grow
    ring = ramp(t, ev.band.start + 0.2, ev.band.start + 0.7)
    const label0: Span = { start: ev.gather.end - 0.25, end: ev.robots.start }
    focus = { homes: 0.55 * win(t, label0), robots: win(t, ev.robots), web: win(t, ev.web), words: win(t, ev.words) }
    pulses = { homes: 0.5 * win(t, label0), robots: win(t, ev.robots), web: win(t, ev.web), words: win(t, ev.words) }
    const tail = ramp(t, ev.model.start, ev.model.start + 0.4)
    pulses = { homes: Math.max(pulses.homes, 0.4 * tail), robots: Math.max(pulses.robots, 0.7 * tail), web: Math.max(pulses.web, 0.7 * tail), words: Math.max(pulses.words, 0.7 * tail) }
    out = {
      arm: 0.25 * ring + 0.75 * win(t, { start: ev.robots.start + 0.3, end: ev.robots.end }, 0.5, 0.5) + 0.75 * win(t, { start: ev.carry.start - 0.2, end: ev.carry.end }, 0.3, 0.3),
      words: 0.25 * ring + 0.75 * win(t, { start: ev.words.start + 0.4, end: ev.write1.end + 0.4 }, 0.5, 0.5) + 0.75 * win(t, { start: ev.write2.start - 0.25, end: ev.write2.end + 0.3 }, 0.25, 0.3),
      plate: win(t, { start: ev.web.start + 0.35, end: ev.web.end }, 0.5, 0.5),
    }
    ringFlash = bump(t, ev.model.start + 0.15, 0.15, 0.45) + 0.4 * bump(t, ev.write1.start + 0.1, 0.1, 0.3) + 0.4 * bump(t, ev.write2.start + 0.1, 0.1, 0.3)
  }
  if (inImpl) {
    const a = ramp(t, ev.absorb.start, ev.absorb.end, easeInOut)
    collapse = a
    band = all(1 - a)
    threads = all(lerp(1, FAINT, a))
    threadGrow = 1
    pulses = all(win(t, ev.absorb, 0.3, 0.5))
    pulsePhase = clamp01((t - ev.absorb.start) / (ev.absorb.end - ev.absorb.start)) * 0.95
    out = { arm: lerp(0.6, 0.25, a), words: lerp(0.6, 0.25, a), plate: 0 }
    ring = 1
    ringFlash = bump(t, ev.absorb.end - 0.35, 0.5, 0.4)
  }
  // after the loop has closed, nothing differs from the opening
  if (t >= ev.loop.start) {
    collapse = 0
    band = { ...ZERO_FOCUS }
    threads = all(FAINT)
    pulses = { ...ZERO_FOCUS }
    out = { arm: 0.25, words: 0.25, plate: 0 }
    ringFlash = 0
    pulsePhase = frac(t / 0.95)
  }

  // ---- the lattice of homes ----
  const lattice = smoothstep(0.05, 0.42, atlas) // the kitchen becomes one tile among many early in the rise
  const litHomes = t < ev.gather.end + 0.1 ? ramp(t, ev.homes.start, ev.homes.end) : 0
  const gather = ramp(t, ev.gather.start, ev.gather.end, (x) => x)
  const centreRing = ramp(t, ev.mark.start, ev.mark.end) * (1 - ramp(t, ev.gather.start, ev.gather.start + 0.4))

  const stage = t < ev.back.start ? 1 - ramp(t, ev.carry.end + 0.02, ev.chart.start - 0.04) : ramp(t, ev.back.start, ev.back.end)
  const away = smoothstep(0.45, 0.75, atlas) // the kitchen is a few pixels wide up there: let the tile stand for it
  const f: WorldFrame = {
    cam,
    t,
    alpha: clamp01(stage),
    kitchen: 1 - away,
    robot: 1 - away,
    wristL: arm.wrist,
    gripL: arm.grip,
    plate: arm.plate,
    plateHeld: arm.held,
    box: ramp(t, ev.box.start, ev.box.end, easeOut) * (1 - ramp(t, ev.pick.start, ev.pick.start + 0.3)),
    chunkA: arm.chunkA,
    chunkB: arm.chunkB,
    lattice,
    litHomes,
    gather,
    centreRing,
    band,
    focus,
    threads,
    grow: threadGrow,
    collapse,
    pulses,
    pulsePhase,
    out,
    ring,
    ringFlash: clamp01(ringFlash),
  }

  // ---- the subtask the model wrote ----
  let sub = { text: STEP2, chars: STEP2.length, alpha: ring }
  if (t >= ev.rewind.start && t < ev.rise.start) sub = { text: STEP2, chars: STEP2.length * (1 - ramp(t, ev.rewind.start, ev.rewind.start + 0.6, (x) => x)), alpha: 1 }
  else if (t >= ev.rise.start && t < ev.write1.start) sub = { text: STEP2, chars: 0, alpha: 0 }
  else if (t >= ev.write1.start && t < ev.write2.start) sub = { text: STEP1, chars: STEP1.length * ramp(t, ev.write1.start, ev.write1.end, (x) => x), alpha: 1 }
  else if (t >= ev.write2.start && t < ev.back.start) sub = { text: STEP2, chars: STEP2.length * ramp(t, ev.write2.start, ev.write2.end, (x) => x), alpha: 1 }
  else if (t >= ev.back.start) sub = { text: STEP2, chars: STEP2.length, alpha: 1 }

  // ---- labels: one at the top at a time ----
  const L = (k: string, i: number) => labels[k]?.[i] ?? ''
  const top = [
    { text: L('hook', 0), alpha: t < ev.rise.start + 0.4 ? 1 - ramp(t, ev.rise.start, ev.rise.start + 0.35) : 0, quote: true },
    { text: L('problem', 0), alpha: win(t, { start: ev.homes.start, end: ev.gather.start + 0.35 }, 0.3, 0.3), quote: false },
    { text: L('core', 0), alpha: win(t, { start: ev.gather.end - 0.25, end: ev.robots.start - 0.02 }, 0.3, 0.25), quote: false },
    { text: L('core', 1), alpha: win(t, { start: ev.robots.start, end: ev.robots.end }, 0.25, 0.25), quote: false },
    { text: L('core', 2), alpha: win(t, { start: ev.web.start, end: ev.web.end }, 0.25, 0.25), quote: false },
    { text: L('core', 3), alpha: win(t, { start: ev.words.start, end: ev.words.end }, 0.25, 0.25), quote: false },
    { text: L('core', 4), alpha: win(t, { start: ev.model.start + 0.05, end: ev.carry.end + 0.05 }, 0.25, 0.3), quote: false },
    { text: L('implication', 0), alpha: t >= ev.back.start ? ramp(t, ev.back.end - 0.1, ev.back.end + 0.25) : 0, quote: true },
  ]
  return { f, stage, sub, plateTag: f.box * (1 - ramp(t, ev.words.start, ev.words.start + 0.3)), top }
}

// ----- overlays -------------------------------------------------------------------------------------
const TopLabel: React.FC<{ text: string; alpha: number; quote: boolean }> = ({ text, alpha, quote }) => {
  if (!text || alpha <= 0.01) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: alpha, transform: `translateY(${(1 - alpha) * 6}px)`, textShadow: SHADOW, fontSize: quote ? 40 : 34, fontWeight: quote ? 500 : 540, fontStretch: quote ? '90%' : '80%', color: palette.ink, letterSpacing: '0.005em', whiteSpace: 'nowrap' }}>
      {text}
    </div>
  )
}

/**
 * Fig. 8 in two groups on one 0-100% scale, whiskers as plotted. One study, one protocol: average
 * task progress over four tasks in the mock test homes. Values are read from the figure (evidence notes).
 */
const Evidence: React.FC<{ t: number; ev: Record<string, Span>; chart: ChartSpec }> = ({ t, ev, chart }) => {
  const span = ev.chart
  const o = Math.min(ramp(t, span.start + 0.1, span.start + 0.45), 1 - ramp(t, span.end - 0.4, span.end - 0.04))
  if (o <= 0) return null
  const fig = [FIG8.other104, FIG8.testPre, FIG8.other104No, FIG8.testNo] // both groups: 104 other homes, then with the test homes
  chart.rows.forEach((r, i) => {
    if (Math.abs(r.value - fig[i].v) > 1e-9) throw new Error('storyboard chart rows no longer match Fig. 8 in geometry.ts')
  })
  const groups = [
    { caption: 'First pre-trained on other robots’ data', rows: [0, 1], bars: ev.bars1, color: palette.field },
    { caption: 'No pre-training on other robots’ data', rows: [2, 3], bars: ev.bars2, color: '#56627D' },
  ]
  const W = 690
  return (
    <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: STAGE.top + 8, fontFamily: FONT, opacity: o }}>
      <div style={{ fontSize: 44, fontWeight: 560, color: palette.ink, letterSpacing: '-0.005em' }}>{chart.head}</div>
      <div style={{ marginTop: 8, fontSize: 26, color: palette.muted }}>{chart.sub}</div>
      {groups.map((g, gi) => {
        const gOn = ramp(t, g.bars.start - 0.35, g.bars.start)
        return (
          <div key={gi} style={{ marginTop: gi === 0 ? 46 : 40, opacity: gOn }}>
            <div style={{ fontSize: 28, fontWeight: 540, fontStretch: '86%', color: palette.muted }}>{g.caption}</div>
            {g.rows.map((ri, i) => {
              const r = chart.rows[ri]
              const v = fig[ri]
              const grow = ramp(t, g.bars.start + i * 0.22, g.bars.start + i * 0.22 + 0.8, easeOut)
              const whisk = clamp01((grow - 0.75) / 0.25)
              const hi = r.highlight
              return (
                <div key={ri} style={{ marginTop: 14 }}>
                  <div style={{ fontSize: 30, fontWeight: 520, fontStretch: '82%', color: hi ? palette.ink : palette.muted }}>{r.label}</div>
                  <div style={{ position: 'relative', marginTop: 8, height: 44, display: 'flex', alignItems: 'center' }}>
                    <div style={{ position: 'absolute', left: 0, top: 0, width: 3, height: 44, background: palette.hairline }} />
                    <div style={{ position: 'absolute', left: 0, top: 5, height: 34, width: Math.max(3, W * v.v * grow), background: g.color, opacity: hi ? 1 : 0.78, boxShadow: hi ? `0 0 22px ${palette.field}55` : 'none' }} />
                    {ri === 0 ? (
                      // the 104-location value is the line's last point; its interval is a shaded band in Fig. 8
                      <div style={{ position: 'absolute', left: W * v.lo, width: W * (v.hi - v.lo), top: -1, height: 46, boxSizing: 'border-box', border: `2px solid rgba(238,241,247,${0.8 * whisk})`, background: `rgba(238,241,247,${0.07 * whisk})` }} />
                    ) : (
                      <>
                        {/* whisker as plotted in Fig. 8 */}
                        <div style={{ position: 'absolute', left: W * v.lo, width: W * (v.hi - v.lo), top: 21, height: 2, background: palette.ink, opacity: 0.85 * whisk }} />
                        <div style={{ position: 'absolute', left: W * v.lo - 1, top: 13, width: 2, height: 18, background: palette.ink, opacity: 0.85 * whisk }} />
                        <div style={{ position: 'absolute', left: W * v.hi - 1, top: 13, width: 2, height: 18, background: palette.ink, opacity: 0.85 * whisk }} />
                      </>
                    )}
                    <div style={{ position: 'absolute', left: W * v.hi + 18, top: -2, fontSize: 40, fontWeight: 640, color: palette.ink, opacity: clamp01((grow - 0.55) / 0.45), fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
      <div style={{ marginTop: 40, fontSize: 25, lineHeight: 1.34, color: palette.muted, opacity: ramp(t, ev.bars1.end + 0.1, ev.bars1.end + 0.6), maxWidth: 840 }}>
        One study with a reduced recipe. All four tasks were in training; the test homes were unseen except by the two “with the test homes” models. 86% is a point on the figure’s line, the rest are bars. Band and whiskers as plotted; the paper does not define them.
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: 120, right: 120, top: 1350, fontFamily: FONT, fontSize: 62, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    The kitchen is new.
    <br />
    Its knowledge is borrowed.
  </div>
)

// ----- the reel ---------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  loadFonts()
  const live = useTime()
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.carry.start + 0.4 : live
  const T = Math.round(timing.duration * 30) / 30 // the rendered length, so the sway closes the loop exactly
  const r = resolve(t, ev, T, props.labels ?? {})
  const a = anchors(r.f)
  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {r.stage > 0.002 && (
        <div style={{ position: 'absolute', inset: 0 }}>
          <PiWorld f={r.f} />
        </div>
      )}
      {r.stage > 0.002 && <Subtask at={a.words} text={r.sub.text} chars={r.sub.chars} alpha={r.sub.alpha * r.stage} />}
      {r.stage > 0.002 && <PlateTag at={a.plate} alpha={r.plateTag * r.stage} />}
      {r.top.map((l, i) => (
        <TopLabel key={i} text={l.text} alpha={l.alpha * (l.quote ? 1 : 1)} quote={l.quote} />
      ))}
      {props.chart && <Evidence t={t} ev={ev} chart={props.chart} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

export default Reel
