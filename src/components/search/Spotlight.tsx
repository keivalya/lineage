'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { answerQuery } from '@/lib/search/intents'
import { autocomplete, makeChip, matchesChips, parseQuery, suggestChips, type Chip } from '@/lib/search/query'
import type { Engine } from '@/lib/search/engine'
import type { FacetKey, SearchDoc } from '@/lib/search/types'
import { loadSearch } from './loader'
import { Preview } from './Preview'
import { rememberModel, rememberQuery } from './storage'
import styles from './Spotlight.module.css'

type Row = { label: string; sub?: string; sourceUrl?: string; url?: string; doc?: SearchDoc; chip?: Chip }

export default function Spotlight({ initialQuery, onClose }: { initialQuery: string; onClose: () => void }) {
  const router = useRouter()
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const backdropPress = useRef(false)
  const previous = useRef<HTMLElement | null>(null)
  const [engine, setEngine] = useState<Engine | null>(null)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState(initialQuery)
  const [active, setActive] = useState(0)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [filters, setFilters] = useState<Partial<Record<FacetKey, string>>>({})
  const [limit, setLimit] = useState(7)
  const filterChips = useMemo(() => engine ? Object.entries(filters).flatMap(([key, value]) => {
    const chip = makeChip(key as FacetKey, value, engine.data.facets)
    return chip ? [chip] : []
  }) : [], [filters, engine])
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
  const answer = engine && !parsed.pending && !parsed.chips.length && !filterChips.length ? answerQuery(query, engine) : null
  const suggestions = engine && !parsed.pending ? suggestChips(parsed.text, engine.data.facets, parsed.chips) : []
  const results = useMemo(() => {
    if (!engine) return []
    const hits = parsed.text ? engine.search(parsed.text, { limit: engine.data.docs.length }).map((x) => x.doc) : engine.data.docs.filter((d) => d.type === 'model')
    const chips = [...parsed.chips, ...filterChips]
    return hits.filter((d) => !chips.length || (d.type === 'model' && matchesChips(d, chips)))
  }, [engine, parsed, filterChips])
  const rows: Row[] = []
  if (parsed.pending) completions.forEach((v) => { const chip = makeChip(parsed.pending!.key, v.value, engine!.data.facets); if (chip) rows.push({ label: v.label, sub: `${parsed.pending!.key}:`, chip }) })
  else {
    if (answer) {
      if (answer.kind === 'fact') rows.push({ label: `${answer.model.name} · ${answer.label}: ${answer.fact.text}`, sub: answer.fact.source, sourceUrl: answer.fact.sourceUrl, url: answer.url, doc: answer.model })
      else if (answer.kind === 'compare') rows.push({ label: `${answer.a.name} vs ${answer.b.name}`, sub: answer.items.join(' · '), url: `/compare/?m=${answer.a.id},${answer.b.id}` })
      else rows.push({ label: answer.title, sub: answer.models.map((m) => m.name).join(', '), url: answer.models[0]?.url })
    }
    results.slice(0, limit).forEach((doc) => rows.push({ label: doc.name, sub: doc.sub, url: doc.url, doc }))
    suggestions.forEach((c) => rows.push({ label: `Filter by ${c.label}`, chip: c }))
  }
  const selectedIndex = Math.max(0, Math.min(active, rows.length - 1))
  const selected = rows[selectedIndex]
  useEffect(() => {
    document.getElementById(`search-result-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active])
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
      if (/^https?:\/\//.test(row.url)) window.location.assign(row.url)
      else router.push(row.url)
    }
  }
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setActive((n) => Math.max(0, Math.min(rows.length - 1, n + (e.key === 'ArrowDown' ? 1 : -1)))) }
    if (e.key === 'Enter' || (e.key === 'Tab' && parsed.pending && rows.length)) { e.preventDefault(); navigate(selected) }
  }
  return <dialog ref={dialog} className={styles.dialog} onCancel={(e) => { e.preventDefault(); onClose() }} onPointerDown={(e) => { backdropPress.current = e.target === dialog.current }} onClick={(e) => { if (e.target === dialog.current && backdropPress.current) onClose() }} aria-label="Search Lineage">
    <div className={styles.panel}>
      <div className={styles.inputWrap}><input ref={input} className={styles.input} role="combobox" aria-expanded="true" aria-controls="search-results" aria-label="Search models, methods, and facts" aria-autocomplete="list" aria-activedescendant={selected ? `search-result-${selectedIndex}` : undefined} placeholder="Search models, methods, facts…" value={query} onChange={(e) => { setQuery(e.target.value); setActive(0); setLimit(7) }} onKeyDown={onKey} /><button type="button" className={styles.filterToggle} aria-label="Filters" aria-expanded={filtersOpen} aria-controls="search-filters" data-active={filterChips.length > 0} onClick={() => setFiltersOpen(!filtersOpen)}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16l-6 7v6l-4 2v-8Z" /></svg>
      </button></div>
      {filtersOpen && <div id="search-filters" className={styles.filters}>
        {([['class', 'Model type'], ['org', 'Organization'], ['year', 'Year'], ['backbone', 'Backbone']] as const).map(([key, label]) => {
          const values = key === 'year' ? [...new Set(engine?.data.docs.flatMap(d => d.type === 'model' && d.date ? [d.date.slice(0, 4)] : []) ?? [])].sort().reverse().map(value => ({ value, label: value })) : engine?.data.facets[key] ?? []
          return <label key={key}>{label}<select aria-label={label} value={filters[key] ?? ''} onChange={e => { setFilters(f => ({ ...f, [key]: e.target.value })); setActive(0); setLimit(7) }}><option value="">All</option>{values.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}</select></label>
        })}
        {!!filterChips.length && <button type="button" className={styles.clearFilters} onClick={() => { setFilters({}); setActive(0); setLimit(7) }}>Clear filters</button>}
      </div>}
      <div className={styles.body}><div className={styles.results}><div id="search-results" role="listbox" aria-label="Search results">
        {rows.map((row, i) => <div key={`${row.label}-${i}`} id={`search-result-${i}`} role="option" aria-selected={i === selectedIndex} className={styles.row} onPointerMove={() => setActive(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => navigate(row)}><span>{row.label}</span>{row.sub && <small>{row.sourceUrl ? <a href={row.sourceUrl} onClick={(e) => e.stopPropagation()}>{row.sub}</a> : row.sub}</small>}</div>)}
        {!rows.length && <p className={styles.empty}>{error ? 'Search could not load.' : engine ? 'No matches.' : 'Loading search…'}</p>}
        </div>
        {!parsed.pending && results.length > limit && <div role="presentation"><button type="button" className={styles.more} onClick={() => setLimit(n => n + 14)}>Show more results</button></div>}
      </div><Preview doc={selected?.doc} /></div>
    </div>
  </dialog>
}
