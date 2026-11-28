'use client'

import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ACTION_FAMILY } from '@/lib/derive'
import type { ArchLayout, ArchNode } from '@/lib/layout/types'
import { ACTION_REP_LABEL, STAGE_LABEL } from '@/lib/labels'
import type { PageData } from '@/lib/page-types'
import { hasValue } from '@/schema'
import { ConceptTerm } from '../primitives/ConceptTerm'
import { SourceText } from '../primitives/SourceText'
import { FactDetails } from '../primitives/FactValue'
import { OverlayTip, useOverlay } from '../primitives/Tip'
import styles from './figures.module.css'

const usePrefersReducedMotion = () => {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    sync()
    mq.addEventListener('change', sync)
    return () => mq.removeEventListener('change', sync)
  }, [])
  return reduced
}

/** Order nodes into forward-pass steps: inputs first, then by longest path from an input. */
function passSteps(layout: ArchLayout): string[][] {
  const leaves = layout.nodes.filter((n) => !n.compound)
  const ids = new Set(leaves.map((n) => n.id))
  const incoming = new Map<string, string[]>()
  for (const e of layout.edges) if (ids.has(e.to) && ids.has(e.from)) incoming.set(e.to, [...(incoming.get(e.to) ?? []), e.from])
  const depth = new Map<string, number>()
  const visit = (id: string, seen: Set<string>): number => {
    if (depth.has(id)) return depth.get(id)!
    if (seen.has(id)) return 0
    seen.add(id)
    const d = Math.max(-1, ...(incoming.get(id) ?? []).map((p) => visit(p, seen))) + 1
    depth.set(id, d)
    return d
  }
  leaves.forEach((n) => visit(n.id, new Set()))
  const steps: string[][] = []
  for (const [id, d] of depth) (steps[d] ??= []).push(id)
  return steps.filter(Boolean)
}

function Graph({
  layout,
  data,
  active,
  loop,
  showShapes,
  clocks,
  onNodeEnter,
  onNodeLeave,
  onNodeClick,
}: {
  layout: ArchLayout
  data: PageData
  active: Set<string>
  loop: { node: string; text: string } | null
  showShapes: boolean
  clocks: { rate: number; scale: number } | null
  onNodeEnter: (el: Element, n: ArchNode) => void
  onNodeLeave: () => void
  onNodeClick: (el: Element, n: ArchNode) => void
}) {
  const leaves = useMemo(() => [...layout.nodes].filter((n) => !n.compound).sort((a, b) => a.x - b.x || a.y - b.y), [layout])
  const [focus, setFocus] = useState(0)
  const refs = useRef<(SVGGElement | null)[]>([])
  const markerId = `arrow-${layout.direction}`
  const rep = data.model.facets.actionRep?.value?.primary

  const onKey = (e: KeyboardEvent<SVGGElement>, i: number) => {
    const next = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : null
    if (next !== null) {
      e.preventDefault()
      const j = (next + leaves.length) % leaves.length
      setFocus(j)
      refs.current[j]?.focus()
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onNodeClick(e.currentTarget, leaves[i]!)
    }
  }

  return (
    <svg
      className={styles.svg}
      viewBox={`0 0 ${layout.width} ${layout.height}`}
      width={layout.width}
      height={layout.height}
      role="group"
      aria-label={`${data.model.name} components and data flow`}
    >
      <defs>
        <marker id={markerId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 8 4 0 8z" className={styles.arrow} />
        </marker>
      </defs>
      {layout.systems.map((s) => (
        <g key={s.id}>
          <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={10} className={styles.systemBand} />
          <text x={s.x + 10} y={s.y + 16} className={styles.systemLabel}>
            {s.label}
            {s.rate ? `, ${s.rate}` : ''}
          </text>
          {clocks && s.rate && (
            <Clock x={s.x + s.w - 18} y={s.y + 12} rate={Number(s.rate.replace(/[^\d.]/g, ''))} scale={clocks.scale} />
          )}
        </g>
      ))}
      {layout.nodes
        .filter((n) => n.compound)
        .map((n) => (
          <g key={n.id} className={leaves.some((l) => l.parent === n.id && active.has(l.id)) ? styles.compoundActive : undefined}>
            <rect x={n.x} y={n.y} width={n.w} height={n.h} rx={8} className={styles.compoundBox} />
            <text x={n.x + 12} y={n.y + 19} className={styles.compoundLabel}>
              {n.label}
              <tspan className={styles.sub} dx={8}>
                {n.sub}
              </tspan>
            </text>
          </g>
        ))}
      {layout.edges.map((e) => {
        const d = e.points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ')
        const on = active.has(e.from)
        return (
          <g key={e.id}>
            <path d={d} className={`${styles.edge} ${on ? styles.edgeActive : ''}`} markerEnd={`url(#${markerId})`} />
            {e.label && (
              <>
                <rect x={e.label.x - 2} y={e.label.y - 1} width={e.label.w + 4} height={e.label.h + 2} rx={2} className={styles.edgeLabelBg} />
                <text x={e.label.x + 1} y={e.label.y + e.label.h - 3} className={styles.edgeLabel}>
                  {e.label.text}
                  {showShapes && e.shape ? <tspan className={styles.shape}>{`  ${e.shape}`}</tspan> : null}
                </text>
              </>
            )}
          </g>
        )
      })}
      {leaves.map((n, i) => {
        const isIo = n.role !== 'component'
        const producer = n.produces ? ACTION_FAMILY[n.produces] : null
        const unknown = n.role === 'component' && n.paramsStatus === 'undisclosed'
        const twoLines = !!n.sub && n.h >= 34
        return (
          <g
            key={n.id}
            ref={(el) => {
              refs.current[i] = el
            }}
            transform={`translate(${n.x} ${n.y})`}
            className={`${styles.node} ${active.has(n.id) ? styles.nodeActive : ''}`}
            tabIndex={i === focus ? 0 : -1}
            role="button"
            aria-label={`${n.label}${n.sub ? `, ${n.sub}` : ''}`}
            onMouseEnter={(e) => onNodeEnter(e.currentTarget, n)}
            onMouseLeave={onNodeLeave}
            onFocus={(e) => {
              setFocus(i)
              onNodeEnter(e.currentTarget, n)
            }}
            onBlur={onNodeLeave}
            onClick={(e) => onNodeClick(e.currentTarget, n)}
            onKeyDown={(e) => onKey(e, i)}
          >
            <rect x={-3} y={-3} width={n.w + 6} height={n.h + 6} rx={isIo ? (n.h + 6) / 2 : 6} className={styles.focusRing} />
            {isIo ? (
              <rect width={n.w} height={n.h} rx={n.h / 2} className={styles.ioBox} />
            ) : (
              <>
                <rect width={n.w} height={n.h} rx={4} className={styles.nodeBox} style={unknown ? { fill: 'url(#hatch)' } : undefined} />
                {producer && (
                  <rect
                    x={0.5}
                    y={0.5}
                    width={7}
                    height={n.h - 1}
                    rx={3}
                    style={
                      producer.variant === 'solid'
                        ? { fill: `var(--rep-${producer.family})` }
                        : { fill: 'var(--ground)', stroke: `var(--rep-${producer.family})`, strokeWidth: 2 }
                    }
                  />
                )}
              </>
            )}
            <text x={isIo ? 13 : producer ? 16 : 10} y={twoLines ? n.h / 2 - 3 : n.h / 2 + 4} className={styles.label}>
              {n.label}
            </text>
            {twoLines && (
              <text x={isIo ? 13 : producer ? 16 : 10} y={n.h / 2 + 11} className={styles.sub}>
                {n.sub}
              </text>
            )}
            {loop?.node === n.id && (
              <g transform={`translate(${n.w - 4} -10)`}>
                <rect x={-58} y={0} width={62} height={18} rx={9} className={styles.loopBadge} />
                <text x={-27} y={13} textAnchor="middle" className={styles.loopText}>
                  {loop.text}
                </text>
              </g>
            )}
          </g>
        )
      })}
      {rep && <title>{`${data.model.name}: actions come from ${ACTION_REP_LABEL[rep]}`}</title>}
    </svg>
  )
}

function Clock({ x, y, rate, scale }: { x: number; y: number; rate: number; scale: number }) {
  // One visual revolution per real tick, slowed by `scale` so the fastest clock is readable.
  const period = scale / rate
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <circle r={8} className={styles.clockFace} />
      <line x1={0} y1={0} x2={0} y2={-6} className={styles.clockHand}>
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur={`${period}s`} repeatCount="indefinite" />
      </line>
    </g>
  )
}

export function ArchitectureFigure({ data }: { data: PageData }) {
  const { model: m, layouts } = data
  const reduced = usePrefersReducedMotion()
  const { tip, showAt, hide, container } = useOverlay()
  const [step, setStep] = useState(-1)
  const [loopI, setLoopI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [shapes, setShapes] = useState(false)
  const layout = layouts?.right
  const steps = useMemo(() => (layout ? passSteps(layout) : []), [layout])
  const producer = m.architecture?.components.find((c) => c.produces)
  const rep = m.facets.actionRep?.value?.primary
  const loops = hasValue(m.inference?.denoiseSteps) ? m.inference!.denoiseSteps!.value : 0
  const producerStep = producer ? steps.findIndex((s) => s.includes(producer.id)) : -1
  const iterative = rep === 'flow-matching' || rep === 'diffusion' || rep === 'joint-video-action'
  const totalLoops = iterative ? loops : 0
  const systems = m.architecture?.systems ?? []
  const maxRate = Math.max(0, ...systems.map((s) => (hasValue(s.rateHz) ? s.rateHz.value : 0)))

  // Drive the forward pass: one step per tick, looping on the action producer.
  useEffect(() => {
    if (!playing || reduced) return
    const t = setTimeout(
      () => {
        if (step === producerStep && loopI < totalLoops - 1) setLoopI((k) => k + 1)
        else if (step < steps.length - 1) {
          setStep((s) => s + 1)
          setLoopI(0)
        } else setPlaying(false)
      },
      step === producerStep && totalLoops > 1 ? 420 : 700,
    )
    return () => clearTimeout(t)
  }, [playing, reduced, step, loopI, steps.length, producerStep, totalLoops])

  if (!layout || !layouts) return null
  const active = new Set(step >= 0 ? steps[step] : [])
  const loop =
    step === producerStep && producer && totalLoops > 0
      ? { node: producer.id, text: `${rep === 'diffusion' ? 'denoise' : 'step'} ${loopI + 1}/${totalLoops}` }
      : null
  const hasShapes = layout.edges.some((e) => e.shape)
  const tallOnly = layouts.right.width > 1320

  const stagesFor = (id: string) => {
    const t = m.training ?? []
    const trained = t.filter((s) => s.trainable.includes(id)).map((s) => s.label ?? STAGE_LABEL[s.kind])
    const frozen = t.filter((s) => s.frozen.includes(id)).map((s) => s.label ?? STAGE_LABEL[s.kind])
    return { trained, frozen }
  }
  const tipFor = (n: ArchNode) => {
    const c = m.architecture?.components.find((x) => x.id === n.id)
    if (!c) {
      return (
        <span>
          <span style={{ display: 'block', fontWeight: 560 }}>{n.label}</span>
          {n.sub && <span style={{ display: 'block', color: 'var(--muted)' }}>{n.sub}</span>}
        </span>
      )
    }
    const { trained, frozen } = stagesFor(c.id)
    const method = c.method ? data.methods[c.method] : undefined
    const concept = (c.produces && data.conceptForRep[c.produces]) || method?.concept || (c.method === 'fast' ? 'action-tokenization' : undefined)
    return (
      <span style={{ display: 'block' }}>
        <span style={{ display: 'block', fontWeight: 560 }}>{c.label}</span>
        {c.params && <FactDetails fact={c.params} />}
        {c.initFrom?.value && (
          <span style={{ display: 'block', color: 'var(--muted)', marginTop: 4 }}>Initialized from {c.initFrom.value.name}</span>
        )}
        {(trained.length > 0 || frozen.length > 0) && (
          <span style={{ display: 'block', color: 'var(--muted)', marginTop: 4 }}>
            {trained.length ? `Trained in ${trained.join(', ')}` : ''}
            {trained.length && frozen.length ? '; ' : ''}
            {frozen.length ? `frozen in ${frozen.join(', ')}` : ''}
          </span>
        )}
        {c.note && <span style={{ display: 'block', color: 'var(--muted)', marginTop: 4 }}><SourceText text={c.note} url={data.sources[0]?.url} /></span>}
        {concept && data.concepts.includes(concept) && (
          <span style={{ display: 'block', marginTop: 6 }}>
            <ConceptTerm concept={concept}>{concept === 'action-tokenization' ? 'How action tokens work' : `How ${ACTION_REP_LABEL[c.produces ?? 'flow-matching']} works`}</ConceptTerm>
          </span>
        )}
      </span>
    )
  }

  const play = () => {
    if (reduced) {
      setStep((s) => (s >= steps.length - 1 ? -1 : s + 1))
      return
    }
    setStep(0)
    setLoopI(0)
    setPlaying(true)
  }
  const graphProps = {
    data,
    active,
    loop,
    showShapes: shapes,
    clocks: playing && maxRate > 0 ? { rate: maxRate, scale: maxRate } : null,
    onNodeEnter: (el: Element, n: ArchNode) => showAt(el, tipFor(n)),
    onNodeLeave: () => hide(),
    onNodeClick: (el: Element, n: ArchNode) => showAt(el, tipFor(n), true),
  }

  return (
    <div ref={container} style={{ position: 'relative' }} onMouseLeave={() => hide()}>
      <div className={styles.controls}>
        <span className={styles.status} aria-live="polite">
          {playing || step >= 0
            ? step < 0
              ? ''
              : `Forward pass, step ${step + 1} of ${steps.length}${maxRate > 0 && playing ? `; clocks slowed ${maxRate}×` : ''}`
            : ''}
        </span>
        {hasShapes && (
          <button type="button" className={styles.button} aria-pressed={shapes} onClick={() => setShapes((s) => !s)}>
            Tensor shapes
          </button>
        )}
        <button type="button" className={styles.button} onClick={play}>
          {reduced ? (step >= steps.length - 1 ? 'Reset' : 'Next step') : playing ? 'Restart' : 'Play forward pass'}
        </button>
      </div>
      <div className={tallOnly ? styles.tallOnly : undefined}>
        <div className={styles.wide}>
          <Graph layout={layouts.right} {...graphProps} />
        </div>
        <div className={`${styles.tall} ${styles.scroller}`}>
          <Graph layout={layouts.down} {...graphProps} />
        </div>
      </div>
      <OverlayTip tip={tip} />
      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={styles.legendBar} style={{ height: 8 }} />
          <span className={styles.legendBar} style={{ height: 13 }} />
          <span className={styles.legendBar} style={{ height: 18 }} />
          Node height: parameters, log scale (100M, 1B, 10B)
        </span>
        <span className={styles.legendItem}>
          <span className={styles.hatchChip} /> Not disclosed
        </span>
        {rep && (
          <span className={styles.legendItem}>
            <span
              style={{ display: 'inline-block', width: 7, height: 14, borderRadius: 2, background: `var(--rep-${ACTION_FAMILY[rep].family})` }}
            />
            Colour band: the part that produces actions
          </span>
        )}
      </div>
    </div>
  )
}
