'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { ArchitectureFigure } from '@/components/figures/ArchitectureFigure'
import { TrainingFigure, MixtureFigure } from '@/components/figures/RemainingFigures'
import { HatchDefs } from '@/components/primitives/HatchDefs'
import { SourcesContext } from '@/components/primitives/SourcesContext'
import type { PageData } from '@/lib/page-types'
import styles from './field.module.css'

export function EvolveView({ label, pages, deltas }: { label: string; pages: PageData[]; deltas: string[][] }) {
  const params = useSearchParams()
  const initial = pages.findIndex((p) => p.model.id === params.get('g'))
  const [index, setIndex] = useState(Math.max(0, initial))
  const page = pages[index]!
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return
      if (e.key === 'ArrowLeft') setIndex((x) => Math.max(0, x - 1))
      if (e.key === 'ArrowRight') setIndex((x) => Math.min(pages.length - 1, x + 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pages.length])
  const select = (i: number) => { setIndex(i); history.replaceState(null, '', `?g=${pages[i]!.model.id}`) }
  return <article className={styles.evolve}><h1>{label}</h1><div className={styles.generations} role="group" aria-label="Generations">{pages.map((p, i) => <button key={p.model.id} type="button" aria-pressed={i === index} onClick={() => select(i)}>{p.model.name}</button>)}</div><input className={styles.scrubber} type="range" min="0" max={pages.length - 1} value={index} onChange={(e) => select(Number(e.target.value))} aria-label="Generation" /><p className={styles.generationIntro}><Link href={`/m/${page.model.id}/`}>{page.model.name}</Link> · {page.model.summary}</p><div className={styles.evolveBody}><div><SourcesContext.Provider value={new Map(page.sources.map((s) => [s.id, s]))}><HatchDefs />{page.layouts ? <ArchitectureFigure data={page} /> : <p>Architecture not disclosed.</p>}</SourcesContext.Provider><section aria-label="Training stages"><TrainingFigure data={page} /></section><section aria-label="Training data"><MixtureFigure data={page} /></section></div><aside className={styles.delta} aria-label="Changes from previous generation">{index ? <>{deltas[index]?.map((d, i) => <p key={i}>{d}</p>)}{!deltas[index]?.length && <p>No recorded change summary.</p>}</> : <p>First model in this catalogued lineage.</p>}</aside></div></article>
}
