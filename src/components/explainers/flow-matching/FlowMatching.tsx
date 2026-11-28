'use client'

import { useMemo, useState } from 'react'
import { Shell, Slider } from '../Shell'
import { diffusionPath, flowPath, meanEndError, samplePairs, type Pt } from '../math/flow'
import { useWidth } from '../useWidth'
import s from '../explainers.module.css'

const X: [number, number] = [-2.6, 2.6]
const Y: [number, number] = [-2.2, 2.2]

function Panel({
  label,
  sub,
  paths,
  data,
  width,
  height,
  family,
}: {
  label: string
  sub: string
  paths: Pt[][]
  data: Pt[]
  width: number
  height: number
  family: 'diffusion' | 'flow'
}) {
  const top = 34
  const sx = (x: number) => ((Math.max(X[0], Math.min(X[1], x)) - X[0]) / (X[1] - X[0])) * width
  const sy = (y: number) => top + (1 - (Math.max(Y[0], Math.min(Y[1], y)) - Y[0]) / (Y[1] - Y[0])) * (height - top)
  const fill = `var(--rep-${family})`
  const stroke = `var(--rep-${family}-stroke)`
  return (
    <g>
      <text x={0} y={12} className={s.panelLabel}>
        {label}
      </text>
      <text x={0} y={26} className={s.panelSub}>
        {sub}
      </text>
      <rect x={0.5} y={top + 0.5} width={width - 1} height={height - top - 1} fill="none" className={s.axis} />
      {data.map((p, i) => (
        <circle key={i} cx={sx(p[0])} cy={sy(p[1])} r={1.6} className={s.data} />
      ))}
      {paths.map((path, i) => (
        <g key={i}>
          <circle cx={sx(path[0]![0])} cy={sy(path[0]![1])} r={2.2} className={s.noise} />
          <polyline
            points={path.map((p) => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(' ')}
            fill="none"
            stroke={stroke}
            strokeWidth={1.1}
            strokeOpacity={0.6}
            strokeLinejoin="round"
          />
          <circle cx={sx(path.at(-1)![0])} cy={sy(path.at(-1)![1])} r={2.6} fill={fill} stroke={stroke} strokeWidth={1} />
        </g>
      ))}
    </g>
  )
}

export default function FlowMatching({ compact = false }: { compact?: boolean }) {
  const [steps, setSteps] = useState(4)
  const [ref, width] = useWidth<HTMLDivElement>(compact ? 340 : 640)
  const n = compact ? 14 : 26
  const pairs = useMemo(() => samplePairs(n), [n])
  const data = useMemo(() => samplePairs(compact ? 80 : 180, 99).map((p) => p.x1), [compact])
  const diffusion = useMemo(() => pairs.map((p, i) => diffusionPath(p, steps, i + 1)), [pairs, steps])
  const flow = useMemo(() => pairs.map((p) => flowPath(p, steps)), [pairs, steps])
  const errD = meanEndError(diffusion, pairs)
  const errF = meanEndError(flow, pairs)

  const sideBySide = width >= 420
  const gap = 20
  const panelW = sideBySide ? (width - gap) / 2 : width
  const panelH = Math.round(Math.min(panelW * 0.82, compact ? 170 : 300))
  const totalH = sideBySide ? panelH : panelH * 2 + gap
  const stepWord = steps === 1 ? 'step' : 'steps'

  return (
    <Shell
      id="flow-matching"
      compact={compact}
      readout={`After ${steps} ${stepWord}, diffusion samples end ${errD.toFixed(2)} from their data points on average; flow-matching samples end ${errF.toFixed(2)} away.`}
      controls={<Slider label="Integration steps" value={steps} min={1} max={50} onChange={setSteps} />}
    >
      <div ref={ref}>
        <svg
          width={width}
          height={totalH}
          role="img"
          aria-label={`Noise samples moving to data in ${steps} ${stepWord}: diffusion paths curve and end ${errD.toFixed(2)} away on average; flow-matching paths are straight and end ${errF.toFixed(2)} away.`}
        >
          <Panel label="Diffusion" sub="curved path" paths={diffusion} data={data} width={panelW} height={panelH} family="diffusion" />
          <g transform={sideBySide ? `translate(${panelW + gap},0)` : `translate(0,${panelH + gap})`}>
            <Panel label="Flow matching" sub="straight path" paths={flow} data={data} width={panelW} height={panelH} family="flow" />
          </g>
        </svg>
      </div>
    </Shell>
  )
}
