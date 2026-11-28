'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import type { ModelView } from '@/lib/derive'
import type { Lane } from '@/schema'
import type { Capability, Source } from '@/schema'
import { Swatch } from '@/components/primitives/Swatch'
import { addToCompare } from '@/components/search/storage'
import type { ModelLayouts } from '@/lib/layout/types'
import styles from './field.module.css'

type Node = { model: ModelView; x: number; y: number }
const W = 1100
const LEFT = 170
const RIGHT = 35
const ROW = 100

/** Chronological, lane-based view. Positions come only from release date and the lane registry. */
export function LineageRiver({ models, lanes, capabilities, sources, layouts }: { models: ModelView[]; lanes: Lane[]; capabilities: Capability[]; sources: Source[]; layouts: Record<string, ModelLayouts> }) {
  const router = useRouter()
  const [year, setYear] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [showAdjacent, setShowAdjacent] = useState(false)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const ordered = useMemo(() => [...lanes].filter((l) => showAdjacent || !l.hiddenByDefault).sort((a, b) => a.order - b.order), [lanes, showAdjacent])
  const years = models.map((m) => Number((m.date.value ?? "").slice(0, 4))).filter(Number.isFinite)
  const minYear = Math.min(...years)
  const maxYear = Math.max(...years)
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      if (year === null) setYear(minYear)
      else if (year >= maxYear) setPlaying(false)
      else setYear(year + 1)
    }, 1100)
    return () => window.clearInterval(timer)
  }, [playing, year, minYear, maxYear])
  const x = (date: string) => LEFT + ((new Date(date.length === 7 ? `${date}-15` : date).getTime() - Date.UTC(minYear, 0, 1)) / (Date.UTC(maxYear + 1, 0, 1) - Date.UTC(minYear, 0, 1))) * (W - LEFT - RIGHT)
  const nodes: Node[] = []
  for (const [i, lane] of ordered.entries()) {
    const inLane = models.filter((m) => m.derived.lane === lane.id && m.date.value).sort((a, b) => (a.date.value ?? "").localeCompare(b.date.value ?? ""))
    inLane.forEach((m, j) => {
      const px = x(m.date.value ?? "")
      const nearby = inLane.slice(0, j).filter((p) => Math.abs(x(p.date.value ?? "") - px) < 38).length
      nodes.push({ model: m, x: px, y: 55 + i * ROW + (nearby % 3 - 1) * 18 })
    })
  }
  const visible = nodes.filter((n) => year === null || Number((n.model.date.value ?? "").slice(0, 4)) <= year)
  const byId = new Map(visible.map((n) => [n.model.id, n]))
  const chosen = visible.find((n) => n.model.id === selected)
  const previewLayout = chosen ? layouts[chosen.model.id]?.right : undefined
  const height = ordered.length * ROW + 28
  const milestones = models.flatMap((model) => (model.milestones ?? []).map((m) => ({ ...m, model }))).sort((a, b) => a.date.localeCompare(b.date)).filter((m, i, all) => all.findIndex((x) => x.capability === m.capability) === i)
  const families = [...new Set(models.map((m) => m.derived.color?.family).filter((x): x is NonNullable<typeof x> => !!x))]
  const move = (node: Node, direction: string) => {
    const laneIndex = ordered.findIndex((l) => l.id === node.model.derived.lane)
    const candidates = visible.filter((n) => direction === 'ArrowLeft' || direction === 'ArrowRight' ? n.model.derived.lane === node.model.derived.lane && (direction === 'ArrowLeft' ? n.x < node.x : n.x > node.x) : n.model.derived.lane === ordered[laneIndex + (direction === 'ArrowUp' ? -1 : 1)]?.id)
    candidates.sort((a, b) => direction === 'ArrowLeft' ? b.x - a.x : direction === 'ArrowRight' ? a.x - b.x : Math.abs(a.x - node.x) - Math.abs(b.x - node.x))
    if (candidates[0]) { setSelected(candidates[0].model.id); document.getElementById(`river-${candidates[0].model.id}`)?.focus() }
  }
  return <section aria-label="Model lineage river" className={styles.riverSection}>
    <div className={styles.riverControls}><button onClick={() => { if (playing) setPlaying(false); else { if (year === null || year >= maxYear) setYear(minYear); setPlaying(true) } }}>{playing ? 'Pause' : year === null || year >= maxYear ? 'Play from first year' : 'Resume'}</button><label>Through year <select value={year ?? 'all'} onChange={(e) => { setPlaying(false); setYear(e.target.value === 'all' ? null : Number(e.target.value)) }}><option value="all">All</option>{Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i).map((y) => <option key={y} value={y}>{y}</option>)}</select></label><label><input type="checkbox" checked={showAdjacent} onChange={(e) => setShowAdjacent(e.target.checked)} /> Adjacent world models</label></div>
    <div className={styles.riverScroll}><svg viewBox={`0 0 ${W} ${height}`} width={W} height={height} role="img" aria-label={`${visible.length} models in ${ordered.length} chronological lanes`}>
      {ordered.map((lane, i) => <g key={lane.id}><line x1={LEFT} x2={W - RIGHT} y1={55 + i * ROW} y2={55 + i * ROW} stroke="var(--rule)" /><text x="0" y={59 + i * ROW} className={styles.laneLabel}>{lane.label}</text></g>)}
      {Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i).map((y) => <g key={y}><line x1={x(`${y}-01-01`)} x2={x(`${y}-01-01`)} y1="20" y2={height - 18} stroke="var(--rule)" strokeDasharray="2 5" /><text x={x(`${y}-01-01`) + 4} y="15" className={styles.year}>{y}</text></g>)}
      {visible.flatMap((n) => n.model.derived.parents.map((p) => { const from = byId.get(p.id); return from ? <line key={`${p.id}-${n.model.id}`} x1={from.x} y1={from.y} x2={n.x} y2={n.y} stroke="var(--muted)" strokeWidth="1.2" strokeDasharray={p.relation === 'variant' ? '2 3' : p.relation === 'built-on' ? '5 4' : undefined} /> : null }))}
      {visible.map((node) => { const { model: m, x: px, y: py } = node; const color = m.derived.color; const radius = m.derived.totalParams.value ? Math.max(5, Math.min(11, 5 + Math.log10(m.derived.totalParams.value / 1e8))) : 7; return <g key={m.id} id={`river-${m.id}`} className={styles.riverNode} onMouseEnter={() => setSelected(m.id)} onClick={(e) => { if (e.shiftKey) { setCompareIds(addToCompare(m.id) ?? compareIds) } else router.push(`/m/${m.id}/`) }} role="button" tabIndex={0} onKeyDown={(e) => { if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) { e.preventDefault(); move(node, e.key) } else if (e.key === 'Enter') router.push(`/m/${m.id}/`); else if (e.key === ' ') { e.preventDefault(); setSelected(m.id) } }} aria-label={`${m.name}, ${m.date.value}`}><circle cx={px} cy={py} r={radius + 5} fill="transparent" /><circle cx={px} cy={py} r={radius} fill={color?.variant === 'donut' ? 'var(--ground)' : color ? `var(--rep-${color.family})` : 'var(--wash)'} stroke={color ? `var(--rep-${color.family}-stroke)` : 'var(--hatch)'} strokeWidth={color?.variant === 'donut' ? 3 : 1.5} /><text x={px + radius + 5} y={py + 4} className={styles.nodeLabel}>{m.name}</text></g> })}
    </svg></div>
    {chosen && <div className={styles.riverPreview}>{previewLayout && <svg viewBox={`0 0 ${previewLayout.width} ${previewLayout.height}`} role="img" aria-label={`${chosen.model.name} architecture preview`}>{previewLayout.nodes.map((n) => <rect key={n.id} x={n.x} y={n.y} width={n.w} height={n.h} fill={n.produces ? 'var(--ink)' : 'var(--wash)'} stroke="var(--muted)" />)}</svg>}<Swatch color={chosen.model.derived.color} /> <strong>{chosen.model.name}</strong> <span>{chosen.model.summary}</span> <Link href={`/m/${chosen.model.id}/`}>Open model</Link></div>}
    {compareIds.length > 0 && <p className={styles.caption}>{compareIds.length} model{compareIds.length === 1 ? '' : 's'} in comparison tray.{compareIds.length >= 2 && <> <Link href={`/compare/?m=${compareIds.join(',')}`}>Compare them</Link></>}</p>}
    <p className={styles.caption}>{visible.length} models through {year ?? maxYear}; position shows the first public date, and circle area follows reported or derived parameter count. An unknown count uses a neutral size.</p>
    <section aria-label="Action representation over time" className={styles.riverStream}>{families.map((family) => { const count = visible.filter((n) => n.model.derived.color?.family === family).length; return <div key={family} style={{ flex: Math.max(1, count), background: `var(--rep-${family})` }} title={`${family.replaceAll('-', ' ')}: ${count} models`}><span>{family.replaceAll('-', ' ')} · {count}</span></div> })}</section>
    <section aria-label="Earliest capability claims in this catalog" className={styles.milestones}><p className={styles.caption}>Earliest sourced capability claims in this catalog:</p>{milestones.filter((m) => year === null || Number(m.date.slice(0, 4)) <= year).map((m) => { const source = sources.find((s) => s.id === m.sources[0]?.id); return <p key={m.capability}><time dateTime={m.date}>{m.date.slice(0, 7)}</time> <strong>{capabilities.find((c) => c.id === m.capability)?.label ?? m.capability}</strong> · <Link href={`/m/${m.model.id}/`}>{m.model.name}</Link>{source && <> · <a href={source.url}>source</a></>}</p> })}</section>
  </section>
}
