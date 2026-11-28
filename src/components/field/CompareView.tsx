'use client'

import Link from 'next/link'
import { useSearchParams, useRouter } from 'next/navigation'
import type { PageData } from '@/lib/page-types'
import { hasValue } from '@/schema'
import { Swatch } from '@/components/primitives/Swatch'
import { MixtureFigure } from '@/components/figures/RemainingFigures'
import styles from './field.module.css'

const show = (v: unknown) => v === undefined || v === null ? 'not disclosed' : String(v)
export function CompareView({ pages }: { pages: PageData[] }) {
  const params = useSearchParams()
  const router = useRouter()
  const raw = (params.get('m') ?? '').split(',').filter(Boolean).slice(0, 4)
  const ids = [...new Set(raw)].filter((id) => pages.some((p) => p.model.id === id))
  const selected = ids.map((id) => pages.find((p) => p.model.id === id)!)
  const maxWidth = Math.max(1, ...selected.map((p) => p.layouts?.right.width ?? 0))
  const maxHeight = Math.max(1, ...selected.map((p) => p.layouts?.right.height ?? 0))
  const stageIds = [...new Set(selected.flatMap((p) => (p.model.training ?? []).map((s) => s.id)))]
  const setIds = (next: string[]) => router.replace(`/compare/?m=${next.join(',')}`)
  const rows = [
    ['Released', (p: PageData) => p.model.date.value],
    ['Parameters', (p: PageData) => hasValue(p.model.derived.totalParams) ? `${(p.model.derived.totalParams.value / 1e9).toPrecision(3)}B` : undefined],
    ['Action head', (p: PageData) => p.model.facets.actionRep?.value?.primary.replaceAll('-', ' ')],
    ['Action chunk', (p: PageData) => hasValue(p.model.inference?.chunk) ? `${p.model.inference.chunk.value} actions` : undefined],
    ['Control rate', (p: PageData) => hasValue(p.model.inference?.controlHz) ? `${p.model.inference.controlHz.value} Hz` : undefined],
    ['Openness', (p: PageData) => p.model.derived.openness.join(', ')],
    ['Embodiments', (p: PageData) => p.model.derived.embodimentCategories.join(', ')],
  ] as const
  return <article className={styles.compare}><h1>{selected.length ? selected.map((p) => p.model.name).join(selected.length === 2 ? ' and ' : ', ') : 'Compare models'}</h1><div className={styles.comparePicker}><label>Add model <select value="" onChange={(e) => { if (e.target.value) setIds([...ids, e.target.value]) }} disabled={ids.length >= 4}><option value="">Choose a model</option>{pages.filter((p) => !ids.includes(p.model.id)).map((p) => <option key={p.model.id} value={p.model.id}>{p.model.name}</option>)}</select></label>{selected.map((p) => <button key={p.model.id} onClick={() => setIds(ids.filter((id) => id !== p.model.id))}>Remove {p.model.name}</button>)}</div>{selected.length < 2 ? <p>Choose two to four models to compare.</p> : <><div className={styles.tableScroll}><table className={styles.compareTable}><thead><tr><th scope="col">Fact</th>{selected.map((p) => <th scope="col" key={p.model.id}><Swatch color={p.model.derived.color} /> <Link href={`/m/${p.model.id}/`}>{p.model.name}</Link></th>)}</tr></thead><tbody>{rows.map(([label, value]) => { const values = selected.map(value); const different = new Set(values).size > 1; return <tr key={label}><th scope="row">{label}</th>{values.map((v, i) => <td key={selected[i]!.model.id} data-different={different}>{show(v)}</td>)}</tr> })}</tbody></table></div><div className={styles.compareArchitectures}>{selected.map((p) => <section key={p.model.id} aria-label={`Architecture of ${p.model.name}`}><p>{p.model.name}</p>{p.layouts ? <svg viewBox={`0 0 ${maxWidth} ${maxHeight}`} role="img" aria-label={`${p.model.name} architecture`}><g>{p.layouts.right.edges.map((e) => <polyline key={e.id} points={e.points.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="var(--muted)" />)}{p.layouts.right.nodes.map((n) => <g key={n.id}><rect x={n.x} y={n.y} width={n.w} height={n.h} fill="var(--wash)" stroke="var(--ink)" /><text x={n.x + 4} y={n.y + 15} fill="var(--ink)" fontSize="11">{n.label}</text></g>)}</g></svg> : <p>Not disclosed</p>}</section>)}</div><p className={styles.caption}>Architectures share one scale across these models.</p><div className={styles.tableScroll}><table className={styles.compareTable}><thead><tr><th scope="col">Training stage</th>{selected.map((p) => <th scope="col" key={p.model.id}>{p.model.name}</th>)}</tr></thead><tbody>{stageIds.map((id) => <tr key={id}><th scope="row">{id.replaceAll('-', ' ')}</th>{selected.map((p) => { const s = p.model.training?.find((x) => x.id === id); return <td key={p.model.id}>{s ? s.disclosure === 'undisclosed' ? 'not disclosed' : s.label ?? s.kind.replaceAll('-', ' ') : '—'}</td> })}</tr>)}</tbody></table></div><div className={styles.compareArchitectures}>{selected.map((p) => <section key={p.model.id} aria-label={`Training data of ${p.model.name}`}><p>{p.model.name}</p><MixtureFigure data={p} /></section>)}</div></>}</article>
}
