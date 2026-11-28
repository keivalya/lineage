'use client'

import { useMemo, useState } from 'react'
import { Shell, Slider, Toggle } from '../Shell'
import { ideal, rollout } from '../math/chunking'
import { useWidth } from '../useWidth'
import s from '../explainers.module.css'

const STEPS = 40

export default function ActionChunking({ compact = false }: { compact?: boolean }) {
  const [horizon, setHorizon] = useState(10)
  const [execute, setExecute] = useState(10)
  const [ensemble, setEnsemble] = useState(false)
  const [ref, width] = useWidth<HTMLDivElement>(compact ? 340 : 640)
  const exec = Math.min(execute, horizon)
  const r = useMemo(() => rollout(STEPS, horizon, exec, ensemble), [horizon, exec, ensemble])

  const left = 8
  const top = 22
  const plotW = width - left - 8
  const plotH = compact ? 120 : 190
  const totalH = top + plotH + 20
  const sx = (t: number) => left + (t / (STEPS - 1)) * plotW
  const sy = (v: number) => top + (1 - (v + 1.1) / 2.2) * plotH
  const line = (pts: [number, number][]) => pts.map(([t, v], i) => `${i ? 'L' : 'M'}${sx(t).toFixed(1)},${sy(v).toFixed(1)}`).join('')

  const readout = `${r.queries.length} observations in ${STEPS} steps; the largest jump between consecutive actions is ${r.maxJump.toFixed(2)}.`

  return (
    <Shell
      id="action-chunking"
      compact={compact}
      readout={readout}
      controls={
        <>
          <Slider
            label="Chunk length k"
            value={horizon}
            min={2}
            max={20}
            onChange={(v) => {
              setHorizon(v)
              setExecute((e) => Math.min(e, v))
            }}
          />
          <Slider label="Actions executed per chunk" value={exec} min={1} max={horizon} onChange={setExecute} disabled={ensemble} />
          <Toggle label="Temporal ensembling" checked={ensemble} onChange={setEnsemble} />
        </>
      }
    >
      <div ref={ref}>
        <svg width={width} height={totalH} role="img" aria-label={readout}>
          {r.queries.map((q) => (
            <path key={`q${q}`} d={`M${sx(q)},${top - 10}l-3,-6h6z`} fill="var(--ink)">
              <title>{`observation at step ${q + 1}`}</title>
            </path>
          ))}
          <line x1={left} x2={left + plotW} y1={top + plotH} y2={top + plotH} className={s.axis} />
          {r.chunks.map((c) => {
            const pts = c.actions.map((v, i) => [c.query + i, v] as [number, number]).filter(([t]) => t < STEPS)
            return <path key={`c${c.query}`} d={line(pts)} className={s.faint} style={{ opacity: ensemble ? 0.2 : 0.5 }} />
          })}
          <path d={line(Array.from({ length: STEPS }, (_, t) => [t, ideal(t)]))} className={s.ideal} />
          <path d={line(r.executed.map((v, t) => [t, v]))} className={s.signal} />
          {r.executed.map((v, t) => (
            <circle key={t} cx={sx(t)} cy={sy(v)} r={1.8} fill="var(--ink)" />
          ))}
          {[0, 10, 20, 30, 39].map((t) => (
            <text key={t} x={sx(t)} y={totalH - 4} textAnchor={t === 0 ? 'start' : t === 39 ? 'end' : 'middle'} className={s.tick}>
              {t === 0 ? 'step 1' : t + 1}
            </text>
          ))}
          <text x={left + plotW} y={10} textAnchor="end" className={s.tick}>
            ▾ observation
          </text>
        </svg>
      </div>
    </Shell>
  )
}
