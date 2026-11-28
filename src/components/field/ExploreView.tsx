'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { ModelView } from '@/lib/derive'
import type { Benchmark } from '@/schema'
import { hasValue } from '@/schema'
import { Swatch } from '@/components/primitives/Swatch'
import styles from './field.module.css'

const quarter = (d: string) => `${d.slice(0, 4)} Q${Math.ceil(Number(d.slice(5, 7)) / 3)}`
const number = (m: ModelView, key: string): number | undefined => {
  if (key === 'date') return Date.parse(m.date.value ?? '')
  if (key === 'params') return hasValue(m.derived.totalParams) ? m.derived.totalParams.value : undefined
  if (key === 'chunk') return hasValue(m.inference?.chunk) ? m.inference.chunk.value : undefined
  if (key === 'hz') return hasValue(m.inference?.controlHz) ? m.inference.controlHz.value : undefined
  return undefined
}

export function ExploreView({ models, benchmarks }: { models: ModelView[]; benchmarks: Benchmark[] }) {
  const params = useSearchParams()
  const [protocol, setProtocol] = useState(params.get('p') ?? '')
  const [axis, setAxis] = useState(params.get('x') === 'params' ? 'params' : 'date')
  const [family, setFamily] = useState(params.get('f')?.replace('head:', '') ?? 'all')
  const [sort, setSort] = useState<'date' | 'name'>('date')
  const [cx, setCx] = useState('params')
  const [cy, setCy] = useState('hz')
  const [streamMode, setStreamMode] = useState<'count' | 'share'>('count')
  const updateUrl = (key: string, value: string | null) => { const url = new URL(window.location.href); if (value) url.searchParams.set(key, value); else url.searchParams.delete(key); history.replaceState(null, '', url.pathname + url.search + url.hash) }
  const choices = benchmarks.flatMap((b) => b.protocols.filter((p) => p.comparable).map((p) => ({ id: p.id, label: `${b.name}: ${p.label}`, metric: p.metric })))
  const families = [...new Set(models.map((m) => m.facets.actionRep?.value?.primary).filter((x): x is NonNullable<typeof x> => !!x))]
  const filtered = models.filter((m) => family === 'all' || m.facets.actionRep?.value?.primary === family)
  const selectedProtocol = choices.find((p) => p.id === protocol) ?? choices.find((p) => filtered.some((m) => m.evals?.some((e) => e.protocol === p.id && e.value !== undefined))) ?? choices[0]
  const results = (() => {
    if (!selectedProtocol) return []
    const rows = filtered.flatMap((m) => (m.evals ?? []).filter((e) => e.protocol === selectedProtocol.id && e.value !== undefined).map((e) => ({ model: m, eval: e })))
    const first = rows[0]?.eval
    return first ? rows.filter(({ eval: e }) => e.metric === first.metric && e.setting === first.setting && JSON.stringify(e.conditions ?? {}) === JSON.stringify(first.conditions ?? {})) : []
  })()
  const quarters = [...new Set(filtered.map((m) => quarter(m.date.value ?? '')).filter((q) => !q.includes('NaN')))].sort()
  const matrix = [...filtered].sort((a, b) => sort === 'date' ? (a.date.value ?? '').localeCompare(b.date.value ?? '') : a.name.localeCompare(b.name))
  const xvals = results.map((r) => number(r.model, axis)).filter((n): n is number => n !== undefined && Number.isFinite(n))
  const yvals = results.map((r) => r.eval.value!)
  const xmin = Math.min(...xvals), xmax = Math.max(...xvals), ymin = Math.min(...yvals), ymax = Math.max(...yvals)
  const scale = (n: number, lo: number, hi: number, start: number, length: number) => start + (hi === lo ? .5 : (n - lo) / (hi - lo)) * length
  const canvas = filtered.map((m) => ({ model: m, x: number(m, cx), y: number(m, cy) }))
  const knownX = canvas.map((r) => r.x).filter((n): n is number => n !== undefined && Number.isFinite(n))
  const knownY = canvas.map((r) => r.y).filter((n): n is number => n !== undefined && Number.isFinite(n))
  return <article className={styles.explore}><h1>Design space</h1><div className={styles.fieldControls}><label>Action head <select value={family} onChange={(e) => { setFamily(e.target.value); updateUrl('f', e.target.value === 'all' ? null : `head:${e.target.value}`) }}><option value="all">All</option>{families.map((f) => <option key={f} value={f}>{f.replaceAll('-', ' ')}</option>)}</select></label><span>{filtered.length} of {models.length} models</span></div>
    <section id="frontier" aria-label="Benchmark frontier" className={styles.exploreSection}><div className={styles.fieldControls}><label>Protocol <select value={selectedProtocol?.id ?? ''} onChange={(e) => { setProtocol(e.target.value); updateUrl('p', e.target.value) }}>{choices.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</select></label><label>Horizontal axis <select value={axis} onChange={(e) => { setAxis(e.target.value); updateUrl('x', e.target.value === 'date' ? null : e.target.value) }}><option value="date">Date</option><option value="params">Parameters</option></select></label></div><svg viewBox="0 0 700 320" className={styles.exploreChart} role="img" aria-label={`${results.length} comparable results on ${selectedProtocol?.label ?? 'a protocol'}`}><rect x="40" y="20" width="620" height="260" fill="none" stroke="var(--rule)" />{results.map(({ model, eval: e }) => { const xv = number(model, axis); const px = xv === undefined ? 55 : scale(xv, xmin, xmax, 60, 580); const py = scale(e.value!, ymin, ymax, 260, -220); return <g key={`${model.id}-${e.variant ?? ''}`}><circle cx={px} cy={py} r="6" fill={model.derived.color ? `var(--rep-${model.derived.color.family})` : 'var(--wash)'} stroke="var(--ink)" /><text x={px + 9} y={py + 4} fill="var(--ink)" fontSize="11">{model.name}</text></g> })}</svg><p className={styles.caption}>{results.length} results share a protocol, setting, metric and conditions; missing parameter counts sit in the left margin.</p></section>
    <section aria-label="Action family stream" className={styles.exploreSection}><label>Show <select value={streamMode} onChange={(e) => setStreamMode(e.target.value as 'count' | 'share')}><option value="count">Count</option><option value="share">Share</option></select></label><div className={styles.stream}>{quarters.map((q) => { const total = filtered.filter((m) => quarter(m.date.value ?? '') === q).length; return <div key={q} className={styles.streamColumn}><div>{families.map((f) => { const n = filtered.filter((m) => quarter(m.date.value ?? '') === q && m.facets.actionRep?.value?.primary === f).length; return n ? <span key={f} title={`${q}: ${n} ${f}`} style={{ height: `${streamMode === 'share' ? n / total * 100 : Math.max(8, n * 24)}px`, background: `var(--rep-${filtered.find((m) => m.facets.actionRep?.value?.primary === f)?.derived.color?.family ?? 'flow'})` }} /> : null })}</div><small>{q}</small></div> })}</div><p className={styles.caption}>Models by action representation and release quarter; each block is one model.</p></section>
    <section aria-label="Design matrix" className={styles.exploreSection}><label>Sort <select value={sort} onChange={(e) => setSort(e.target.value as 'date' | 'name')}><option value="date">Date</option><option value="name">Name</option></select></label><div className={styles.tableScroll}><table className={styles.compareTable}><thead><tr>{['Model','Backbone','Action','Chunk','Control','RL','Openness'].map((s) => <th key={s}>{s}</th>)}</tr></thead><tbody>{matrix.map((m) => <tr key={m.id}><th><Link href={`/m/${m.id}/`}>{m.name}</Link></th><td>{m.facets.backbone?.value?.family ?? 'not disclosed'}</td><td><Swatch color={m.derived.color} /> {m.facets.actionRep?.value?.primary ?? 'not disclosed'}</td><td>{hasValue(m.inference?.chunk) ? m.inference.chunk.value : 'not disclosed'}</td><td>{m.facets.control?.value ?? 'not disclosed'}</td><td>{m.derived.stages.includes('rl') ? 'yes' : '—'}</td><td>{m.derived.openness.join(', ')}</td></tr>)}</tbody></table></div></section>
    <section aria-label="Free canvas" className={styles.exploreSection}><div className={styles.fieldControls}>{[cx, cy].map((v, i) => <label key={i}>{i ? 'Vertical' : 'Horizontal'} <select value={v} onChange={(e) => i ? setCy(e.target.value) : setCx(e.target.value)}>{['date','params','chunk','hz'].map((k) => <option key={k} value={k}>{k}</option>)}</select></label>)}</div><svg viewBox="0 0 700 320" className={styles.exploreChart} role="img" aria-label="Model facts plotted on selected axes"><rect x="40" y="20" width="620" height="260" fill="none" stroke="var(--rule)" />{canvas.map(({ model, x, y }) => <g key={model.id}><circle cx={x === undefined ? 50 : scale(x, Math.min(...knownX), Math.max(...knownX), 60, 580)} cy={y === undefined ? 270 : scale(y, Math.min(...knownY), Math.max(...knownY), 260, -220)} r="5" fill={model.derived.color ? `var(--rep-${model.derived.color.family})` : 'var(--wash)'} stroke="var(--ink)" /><title>{model.name}{x === undefined || y === undefined ? ' · a value is not disclosed' : ''}</title></g>)}</svg><p className={styles.caption}>Unknown horizontal values sit at the left edge; unknown vertical values sit at the bottom.</p></section>
  </article>
}
