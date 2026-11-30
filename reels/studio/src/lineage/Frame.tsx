/**
 * The Lineage frame around every reel: title, credit and honesty tag in the header; captions timed
 * word by word inside the measured cue spans; Lineage wordmark. Text stays inside the safe areas by
 * construction (fixed bands, max two caption lines, measured at build time by the Python checks).
 */
import React from 'react'
import { AbsoluteFill } from 'remotion'
import { FONT, loadFonts } from './fonts'
import { CAPTION, HEADER, SAFE } from './layout'
import { palette } from './palette'
import { clamp01, type Cue, type Span, useTime } from './timeline'

export type Honesty = Span & { label: string; kind: 'illustration' | 'reported' | 'none' }
export type Header = { title: string; credit: string }

const FADE = 0.16

/** Rises over FADE after its start and falls over FADE after its end; nothing at the reel's edges. */
function fadeIn(t: number, s: Span, total: number) {
  const rise = s.start <= 1e-6 ? 1 : clamp01((t - s.start) / FADE)
  const fall = s.end >= total - 1e-6 ? 1 : clamp01((s.end + FADE - t) / FADE)
  return Math.min(rise, fall)
}

export const Frame: React.FC<{ header: Header; honesty: Honesty[]; cues: Cue[]; duration: number; children?: React.ReactNode }> = ({ header, honesty, cues, duration, children }) => {
  loadFonts()
  const t = useTime()
  // The latest entry that has begun wins, so an outgoing tag or cue never hides the incoming one.
  const current = <T extends Span>(xs: T[]) => [...xs].reverse().find((x) => t >= x.start && t <= x.end + FADE)
  const entry = current(honesty)
  const tag = entry && entry.kind !== 'none' ? entry : undefined
  const prevLabel = entry ? honesty[honesty.indexOf(entry) - 1]?.label : undefined
  const cue = current(cues)
  return (
    <AbsoluteFill style={{ backgroundColor: palette.ground, fontFamily: FONT, color: palette.ink }}>
      {children}
      {/* Header: title, credit, honesty tag on their own lines; wordmark at the right. */}
      <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: HEADER.top, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ fontSize: 40, fontWeight: 620, fontStretch: '135%', letterSpacing: '-0.005em', lineHeight: 1.05 }}>{header.title}</div>
          <div style={{ fontSize: 25, fontWeight: 420, color: palette.muted, fontVariationSettings: "'GRAD' -25" }}>{header.credit}</div>
          {tag && (
            <div style={{ marginTop: 6, fontSize: 22, fontWeight: 520, fontStretch: '80%', color: tag.kind === 'reported' ? palette.ink : palette.muted, opacity: prevLabel === tag.label ? 1 : fadeIn(t, { start: tag.start, end: duration }, duration), display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ width: 14, height: 2, background: tag.kind === 'reported' ? palette.ink : palette.muted, display: 'inline-block' }} />
              {tag.label}
            </div>
          )}
        </div>
        <div style={{ fontSize: 24, fontWeight: 560, fontStretch: '80%', color: palette.muted, paddingTop: 10 }}>Lineage</div>
      </div>
      {/* Captions: words light up across the spoken span of their cue. */}
      {cue && <Caption cue={cue} t={t} total={duration} />}
    </AbsoluteFill>
  )
}

const Caption: React.FC<{ cue: Cue; t: number; total: number }> = ({ cue, t, total }) => {
  const words = cue.text.split(' ')
  // Light words a little ahead of the voice (people read faster than they listen); unlit words stay legible.
  const speak = Math.max(0.3, (cue.end - cue.start) * 0.62)
  const block = fadeIn(t, cue, total)
  return (
    <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: CAPTION.top, height: CAPTION.bottom - CAPTION.top, display: 'flex', alignItems: 'flex-start', justifyContent: 'center' }}>
      <div style={{ maxWidth: SAFE.right - SAFE.left, textAlign: 'center', fontSize: 46, lineHeight: 1.22, fontWeight: 470, letterSpacing: '0.002em', opacity: block, textShadow: `0 0 18px ${palette.ground}, 0 0 4px ${palette.ground}` }}>
        {words.map((w, i) => {
          const at = cue.start + (speak * i) / Math.max(1, words.length)
          const on = clamp01((t - at) / 0.16)
          return (
            <span key={i} style={{ opacity: 0.45 + 0.55 * on, display: 'inline-block', transform: `translateY(${(1 - on) * 6}px)`, marginRight: i < words.length - 1 ? '0.26em' : 0 }}>
              {w}
            </span>
          )
        })}
      </div>
    </div>
  )
}
