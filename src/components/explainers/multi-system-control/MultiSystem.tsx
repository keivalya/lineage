'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Shell, Slider } from '../Shell'
import { ticks } from '../math/multisystem'
import { useReducedMotion, useWidth } from '../useWidth'
import s from '../explainers.module.css'

/** GR00T N1, §1: System 2 at 10 Hz, System 1 at 120 Hz. */
const PRESET = { slow: 10, fast: 120 }
const SLOWDOWN = 4

export default function MultiSystem({ compact = false }: { compact?: boolean }) {
  const [slow, setSlow] = useState(PRESET.slow)
  const [fast, setFast] = useState(PRESET.fast)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState<number | null>(null)
  const reduced = useReducedMotion()
  const [ref, width] = useWidth<HTMLDivElement>(compact ? 340 : 640)
  const t = useMemo(() => ticks(slow, fast, 1), [slow, fast])
  const raf = useRef<number | null>(null)

  useEffect(() => {
    if (!playing || reduced) return
    const start = performance.now()
    const loop = (now: number) => {
      setTime((((now - start) / 1000 / SLOWDOWN) % 1 + 1) % 1)
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current)
    }
  }, [playing, reduced])

  const labelW = compact ? 62 : 80
  const plotW = width - labelW - 6
  const rowH = compact ? 26 : 32
  const y2 = 8
  const y1 = y2 + rowH + (compact ? 30 : 40)
  const totalH = y1 + rowH + 26
  const sx = (sec: number) => labelW + sec * plotW
  const activeSlow = time === null ? -1 : t.slow.findLastIndex((x) => x <= time)
  const activeFast = time === null ? -1 : t.fast.findLastIndex((f) => f.t <= time)
  const ratio = fast / slow
  const readout = `${Number.isInteger(ratio) ? ratio : ratio.toFixed(1)} fast steps for each slow update.`

  return (
    <Shell
      id="multi-system-control"
      compact={compact}
      readout={readout}
      controls={
        <>
          <Slider label="System 2 rate" value={slow} min={1} max={30} onChange={setSlow} format={(v) => `${v} Hz`} />
          <Slider label="System 1 rate" value={fast} min={5} max={200} step={5} onChange={setFast} format={(v) => `${v} Hz`} />
          <button type="button" className={s.button} onClick={() => { setSlow(PRESET.slow); setFast(PRESET.fast) }}>
            GR00T N1 rates
          </button>
          {!reduced && (
            <button
              type="button"
              className={s.button}
              aria-pressed={playing}
              onClick={() => {
                setPlaying((p) => !p)
                if (playing) setTime(null)
              }}
            >
              {playing ? 'Pause' : `Play, ${SLOWDOWN}× slower`}
            </button>
          )}
        </>
      }
    >
      <div ref={ref}>
        <svg width={width} height={totalH} role="img" aria-label={`Over one second, System 2 updates ${slow} times and System 1 acts ${fast} times, each using the latest System 2 output.`}>
          <text x={0} y={y2 + rowH / 2 - 2} className={s.panelLabel}>
            System 2
          </text>
          <text x={0} y={y2 + rowH / 2 + 12} className={s.panelSub}>
            {slow} Hz, plans
          </text>
          <text x={0} y={y1 + rowH / 2 - 2} className={s.panelLabel}>
            System 1
          </text>
          <text x={0} y={y1 + rowH / 2 + 12} className={s.panelSub}>
            {fast} Hz, acts
          </text>
          {t.slow.map((sec, i) => {
            const x0 = sx(sec)
            const x1 = sx(Math.min(1, sec + 1 / slow))
            const on = i === activeSlow
            return (
              <g key={`s${i}`}>
                <rect x={x0} y={y1 - 4} width={x1 - x0} height={rowH + 8} fill={i % 2 ? 'var(--wash)' : 'transparent'} />
                <rect
                  x={x0 + 1}
                  y={y2}
                  width={Math.max(1, x1 - x0 - 2)}
                  height={rowH}
                  rx={2}
                  fill={on ? 'var(--ink)' : 'var(--wash)'}
                  stroke="var(--ink)"
                  strokeWidth={1}
                />
                <line x1={x0 + 1} x2={x0 + 1} y1={y2 + rowH} y2={y1 - 4} stroke="var(--muted)" strokeWidth={1} strokeDasharray="2 3" />
              </g>
            )
          })}
          {t.fast.map((f, i) => (
            <line
              key={`f${i}`}
              x1={sx(f.t)}
              x2={sx(f.t)}
              y1={y1}
              y2={y1 + rowH}
              stroke="var(--ink)"
              strokeWidth={i === activeFast ? 2.5 : 1}
              strokeOpacity={i === activeFast ? 1 : 0.7}
            />
          ))}
          {time !== null && <line x1={sx(time)} x2={sx(time)} y1={y2 - 4} y2={y1 + rowH + 4} stroke="var(--ink)" strokeWidth={1.5} />}
          {[0, 0.25, 0.5, 0.75, 1].map((sec) => (
            <text key={sec} x={sx(sec)} y={totalH - 4} textAnchor={sec === 0 ? 'start' : sec === 1 ? 'end' : 'middle'} className={s.tick}>
              {sec === 0 ? '0 s' : sec === 1 ? '1 s' : `${sec} s`}
            </text>
          ))}
        </svg>
      </div>
    </Shell>
  )
}
