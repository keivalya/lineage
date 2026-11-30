/**
 * Decision Transformer, composed in Remotion. Visual language: strata (styleframe A). Three rooms of
 * a Key-to-Door grid; a dataset of random lattice walks; height is the return-to-go.
 *   hook         the closing picture: a white path straight to the key and the door over a tangle of
 *                random runs, a gold 1 at its start; walkers replay the runs; the path un-writes
 *   problem      a few walkers carry the key to the door and flash (the only reward); a cyan value
 *                light creeps back from the door one step per update, fading before the key
 *   core         every successful run turns gold and rises to height 1 at once (the reward still to
 *                come), the camera tilts; one run is read as a sentence of return, state, action;
 *                the sentence clears, a 1 is written, and the path is generated arrow by arrow along
 *                the upper layer, falling to 0 at the door
 *   evidence     the drawing leaves; Table 6 (10K random runs), five bars ordered by value
 *   implication  the drawing returns and the camera eases back overhead; the 1 brightens: the
 *                opening frame
 * Every time comes from out/props.json (measured narration); the scene model is geometry.ts.
 */
import { FONT, loadFonts } from '@lineage/fonts'
import { Frame, type Honesty } from '@lineage/Frame'
import { SAFE, STAGE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { clamp01, easeInOut, easeOut, linear, ramp, type Span, type Timing, useTime } from '@lineage/timeline'
import React, { useMemo } from 'react'
import { Audio, staticFile } from 'remotion'
import { CAM_TILT, CAM_TOP, lerpCam, makeRuns, PATH_RUN, roomStarts, runLength, type Run } from './geometry'
import { pathTokens, runTokens, Sentence } from './sentence'
import { STYLES, TopLabel } from './styleframes'
import { DTWorld, type WorldFrame } from './world'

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

const win = (t: number, s: Span, fin = 0.3, fout = 0.3) => Math.min(ramp(t, s.start, s.start + fin), 1 - ramp(t, s.end - fout, s.end))
const bump = (t: number, at: number, rise: number, fall: number) => (t < at - rise ? 0 : t < at ? ((t - at + rise) / rise) ** 2 : Math.exp(-(t - at) / fall))
const PATH_LEN = runLength(PATH_RUN)

/** Actions completed by the generated path at path step s (rooms joined by TRANSIT-step glides). */
function actionsDone(s: number): number {
  const st = roomStarts(PATH_RUN)
  const n = PATH_RUN.rooms.map((r) => r.length - 1)
  let done = 0
  for (let k = 0; k < 3; k++) done += clamp01((s - st[k]) / Math.max(1, n[k])) * n[k]
  return done
}

/** The run read aloud in the core: a successful run whose sentence is long enough to scroll. */
function pickRun(runs: Run[]): number {
  let best = -1
  let score = -1
  runs.forEach((r, i) => {
    if (!r.success) return
    const sc = -Math.abs(runLength(r) - 110) // a typical length
    if (sc > score) {
      score = sc
      best = i
    }
  })
  return best
}

function resolve(t: number, p: Props, T: number, runs: Run[], hiRun: number) {
  const ev = p.events
  const stage = p.poster ? 1 : clamp01(1 - ramp(t, ev.chart.start - 0.42, ev.chart.start - 0.02) + ramp(t, ev.back.start, ev.back.end))

  // ---- camera: overhead, tilted for the core, overhead again for the close ----
  const topness = 1 - ramp(t, ev.tilt.start, ev.tilt.end) + ramp(t, ev.untilt.start, ev.untilt.end)
  const base = lerpCam(CAM_TILT, CAM_TOP, clamp01(topness))
  const w = (2 * Math.PI * t) / T
  const sway = 1 - clamp01(topness)
  const cam = { ...base, az: base.az + 1.6 * Math.sin(w) * sway, elev: base.elev + 0.8 * Math.sin(2 * w) * sway }

  // ---- labels on the data: down in the hook's rewind, up again in the core ----
  const lift = t < ev.lift.start ? 1 - ramp(t, ev.rewind.start, ev.rewind.end) : ramp(t, ev.lift.start, ev.lift.end, easeOut)
  const goldMix = t < ev.lift.start ? 1 - ramp(t, ev.rewind.start, ev.rewind.start + 0.7) : ramp(t, ev.lift.start, ev.lift.start + 0.6)

  // ---- walkers replay the dataset ----
  const maxLen = Math.max(...runs.map(runLength))
  const tau = ((t - ev.walk.start) / (ev.walk.end - ev.walk.start)) * maxLen
  const walkAmt = ramp(t, ev.walk.start, ev.walk.start + 0.3) * (1 - ramp(t, ev.walk.end + 0.2, ev.walk.end + 0.7))

  // ---- the value light, one step per update back from the door ----
  const tdAmt = win(t, ev.backup, 0.2, 0.45)
  const front = t >= ev.backup.start ? Math.floor((t - ev.backup.start) * 12) : -1

  // ---- reading one run ----
  const hiLen = hiRun >= 0 ? runLength(runs[hiRun]) : 1
  const readU = ramp(t, ev.read.start + 0.1, ev.read.end - 0.15, linear)
  const hiAmt = win(t, ev.read, 0.25, 0.3)

  // ---- the generated path ----
  let upto = PATH_LEN
  let drop = 1
  if (t >= ev.rewind.start && t < ev.write1.start) {
    drop = 1 - ramp(t, ev.rewind.start, ev.rewind.start + 0.2)
    upto = PATH_LEN * (1 - ramp(t, ev.rewind.start + 0.1, ev.rewind.end))
  } else if (t >= ev.write1.start && t < ev.write2.start) {
    upto = 10 * ramp(t, ev.write1.start, ev.write1.end, linear)
    drop = 0
  } else if (t >= ev.write2.start && t < ev.drop.start) {
    upto = 10 + (PATH_LEN - 10) * ramp(t, ev.write2.start, ev.write2.end, linear)
    drop = 0
  } else if (t >= ev.drop.start) drop = ramp(t, ev.drop.start, ev.drop.end, easeInOut)
  const writing = t >= ev.write1.start && t < ev.drop.end

  // ---- prompt ----
  const prompt = t < ev.ask.start ? 1 - ramp(t, ev.rewind.start, ev.rewind.start + 0.4) : ramp(t, ev.ask.start + 0.1, ev.ask.start + 0.35)
  const pulse = 0.8 * bump(t, ev.ask.start + 0.25, 0.15, 0.4) + 1.0 * bump(t, ev.ask2.start + 0.15, 0.2, 0.6)

  const f: WorldFrame = {
    cam,
    field: {
      lift,
      floor: 0.015 * (1 - 0.25 * tdAmt) * (1 - 0.2 * (writing ? 1 : 0)),
      gold: 0.26 * (0.5 + 0.5 * (1 - clamp01(topness))) * (1 - 0.35 * (writing ? 1 : 0)) * (1 - 0.6 * hiAmt),
      goldMix,
      conn: 0.3,
      td: { front, amount: tdAmt },
      hi: { run: hiRun, amount: hiAmt, head: readU * hiLen },
      alpha: 1,
    },
    rooms: 1,
    key: 1 + 1.4 * bump(t, ev.glint.start + 0.05, 0.05, 0.35),
    door: 1 + 1.3 * bump(t, ev.reward.start + 0.1, 0.15, 0.6) + 1.2 * bump(t, ev.drop.end, 0.15, 0.5),
    walkers: walkAmt > 0 ? { tau, amount: walkAmt } : null,
    path: { upto, drop, alpha: 1 },
    prompt,
    pulse,
    ticks: win(t, { start: ev.tilt.end - 0.35, end: ev.ask.start }, 0.4, 0.3),
    ghost: 1 - clamp01(topness),
    alpha: stage,
  }

  // ---- the sentence band ----
  let band: { toks: ReturnType<typeof pathTokens>; shown: number; alpha: number; arcs: number; bigFirst: boolean } | null = null
  if (hiAmt > 0.01 && t < ev.ask.start) {
    const toks = runTokens(runs[hiRun])
    band = { toks, shown: Math.max(1, readU * toks.length), alpha: hiAmt, arcs: 0, bigFirst: false }
  } else if (t >= ev.ask.start) {
    const toks = pathTokens()
    const steps = t < ev.write1.start ? 0 : actionsDone(upto)
    const shown = Math.min(toks.length - 1, 2 + 3 * steps) + (t >= ev.drop.start ? drop : 0)
    const on = t < ev.chart.start ? ramp(t, ev.ask.start + 0.05, ev.ask.start + 0.3) : 1 - ramp(t, ev.untilt.start + 0.2, ev.untilt.start + 0.9)
    band = { toks, shown: t < ev.write1.start ? ramp(t, ev.ask.start + 0.05, ev.ask.start + 0.3) : shown, alpha: on * stage, arcs: writing ? 0.9 : 0.4, bigFirst: true }
  }

  const L = p.labels ?? {}
  const labels = {
    backup: { text: L.problem?.[0] ?? 'Passed back one step per update', a: win(t, { start: ev.backup.start + 0.2, end: ev.backup.end }, 0.3, 0.3) * stage },
    rtg: { text: L.core?.[0] ?? 'Return-to-go: reward still to come', a: win(t, { start: ev.tilt.end - 0.6, end: ev.ask.start + 0.1 }, 0.35, 0.3) * stage },
    noValue: { text: L.core?.[1] ?? 'No value function, no policy gradient', a: win(t, { start: ev.glint.start + 0.1, end: ev.chart.start - 0.05 }, 0.3, 0.35) * stage },
  }
  return { f, band, labels }
}

// ----- the evidence chart -----------------------------------------------------------------------------------
/** Table 6, 10K row, on one 0-100% scale, ordered by value; the random policy is a hollow reference bar. */
const ResultChart: React.FC<{ spec: ChartSpec; span: Span; bars1: Span; bars2: Span; note: Span; t: number }> = ({ spec, span, bars1, bars2, note, t }) => {
  const o = Math.min(ramp(t, span.start + 0.05, span.start + 0.45), 1 - ramp(t, span.end - 0.45, span.end - 0.05))
  if (o <= 0) return null
  const W = 600
  return (
    <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: STAGE.top + 64, fontFamily: FONT, opacity: o }}>
      <div style={{ fontSize: 44, fontWeight: 560, color: palette.ink, letterSpacing: '-0.005em' }}>{spec.head}</div>
      <div style={{ marginTop: 10, fontSize: 26, lineHeight: 1.3, color: palette.muted, maxWidth: 800 }}>{spec.sub}</div>
      <div style={{ marginTop: 40 }}>
        {spec.rows.map((r, i) => {
          const s = i < 2 ? bars1 : bars2
          const k = i < 2 ? i : i - 2
          const grow = ramp(t, s.start + k * 0.18, s.start + k * 0.18 + 0.75, easeOut)
          const on = ramp(t, s.start - 0.3, s.start)
          const hollow = r.label.startsWith('Random')
          return (
            <div key={i} style={{ marginTop: i === 0 ? 0 : 22, opacity: on }}>
              <div style={{ fontSize: 30, fontWeight: 520, fontStretch: '82%', color: r.highlight ? palette.ink : palette.muted }}>{r.label}</div>
              <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 18, height: 40 }}>
                <div style={{ width: 3, height: 40, background: palette.hairline }} />
                <div
                  style={{
                    marginLeft: -18,
                    height: 34,
                    boxSizing: 'border-box',
                    width: Math.max(3, W * r.value * grow),
                    background: hollow ? 'transparent' : r.highlight ? palette.ink : '#56627D',
                    border: hollow ? `2px dashed ${palette.muted}` : 'none',
                    boxShadow: r.highlight ? '0 0 24px rgba(238,241,247,0.35)' : 'none',
                  }}
                />
                <div style={{ fontSize: 40, fontWeight: 640, color: palette.ink, opacity: clamp01((grow - 0.5) / 0.5), fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
              </div>
            </div>
          )
        })}
      </div>
      <div style={{ marginTop: 34, fontSize: 25, lineHeight: 1.32, color: palette.muted, opacity: ramp(t, note.start, note.end), maxWidth: 830 }}>
        One grid task with a single reward at the door. In the paper’s Gym results (Table 2), CQL scores higher on 5 of 12 datasets.
      </div>
    </div>
  )
}

const PosterTitle: React.FC = () => (
  <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: 1340, fontFamily: FONT, fontSize: 64, lineHeight: 1.08, fontWeight: 620, fontStretch: '125%', color: palette.ink, textShadow: `0 0 24px ${palette.ground}` }}>
    The reward
    <br />
    you ask for.
  </div>
)

// ----- the reel -----------------------------------------------------------------------------------------------
const Reel: React.FC<Props> = (props) => {
  loadFonts()
  const live = useTime()
  const runs = useMemo(() => makeRuns(), [])
  const hiRun = useMemo(() => pickRun(runs), [runs])
  if (props.styleframe && STYLES[props.styleframe]) {
    const S = STYLES[props.styleframe]
    return <S />
  }
  const { events: ev, timing } = props
  const t = props.poster ? ev.drop.start - 0.2 : live
  const T = Math.round(timing.duration * 30) / 30 // the rendered length, so the sway closes the loop exactly
  const r = resolve(t, props, T, runs, hiRun)
  return (
    <Frame header={props.header} honesty={props.honesty} cues={props.poster ? [] : timing.cues} duration={timing.duration}>
      {props.audio && !props.poster && <Audio src={staticFile(props.audio)} />}
      {r.f.alpha > 0.002 && <DTWorld f={r.f} runs={runs} />}
      {r.band && <Sentence toks={r.band.toks} shown={r.band.shown} left={SAFE.left} top={STAGE.top + 64} width={SAFE.right - SAFE.left} alpha={r.band.alpha} arcs={r.band.arcs} bigFirst={r.band.bigFirst} />}
      <TopLabel text={r.labels.backup.text} alpha={r.labels.backup.a} swatch={palette.field} top={STAGE.top - 6} />
      <TopLabel text={r.labels.rtg.text} alpha={r.labels.rtg.a} swatch={palette.diffusion} />
      <TopLabel text={r.labels.noValue.text} alpha={r.labels.noValue.a} />
      {props.chart && <ResultChart spec={props.chart} span={ev.chart} bars1={ev.bars1} bars2={ev.bars2} note={ev.note} t={t} />}
      {props.poster && <PosterTitle />}
    </Frame>
  )
}

export default Reel
