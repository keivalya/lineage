'use client'

import { useState } from 'react'
import type { SourceInfo } from '@/lib/page-types'
import styles from './figures.module.css'

function CopyBibtex({ bibtex }: { bibtex: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className={styles.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(bibtex)
          setDone(true)
          setTimeout(() => setDone(false), 1500)
        } catch {
          setDone(false)
        }
      }}
    >
      {done ? 'Copied' : 'Copy BibTeX'}
    </button>
  )
}

const KIND: Record<string, string> = {
  paper: 'paper',
  'tech-report': 'technical report',
  blog: 'blog post',
  'model-card': 'model card',
  code: 'code',
  docs: 'documentation',
  talk: 'talk',
  'third-party': 'third-party analysis',
  social: 'post',
}

export function SourcesList({ sources }: { sources: SourceInfo[] }) {
  return (
    <ol className={styles.rows} style={{ listStyle: 'none' }}>
      {sources.map((s) => (
        <li key={s.id} id={`src-${s.n}`} className={styles.row} style={{ scrollMarginTop: 80 }}>
          <span className={styles.rowMuted} style={{ minWidth: '2.2em' }}>
            [{s.n}]
          </span>
          <span style={{ flex: '1 1 28rem' }}>
            {s.byline}. <a href={s.url}>{s.title}</a>
            <span className={styles.rowMuted}>
              {' '}
              {s.venue && s.venue !== KIND[s.kind] ? `${s.venue}, ` : ''}
              {KIND[s.kind]}; cited {s.uses} {s.uses === 1 ? 'time' : 'times'}
            </span>
          </span>
          <CopyBibtex bibtex={s.bibtex} />
        </li>
      ))}
    </ol>
  )
}
