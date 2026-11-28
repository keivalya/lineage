'use client'

import type { ReactNode } from 'react'
import type { Fact } from '@/schema'
import styles from './primitives.module.css'
import { useSources } from './SourcesContext'
import { Tip } from './Tip'
import { SourceText } from './SourceText'

const STATUS: Record<Fact<unknown>['status'], string> = {
  reported: 'Reported',
  derived: 'Derived',
  estimated: 'Estimated by the source',
  undisclosed: 'Not disclosed',
  'not-applicable': 'Does not apply',
}

/** What a fact rests on: status, formula, the source's own wording, notes, numbered sources with locators. */
export function FactDetails({ fact, title }: { fact: Fact<unknown>; title?: string }) {
  const sources = useSources()
  return (
    <>
      {title && <span className={styles.tipTitle} style={{ display: 'block' }}>{title}</span>}
      <span className={styles.tipRow} style={{ display: 'block' }}>
        {STATUS[fact.status]}
        {fact.status === 'derived' && fact.formula ? `: ${fact.formula}` : ''}
        {fact.asReported ? `; stated as “${fact.asReported}”` : ''}
        {fact.confidence && fact.confidence !== 'high' ? `; ${fact.confidence} confidence` : ''}
      </span>
      {fact.note && (
        <span className={styles.tipRow} style={{ display: 'block' }}>
          <SourceText text={fact.note} url={sources.get(fact.sources[0]?.id ?? '')?.url} />
        </span>
      )}
      {fact.sources.map((r, i) => {
        const s = sources.get(r.id)
        return (
          <span key={i} className={styles.tipRow} style={{ display: 'block' }}>
            {fact.status === 'undisclosed' ? 'Checked ' : ''}
            {s ? <a href={s.url}>{s.title}</a> : `[${r.id}]`}
            {r.quote ? <q className={styles.tipQuote}> <SourceText text={r.quote} url={s?.url} /></q> : null}
          </span>
        )
      })}
    </>
  )
}

/** A value with its status marks: ◦ derived, ≈ about, hatched chip when not disclosed. */
export function FactValue({
  fact,
  children,
  title,
}: {
  fact: Fact<unknown> | undefined
  /** The formatted value; ignored when the fact has no value. */
  children?: ReactNode
  title?: string
}) {
  if (!fact) return <span className={styles.undisclosed}>not recorded</span>
  const body =
    fact.status === 'undisclosed' ? (
      <span className={styles.undisclosed}>not disclosed</span>
    ) : fact.status === 'not-applicable' ? (
      <span className={styles.na}>does not apply</span>
    ) : (
      <>
        {children}
        {fact.status === 'derived' && <span className={styles.derivedMark} aria-label="derived">◦</span>}
      </>
    )
  return <Tip content={<FactDetails fact={fact} title={title} />}>{body}</Tip>
}
