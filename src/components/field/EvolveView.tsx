'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { TrainingFigure, MixtureFigure } from '@/components/figures/RemainingFigures'
import { SourcesContext } from '@/components/primitives/SourcesContext'
import type { PageData } from '@/lib/page-types'
import type { ArchLayout, ModelLayouts } from '@/lib/layout/types'
import styles from './field.module.css'

function Morph({ layout, current, previous }: { layout: ArchLayout; current: PageData; previous?: PageData }) {
  const now = new Set(current.model.architecture?.components.map((c) => c.id) ?? [])
  const before = new Set(previous?.model.architecture?.components.map((c) => c.id) ?? [])
  const previousComponents = new Map(previous?.model.architecture?.components.map((c) => [c.id, c]) ?? [])
  const currentEdges = new Set(current.model.architecture?.edges.map((e) => `${e.from}>${e.to}:${e.carries}`) ?? [])
  return <svg viewBox={`0 0 ${layout.width} ${layout.height}`} className={styles.morphSvg} role="img" aria-label={`${current.model.name} architecture on shared lineage layout`}>
    {layout.edges.filter((e) => currentEdges.has(e.id)).map((e) => <polyline key={e.id} points={e.points.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="var(--muted)" strokeWidth="1.2" />)}
    {layout.nodes.filter((n) => n.role !== 'component' || now.has(n.id) || before.has(n.id)).map((n) => { const currentComponent = current.model.architecture?.components.find((c) => c.id === n.id); const prior = previousComponents.get(n.id); const state = n.role !== 'component' ? 'io' : !now.has(n.id) ? 'removed' : !before.has(n.id) && previous ? 'added' : prior && currentComponent && (prior.kind !== currentComponent.kind || prior.label !== currentComponent.label || prior.produces !== currentComponent.produces || prior.params?.value !== currentComponent.params?.value) ? 'changed' : 'same'; const stroke = state === 'added' ? 'var(--diff-added)' : state === 'removed' ? 'var(--diff-removed)' : state === 'changed' ? 'var(--diff-changed)' : 'var(--ink)'; return <g key={n.id} data-node-id={n.id} className={styles.morphNode}><rect x={n.x} y={n.y} width={n.w} height={n.h} rx="5" fill={state === 'removed' ? 'none' : 'var(--ground)'} stroke={stroke} strokeWidth={state === 'same' ? 1 : 2} strokeDasharray={state === 'removed' ? '4 3' : undefined} /><text x={n.x + 6} y={n.y + Math.min(19, n.h / 2 + 4)} fill={stroke} fontSize="11">{state === 'added' ? '+ ' : state === 'removed' ? '− ' : state === 'changed' ? '~ ' : ''}{n.label}</text></g> })}
  </svg>
}

export function EvolveView({ label, pages, deltas, unionLayout }: { label: string; pages: PageData[]; deltas: string[][]; unionLayout: ModelLayouts | null }) {
  const params = useSearchParams()
  const initial = pages.findIndex((p) => p.model.id === params.get('g'))
  const [index, setIndex] = useState(Math.max(0, initial))
  const page = pages[index]!
  const select = useCallback((i: number) => { setIndex(i); history.replaceState(null, '', `?g=${pages[i]!.model.id}`) }, [pages])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      if (e.key === 'ArrowLeft') { e.preventDefault(); select(Math.max(0, index - 1)) }
      if (e.key === 'ArrowRight') { e.preventDefault(); select(Math.min(pages.length - 1, index + 1)) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, pages, select])
  return <article className={styles.evolve}><h1>{label}</h1><div className={styles.generations} role="group" aria-label="Generations">{pages.map((p, i) => <button key={p.model.id} type="button" aria-pressed={i === index} onClick={() => select(i)}>{p.model.name}</button>)}</div><input className={styles.scrubber} type="range" min="0" max={pages.length - 1} value={index} onChange={(e) => select(Number(e.target.value))} aria-label="Generation" /><p className={styles.generationIntro}><Link href={`/m/${page.model.id}/`}>{page.model.name}</Link> · {page.model.summary}</p><div className={styles.evolveBody}><div><SourcesContext.Provider value={new Map(page.sources.map((s) => [s.id, s]))}>{unionLayout && page.model.architecture ? <><div className={styles.morphWide}><Morph layout={unionLayout.right} current={page} previous={pages[index - 1]} /></div><div className={styles.morphTall}><Morph layout={unionLayout.down} current={page} previous={pages[index - 1]} /></div><p className={styles.caption}>Shared components keep their positions between generations; a plus marks additions and a dashed outline marks removals.</p></> : <p>Architecture not disclosed.</p>}<section aria-label="Training stages"><TrainingFigure data={page} /></section><section aria-label="Training data"><MixtureFigure data={page} /></section></SourcesContext.Provider></div><aside className={styles.delta} aria-label="Changes from previous generation">{index ? <>{deltas[index]?.map((d, i) => <p key={i}>{d}</p>)}{!deltas[index]?.length && <p>No recorded change summary.</p>}</> : <p>First model in this catalogued lineage.</p>}</aside></div></article>
}
