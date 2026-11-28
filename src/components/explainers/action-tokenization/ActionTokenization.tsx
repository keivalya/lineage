'use client'

import { useMemo, useState } from 'react'
import { Segmented, Shell, Slider } from '../Shell'
import { binIndices, fastEncode, maxAbsError, trajectory, unbin } from '../math/dct'
import { useWidth } from '../useWidth'
import s from '../explainers.module.css'

const STEPS = 50

type Tab = 'fast' | 'bins'

export default function ActionTokenization({ compact = false }: { compact?: boolean }) {
  const [tab, setTab] = useState<Tab>('fast')
  const [kept, setKept] = useState(8)
  const [ref, width] = useWidth<HTMLDivElement>(compact ? 340 : 640)
  const x = useMemo(() => trajectory(STEPS), [])
  const bins = useMemo(() => binIndices(x), [x])
  const binned = useMemo(() => unbin(bins), [bins])
  const fast = useMemo(() => fastEncode(x, kept), [x, kept])
  const binErr = maxAbsError(binned, x)
  const fastErr = maxAbsError(fast.reconstruction, x)

  const left = 30
  const plotW = width - left - 4
  const lineH = compact ? 96 : 140
  const lowerTop = lineH + 34
  const lowerH = compact ? 60 : 84
  const totalH = lowerTop + lowerH + 18
  const sx = (i: number) => left + (i / (STEPS - 1)) * plotW
  const sy = (v: number) => 8 + ((1 - (v + 1) / 2) * (lineH - 16))
  const path = (vals: number[]) => vals.map((v, i) => `${i ? 'L' : 'M'}${sx(i).toFixed(1)},${sy(v).toFixed(1)}`).join('')
  const stair = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x0 = sx(Math.max(0, i - 0.5))
        const x1 = sx(Math.min(STEPS - 1, i + 0.5))
        return `${i ? 'L' : 'M'}${x0.toFixed(1)},${sy(v).toFixed(1)}L${x1.toFixed(1)},${sy(v).toFixed(1)}`
      })
      .join('')

  const maxQ = Math.max(1, ...fast.coefficients.map((c) => Math.abs(Math.round(c * 10))))
  const kept_ = kept
  const barW = plotW / STEPS
  const mid = lowerTop + lowerH / 2

  const readout =
    tab === 'bins'
      ? `Binning: ${STEPS} tokens for this dimension, largest error ${binErr.toFixed(3)}.`
      : `FAST: ${fast.nonZero} non-zero coefficients for byte-pair encoding to compress, largest error ${fastErr.toFixed(3)}. Binning needs ${STEPS} tokens.`

  return (
    <Shell
      id="action-tokenization"
      compact={compact}
      readout={readout}
      controls={
        <>
          <Segmented
            label="Tokenizer"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'fast', label: 'FAST' },
              { value: 'bins', label: 'Binning' },
            ]}
          />
          <Slider label="Coefficients kept" value={kept} min={1} max={STEPS} onChange={setKept} disabled={tab === 'bins'} />
        </>
      }
    >
      <div ref={ref}>
        <svg width={width} height={totalH} role="img" aria-label={readout}>
          <line x1={left} x2={left + plotW} y1={sy(0)} y2={sy(0)} className={s.grid} />
          <text x={left - 6} y={sy(1) + 4} textAnchor="end" className={s.tick}>
            1
          </text>
          <text x={left - 6} y={sy(-1) + 4} textAnchor="end" className={s.tick}>
            −1
          </text>
          <path d={path(x)} className={s.signal} />
          {tab === 'bins' ? (
            <path d={stair(binned)} fill="none" stroke="var(--rep-tokens-discrete-stroke)" strokeWidth={1.25} />
          ) : (
            <path d={path(fast.reconstruction)} fill="none" stroke="var(--rep-tokens-learned-stroke)" strokeWidth={1.75} />
          )}
          <text x={left} y={lineH + 18} className={s.panelSub}>
            {tab === 'bins' ? 'One token per step: bin index of 256' : 'DCT coefficients after rounding, low to high frequency'}
          </text>
          {tab === 'bins'
            ? bins.map((b, i) => (
                <rect
                  key={i}
                  x={left + i * barW + 0.5}
                  y={lowerTop + 8}
                  width={Math.max(1, barW - 1.5)}
                  height={lowerH - 16}
                  fill="var(--rep-tokens-discrete)"
                  fillOpacity={0.2 + 0.8 * (b / 255)}
                  stroke="var(--rep-tokens-discrete-stroke)"
                  strokeWidth={0.5}
                >
                  <title>{`step ${i + 1}: bin ${b}`}</title>
                </rect>
              ))
            : fast.coefficients.map((c, i) => {
                const rounded = Math.round(c * 10)
                const kept = i < kept_
                const h = Math.max(rounded === 0 ? 0.75 : 1, (Math.abs(rounded) / maxQ) * (lowerH / 2 - 4))
                const on = kept && rounded !== 0
                return (
                  <rect
                    key={i}
                    x={left + i * barW + 0.5}
                    y={rounded > 0 ? mid - h : mid}
                    width={Math.max(1, barW - 1.5)}
                    height={h}
                    fill={on ? 'var(--rep-tokens-learned)' : 'var(--rule)'}
                    stroke={on ? 'var(--rep-tokens-learned-stroke)' : 'none'}
                    strokeWidth={0.5}
                  >
                    <title>{`coefficient ${i + 1}: ${rounded}${kept ? '' : ', dropped'}`}</title>
                  </rect>
                )
              })}
          <line x1={left} x2={left + plotW} y1={mid} y2={mid} className={s.axis} />
          <text x={left} y={totalH - 2} className={s.tick}>
            step 1
          </text>
          <text x={left + plotW} y={totalH - 2} textAnchor="end" className={s.tick}>
            step {STEPS}
          </text>
        </svg>
      </div>
    </Shell>
  )
}
