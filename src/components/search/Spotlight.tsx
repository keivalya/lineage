'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { answerQuery } from '@/lib/search/intents'
import { autocomplete, makeChip, matchesChips, parseQuery, suggestChips, type Chip } from '@/lib/search/query'
import type { Engine } from '@/lib/search/engine'
import type { SearchDoc } from '@/lib/search/types'
import { loadSearch } from './loader'
import { Preview } from './Preview'
import { rememberModel, rememberQuery } from './storage'
import styles from './Spotlight.module.css'

type Row = { label: string; sub?: string; sourceUrl?: string; url?: string; doc?: SearchDoc; chip?: Chip }

export default function Spotlight({ initialQuery, onClose }: { initialQuery: string; onClose: () => void }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const previous = useRef<HTMLElement | null>(null)
  const [engine, setEngine] = useState<Engine | null>(null)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState(initialQuery)
  const [active, setActive] = useState(0)
  useEffect(() => {
    previous.current = document.activeElement as HTMLElement
    const el = dialog.current
    el?.showModal()
    input.current?.focus()
    loadSearch().then(setEngine).catch(() => setError(true))
    return () => { el?.close(); previous.current?.focus() }
  }, [])
  const parsed = useMemo(() => parseQuery(query, engine?.data.facets ?? {}), [query, engine])
  const completions = engine && parsed.pending ? autocomplete(parsed.pending.key, parsed.pending.partial, engine.data.facets) : []
  const answer = engine && !parsed.pending && !parsed.chips.length ? answerQuery(query, engine) : null
  const suggestions = engine && !parsed.pending ? suggestChips(parsed.text, engine.data.facets, parsed.chips) : []
  const results = useMemo(() => {
    if (!engine) return []
    const hits = parsed.text ? engine.search(parsed.text, { limit: 30 }).map((x) => x.doc) : engine.data.docs.filter((d) => d.type === 'model')
    return hits.filter((d) => !parsed.chips.length || (d.type === 'model' && matchesChips(d, parsed.chips))).slice(0, 7)
  }, [engine, parsed])
  const rows: Row[] = []
  if (parsed.pending) completions.forEach((v) => { const chip = makeChip(parsed.pending!.key, v.value, engine!.data.facets); if (chip) rows.push({ label: v.label, sub: `${parsed.pending!.key}:`, chip }) })
  else {
    if (answer) {
      if (answer.kind === 'fact') rows.push({ label: `${answer.model.name} · ${answer.label}: ${answer.fact.text}`, sub: answer.fact.source, sourceUrl: answer.fact.sourceUrl, url: answer.url, doc: answer.model })
      else if (answer.kind === 'compare') rows.push({ label: `${answer.a.name} vs ${answer.b.name}`, sub: answer.items.join(' · '), url: `/compare/?m=${answer.a.id},${answer.b.id}` })
      else rows.push({ label: answer.title, sub: answer.models.map((m) => m.name).join(', '), url: answer.models[0]?.url })
    }
    results.forEach((doc) => rows.push({ label: doc.name, sub: doc.sub, url: doc.url, doc }))
    suggestions.forEach((c) => rows.push({ label: `Filter by ${c.label}`, chip: c }))
  }
  const selected = rows[Math.min(active, rows.length - 1)]
  const navigate = (row?: Row) => {
    if (!row) return
    if (row.chip) {
      const chip = row.chip
      setQuery((q) => parsed.pending ? q.replace(/\S+$/, `${chip.key}:${chip.value} `) : `${q.trim()} ${chip.key}:${chip.value} `)
      setActive(0)
      input.current?.focus()
    } else if (row.url) {
      if (query.trim()) rememberQuery(query)
      if (row.doc?.type === 'model') rememberModel(row.doc.id)
      onClose()
      router.push(row.url)
    }
  }
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive((n) => Math.max(0, Math.min(rows.length - 1, n + (e.key === 'ArrowDown' ? 1 : -1)))) }
    if (e.key === 'Enter' || (e.key === 'Tab' && parsed.pending && rows.length)) { e.preventDefault(); navigate(selected) }
  }
  return <dialog ref={dialog} className={styles.dialog} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) onClose() }} aria-label="Search Lineage">
    <div className={styles.panel}>
      <div className={styles.inputWrap}><input ref={input} className={styles.input} role="combobox" aria-expanded="true" aria-controls="search-results" aria-activedescendant={selected ? `search-result-${active}` : undefined} placeholder="Search models, methods, facts…" value={query} onChange={(e) => { setQuery(e.target.value); setActive(0) }} onKeyDown={onKey} /><button className={styles.close} onClick={onClose} aria-label="Close search">Esc</button></div>
      <div className={styles.body}><div id="search-results" className={styles.results} role="listbox" aria-label="Search results">
        {rows.map((row, i) => <div key={`${row.label}-${i}`} id={`search-result-${i}`} role="option" aria-selected={i === active} className={styles.row} onMouseEnter={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => navigate(row)}><span>{row.label}</span>{row.sub && <small>{row.sourceUrl ? <a href={row.sourceUrl} onClick={(e) => e.stopPropagation()}>{row.sub}</a> : row.sub}</small>}</div>)}
        {!rows.length && <p className={styles.empty}>{error ? 'Search could not load.' : engine ? 'No matches.' : 'Loading search…'}</p>}
      </div><Preview doc={selected?.doc} /></div>
    </div>
  </dialog>
}
