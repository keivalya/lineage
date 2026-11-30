/**
 * Screen-space parts of the ACT reel: the decision counter and the evidence columns.
 * Text is fixed to the screen; nothing illustrated shares the frame with the reported result.
 */
import { FONT } from '@lineage/fonts'
import { SAFE } from '@lineage/layout'
import type { ChartSpec } from '@lineage/overlays'
import { palette } from '@lineage/palette'
import { clamp01, easeOut, ramp, type Span } from '@lineage/timeline'
import React from 'react'

/** "Decisions" over a large count, with the chunk size beneath. */
export const Counter: React.FC<{ label: string; value: number; tag: string | null; tagOpacity: number; pop: number; opacity: number; left: number; top: number; accent: string }> = ({ label, value, tag, tagOpacity, pop, opacity, left, top, accent }) => {
  if (opacity <= 0.002) return null
  return (
    <div style={{ position: 'absolute', left, top, fontFamily: FONT, opacity, color: palette.ink }}>
      <div style={{ fontSize: 28, fontWeight: 520, fontStretch: '80%', color: palette.muted, letterSpacing: '0.01em' }}>{label}</div>
      <div style={{ marginTop: 2, fontSize: 104, lineHeight: 1, fontWeight: 600, fontStretch: '112%', fontVariantNumeric: 'tabular-nums', transformOrigin: 'left center', transform: `scale(${1 + 0.08 * pop})`, textShadow: pop > 0.01 ? `0 0 ${24 * pop}px ${accent}` : 'none' }}>{Math.round(value)}</div>
      {tag && (
        <div style={{ marginTop: 10, fontSize: 30, fontWeight: 500, fontStretch: '90%', color: palette.muted, opacity: tagOpacity, fontStyle: 'italic' }}>{tag}</div>
      )}
    </div>
  )
}

/**
 * Reported result as columns on a full 0-100% scale, one per chunk size, in the source's order.
 * `labels`: axis title, then the two axis-end labels.
 */
export const Columns: React.FC<{ spec: ChartSpec; labels: string[]; span: Span; bars: Span; peak: Span; t: number; accent: string }> = ({ spec, labels, span, bars, peak, t, accent }) => {
  const o = Math.min(clamp01((t - span.start - 0.25) / 0.4), clamp01((span.end - t) / 0.3))
  if (o <= 0) return null
  const left = SAFE.left
  const width = SAFE.right - SAFE.left
  const base = 1130
  const full = 430 // px for 100%
  const n = spec.rows.length
  const colW = 104
  const gap = (width - n * colW) / (n - 1)
  const hit = ramp(t, peak.start, peak.start + 0.25) * (1 - 0.5 * ramp(t, peak.start + 0.4, peak.start + 1.2))
  const [axis, closed, open] = labels
  return (
    <div style={{ position: 'absolute', inset: 0, fontFamily: FONT, opacity: o, color: palette.ink }}>
      <div style={{ position: 'absolute', left, top: 400, width, fontSize: 46, fontWeight: 580, letterSpacing: '-0.005em' }}>{spec.head}</div>
      <div style={{ position: 'absolute', left, top: 462, width, fontSize: 28, lineHeight: 1.3, color: palette.muted }}>{spec.sub}</div>
      {/* scale: 0 and 100% hairlines */}
      <div style={{ position: 'absolute', left, top: base - full, width, borderTop: `1px dashed ${palette.hairline}` }} />
      <div style={{ position: 'absolute', left, top: base - full - 34, fontSize: 22, color: palette.muted }}>100%</div>
      <div style={{ position: 'absolute', left, top: base, width, height: 2, background: '#2A3550' }} />
      {spec.rows.map((r, i) => {
        const g = ramp(t, bars.start + i * 0.28, bars.start + i * 0.28 + 0.75, easeOut)
        const x = left + i * (colW + gap)
        const h = Math.max(r.value > 0 ? 3 : 0, full * r.value * g)
        const glow = r.highlight ? 0.55 + 0.45 * hit : 0
        const color = r.highlight ? accent : '#56627D'
        return (
          <React.Fragment key={r.label}>
            <div style={{ position: 'absolute', left: x, top: base - h, width: colW, height: h, background: color, boxShadow: r.highlight ? `0 0 ${30 + 30 * hit}px ${accent}${Math.round(0x55 + 0x40 * glow).toString(16)}` : 'none' }} />
            <div style={{ position: 'absolute', left: x - 30, width: colW + 60, top: base - h - 66, textAlign: 'center', fontSize: r.highlight ? 50 : 42, fontWeight: 640, fontVariantNumeric: 'tabular-nums', color: r.highlight ? palette.ink : '#C9D0DE', opacity: clamp01((g - 0.55) / 0.35), transform: r.highlight ? `scale(${1 + 0.1 * hit})` : 'none' }}>{r.display}</div>
            <div style={{ position: 'absolute', left: x - 20, width: colW + 40, top: base + 16, textAlign: 'center', fontSize: 36, fontWeight: r.highlight ? 620 : 500, fontVariantNumeric: 'tabular-nums', color: r.highlight ? palette.ink : palette.muted }}>{r.label}</div>
          </React.Fragment>
        )
      })}
      <div style={{ position: 'absolute', left, top: base + 70, fontSize: 25, fontStretch: '85%', color: palette.muted }}>{closed}</div>
      <div style={{ position: 'absolute', right: 1080 - SAFE.right, top: base + 70, fontSize: 25, fontStretch: '85%', color: palette.muted, textAlign: 'right' }}>{open}</div>
      <div style={{ position: 'absolute', left, width, top: base + 116, textAlign: 'center', fontSize: 28, fontWeight: 500, color: palette.ink, opacity: 0.85 }}>{axis}</div>
    </div>
  )
}

/**
 * A magnified cross-section of the current step: each overlapping chunk's prediction for this step
 * is a dot sized by its weight (oldest weighted most), and the executed point is their weighted
 * mean, at the centre. Offsets are in world units; `scale` maps them to pixels.
 */
export const Lens: React.FC<{ cx: number; cy: number; r: number; scale: number; dots: { x: number; y: number; w: number }[]; peg: [number, number] | null; opacity: number; caption: string | null; accent: string; calm: string }> = ({ cx, cy, r, scale, dots, peg, opacity, caption, accent, calm }) => {
  if (opacity <= 0.002) return null
  const grow = 0.85 + 0.15 * opacity
  let leader: [number, number, number, number] | null = null
  if (peg) {
    const dx = peg[0] - cx
    const dy = peg[1] - cy
    const d = Math.hypot(dx, dy)
    if (d > r + 30) leader = [cx + (dx / d) * r, cy + (dy / d) * r, peg[0] - (dx / d) * 22, peg[1] - (dy / d) * 22]
  }
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity }}>
      <defs>
        <clipPath id="act-lens">
          <circle cx={cx} cy={cy} r={r - 2} />
        </clipPath>
        <filter id="act-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {leader && <line x1={leader[0]} y1={leader[1]} x2={leader[2]} y2={leader[3]} stroke={palette.muted} strokeWidth={1.5} strokeDasharray="5 6" opacity={0.8} />}
      {peg && leader && <circle cx={peg[0]} cy={peg[1]} r={20} fill="none" stroke={palette.muted} strokeWidth={1.5} opacity={0.8} />}
      <g transform={`translate(${cx} ${cy}) scale(${grow}) translate(${-cx} ${-cy})`}>
        <circle cx={cx} cy={cy} r={r} fill={palette.ground} fillOpacity={0.88} stroke="#3B4763" strokeWidth={2} />
        <g clipPath="url(#act-lens)">
          <line x1={cx - r} y1={cy} x2={cx + r} y2={cy} stroke={palette.hairline} strokeWidth={1.5} />
          <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={palette.hairline} strokeWidth={1.5} />
          {dots.map((d, i) => (
            <line key={`s${i}`} x1={cx + d.x * scale} y1={cy - d.y * scale} x2={cx} y2={cy} stroke={accent} strokeWidth={1} strokeOpacity={0.12 + 0.3 * d.w} />
          ))}
          <g filter="url(#act-glow)">
            {dots.map((d, i) => (
              <circle key={i} cx={cx + d.x * scale} cy={cy - d.y * scale} r={2.5 + 9 * d.w} fill={accent} fillOpacity={0.35 + 0.5 * d.w} />
            ))}
          </g>
          <circle cx={cx} cy={cy} r={11} fill="none" stroke={calm} strokeWidth={3} />
          <circle cx={cx} cy={cy} r={3.5} fill={calm} />
        </g>
      </g>
      {caption && (
        <text x={cx} y={cy + r + 40} textAnchor="middle" fontFamily={FONT} fontSize={26} fontWeight={500} fill={palette.muted} style={{ fontStretch: '85%' }}>
          {caption}
        </text>
      )}
    </svg>
  )
}
