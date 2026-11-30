/**
 * Screen-space overlays shared by every reel: the explanatory label slot under the header, and the
 * evidence chart (one protocol, values as the source reports them, labels on every bar).
 */
import React from 'react'
import { FONT } from './fonts'
import { SAFE, STAGE } from './layout'
import { palette } from './palette'
import { clamp01, easeOut, ramp, type Span } from './timeline'

export type ChartSpec = { head: string; sub: string; rows: { label: string; value: number; display: string; highlight: boolean }[] }

/** One explanatory label (2–7 words) under the header; optional swatch and progress rule. */
export const Label: React.FC<{ text: string; span: Span; t: number; swatch?: { color: string; dashed?: boolean }; progress?: number; accent?: string }> = ({ text, span, t, swatch, progress, accent = palette.diffusion }) => {
  const o = Math.min(clamp01((t - span.start) / 0.25), clamp01((span.end - t) / 0.25))
  if (o <= 0) return null
  return (
    <div style={{ position: 'absolute', left: SAFE.left, top: STAGE.top, fontFamily: FONT, opacity: o, transform: `translateY(${(1 - o) * 8}px)` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 32, fontWeight: 520, fontStretch: '80%', color: palette.ink, letterSpacing: '0.005em' }}>
        {text}
        {swatch && <span style={{ width: 44, height: 0, borderTop: `4px ${swatch.dashed ? 'dashed' : 'solid'} ${swatch.color}`, display: 'inline-block' }} />}
      </div>
      {progress !== undefined && (
        <div style={{ marginTop: 12, width: 300, height: 3, background: palette.hairline, position: 'relative' }}>
          <div style={{ position: 'absolute', inset: 0, width: `${clamp01(progress) * 100}%`, background: accent, boxShadow: `0 0 10px ${accent}` }} />
        </div>
      )}
    </div>
  )
}

/** Reported result: bars on a shared 0–100% scale grow during `bars`. */
export const Chart: React.FC<{ spec: ChartSpec; span: Span; bars: Span; t: number; accent?: string }> = ({ spec, span, bars, t, accent = palette.diffusion }) => {
  const o = Math.min(clamp01((t - span.start - 0.3) / 0.4), clamp01((span.end - t) / 0.35))
  if (o <= 0) return null
  const width = SAFE.right - SAFE.left - 150
  return (
    <div style={{ position: 'absolute', left: SAFE.left, right: 1080 - SAFE.right, top: STAGE.top + 260, fontFamily: FONT, opacity: o }}>
      <div style={{ fontSize: 44, fontWeight: 560, fontStretch: '100%', color: palette.ink, letterSpacing: '-0.005em' }}>{spec.head}</div>
      <div style={{ marginTop: 10, fontSize: 26, color: palette.muted }}>{spec.sub}</div>
      <div style={{ marginTop: 70, display: 'flex', flexDirection: 'column', gap: 46 }}>
        {spec.rows.map((r, i) => {
          const g = ramp(t, bars.start + i * 0.22, bars.start + i * 0.22 + 0.8, easeOut)
          const color = r.highlight ? accent : '#56627D'
          return (
            <div key={r.label}>
              <div style={{ fontSize: 34, fontWeight: 520, fontStretch: '80%', color: r.highlight ? palette.ink : palette.muted }}>{r.label}</div>
              <div style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 20, height: 64 }}>
                <div style={{ width: 3, height: 64, background: palette.hairline }} />
                <div style={{ height: 56, width: Math.max(r.value === 0 ? 3 : 0, width * r.value * g), background: color, boxShadow: r.highlight ? `0 0 28px ${accent}66` : 'none', marginLeft: -20 }} />
                <div style={{ fontSize: 58, fontWeight: 640, color: palette.ink, opacity: clamp01((g - 0.6) / 0.4), fontVariantNumeric: 'tabular-nums' }}>{r.display}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
