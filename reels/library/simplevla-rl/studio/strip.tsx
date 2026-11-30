/**
 * The group strip: eight bars, one per try, above the table. First each bar is the try's reward
 * (1 or 0, with the numeral under it) and the dashed line is the group's average. Then the bars
 * re-hang from that line, so each shows its advantage, (R - mean) / std (Eq. 8): up for the tries
 * that beat the average, down for the rest, marked + and -. Screen space, so the marks stay crisp.
 */
import { FONT } from '@lineage/fonts'
import { palette } from '@lineage/palette'
import { clamp01 } from '@lineage/timeline'
import React from 'react'
import { advantages } from './geometry'
import { SHADOW } from './world'

export const STRIP = { top: 436, height: 196, left: 244, width: 600 }
const UNIT = 112 // px per reward unit
const ADV = 40 // px per advantage unit
export const BASE = STRIP.top + STRIP.height - 34 // the reward-0 line
const SLOT = STRIP.width / 8
const BARW = SLOT * 0.5
/** The centre of slot i, in px. */
export const slotX = (i: number) => STRIP.left + SLOT * (i + 0.5)
/** Where the top of slot i's reward bar sits (1) or its baseline tick (0). */
export const slotY = (r: number) => BASE - r * UNIT

export type StripProps = {
  rewards: number[] // in slot order
  rehang: number // 0 rewards, 1 advantages
  alpha: number
  bars?: number[] // per-slot growth 0..1 (bits arriving)
  line: number // the average line's opacity
  lineLabel?: string
  counter?: string | null
  signs?: number
}

export const Strip: React.FC<StripProps> = ({ rewards, rehang, alpha, bars, line, lineLabel = 'average', counter = null, signs = 0 }) => {
  if (alpha <= 0.003) return null
  const n = rewards.length
  const mean = rewards.reduce((a, b) => a + b, 0) / n
  const adv = advantages(rewards)
  const lineY = BASE - mean * UNIT
  const gold = palette.diffusion
  const slate = '#66718D'
  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, opacity: alpha, fontFamily: FONT, pointerEvents: 'none' }}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {/* the reward-0 baseline fades as the bars re-hang */}
        <line x1={STRIP.left - 8} x2={STRIP.left + STRIP.width + 8} y1={BASE} y2={BASE} stroke={palette.muted} strokeWidth={1.5} opacity={0.5 * (1 - rehang)} />
        {rewards.map((r, i) => {
          const g = bars ? clamp01(bars[i]) : 1
          if (g <= 0.003) return null
          const x = slotX(i) - BARW / 2
          const ok = r > 0.5
          // reward bar: from BASE up to r; advantage bar: from the average line by adv
          const y0 = BASE + (lineY - BASE) * rehang
          const h = (ok ? UNIT : 0) * (1 - rehang) * g + adv[i] * ADV * rehang
          const top = h >= 0 ? y0 - h : y0
          const tick = !ok && rehang < 0.05
          return tick ? (
            <rect key={i} x={x} y={BASE - 3} width={BARW} height={3} fill={slate} opacity={g} />
          ) : (
            <rect key={i} x={x} y={top} width={BARW} height={Math.max(2, Math.abs(h))} fill={ok ? gold : slate} style={{ filter: ok ? `drop-shadow(0 0 8px ${gold}88)` : undefined }} />
          )
        })}
        {/* the group's average: dashed */}
        <line x1={STRIP.left - 8} x2={STRIP.left + STRIP.width + 8} y1={lineY} y2={lineY} stroke={palette.ink} strokeWidth={2} strokeDasharray="7 7" opacity={0.85 * line} />
      </svg>
      {/* 1 or 0 under each bar while the bars show rewards */}
      {rewards.map((r, i) => (
        <div key={i} style={{ position: 'absolute', left: slotX(i) - 20, width: 40, top: BASE + 6, textAlign: 'center', fontSize: 30, fontWeight: 620, color: r > 0.5 ? gold : palette.muted, opacity: clamp01((bars ? bars[i] : 1) * (1 - rehang * 1.6)), fontVariantNumeric: 'tabular-nums', textShadow: SHADOW }}>
          {r > 0.5 ? '1' : '0'}
        </div>
      ))}
      {/* + and - for the sign of each advantage once re-hung */}
      {signs > 0.01 &&
        rewards.map((r, i) => {
          const up = adv[i] > 0
          const y = up ? lineY - adv[i] * ADV - 40 : lineY - adv[i] * ADV + 4
          return (
            <div key={`s${i}`} style={{ position: 'absolute', left: slotX(i) - 20, width: 40, top: y, textAlign: 'center', fontSize: 34, fontWeight: 600, color: up ? gold : palette.muted, opacity: signs, textShadow: SHADOW }}>
              {up ? '+' : '−'}
            </div>
          )
        })}
      {line > 0.01 && <div style={{ position: 'absolute', left: STRIP.left + STRIP.width + 18, top: lineY - 17, fontSize: 26, fontWeight: 520, fontStretch: '85%', color: palette.ink, textShadow: SHADOW, whiteSpace: 'nowrap', opacity: line }}>{lineLabel}</div>}
      {counter && <div style={{ position: 'absolute', right: 1080 - STRIP.left + 18, top: BASE - 18, fontSize: 26, fontWeight: 520, fontStretch: '85%', color: palette.muted, textShadow: SHADOW, whiteSpace: 'nowrap', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{counter}</div>}
    </div>
  )
}
