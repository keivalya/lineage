'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TreeGraph, TreeNode } from '@/lib/tree/graph'
import styles from './lineage-tree.module.css'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function LineageTree({ graph }: { graph: TreeGraph }) {
  const [yaw, setYaw] = useState(-0.4)
  const [pitch, setPitch] = useState(0.5)
  const [zoom, setZoom] = useState(1)
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number; moved: boolean } | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  useEffect(() => { if (stageRef.current && stageRef.current.scrollWidth > stageRef.current.clientWidth) stageRef.current.scrollLeft = (stageRef.current.scrollWidth - stageRef.current.clientWidth) / 2 }, [])
  const nodes = useMemo(() => graph.nodes.filter((node) => kind === 'all' || node.kind === kind).filter((node) => !query || node.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())), [graph.nodes, kind, query])
  const nodeIds = new Set(nodes.map((node) => node.id))
  const visibleEdges = graph.edges.filter((edge) => nodeIds.has(edge.from) && nodeIds.has(edge.to))
  const selectedNode = graph.nodes.find((node) => node.id === selected)
  const selectedEdges = graph.edges.filter((edge) => edge.from === selected || edge.to === selected)
  const connected = new Set(selectedEdges.flatMap((edge) => [edge.from, edge.to]))
  const projected = useMemo(() => {
    const map = new Map<string, { x: number; y: number; depth: number; scale: number }>()
    for (const node of graph.nodes) {
      const rx = node.x * Math.cos(yaw) - node.z * Math.sin(yaw)
      const rz = node.x * Math.sin(yaw) + node.z * Math.cos(yaw)
      const ry = node.y * Math.cos(pitch) - rz * Math.sin(pitch)
      const depth = node.y * Math.sin(pitch) + rz * Math.cos(pitch)
      const perspective = 8 / (8 + depth)
      map.set(node.id, { x: 500 + rx * 98 * zoom * perspective, y: 315 - ry * 90 * zoom * perspective, depth, scale: perspective })
    }
    return map
  }, [graph.nodes, yaw, pitch, zoom])
  const ordered = [...nodes].sort((a, b) => (projected.get(b.id)?.depth ?? 0) - (projected.get(a.id)?.depth ?? 0))
  const reset = () => { setYaw(-0.4); setPitch(0.5); setZoom(1) }
  const choose = (node: TreeNode) => setSelected(node.id)

  return <section aria-label="Interactive model lineage tree" className={styles.section}>
    <div className={styles.topline}><p>{graph.nodes.filter((node) => node.kind !== 'foundation').length} robot models <span aria-hidden="true">/</span> {graph.nodes.filter((node) => node.kind === 'foundation').length} named foundations</p><p className={styles.desktopHint}>Drag to rotate. Select a node to trace its links.</p><p className={styles.mobileHint}>Swipe to explore. Use the controls to rotate.</p></div>
    <div className={styles.controls}>
      <label className={styles.search}>Find a model or foundation<input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search this tree" /></label>
      <label className={styles.filter}>Show<select value={kind} onChange={(event) => setKind(event.target.value)}><option value="all">All nodes</option><option value="foundation">Foundations</option><option value="vla">VLAs</option><option value="wam">WAMs</option><option value="policy">Other policies</option></select></label>
      <div className={styles.camera} aria-label="Tree camera controls"><button onClick={() => setYaw((value) => value - 0.22)} aria-label="Rotate left">↶</button><button onClick={() => setYaw((value) => value + 0.22)} aria-label="Rotate right">↷</button><button onClick={() => setZoom((value) => clamp(value + 0.18, 0.65, 1.8))} aria-label="Zoom in">+</button><button onClick={() => setZoom((value) => clamp(value - 0.18, 0.65, 1.8))} aria-label="Zoom out">−</button><button onClick={reset}>Reset view</button></div>
    </div>
    <div ref={stageRef} className={styles.stage} onPointerDown={(event) => { if (event.pointerType !== 'mouse' || event.target instanceof Element && event.target.closest('[data-node]')) return; drag.current = { x: event.clientX, y: event.clientY, yaw, pitch, moved: false }; event.currentTarget.setPointerCapture(event.pointerId) }} onPointerMove={(event) => { if (!drag.current) return; const dx = event.clientX - drag.current.x; const dy = event.clientY - drag.current.y; if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true; setYaw(drag.current.yaw + dx * 0.006); setPitch(clamp(drag.current.pitch + dy * 0.004, -0.58, 0.58)) }} onPointerUp={() => { drag.current = null }} onWheel={(event) => { if (event.ctrlKey) return; setZoom((value) => clamp(value - event.deltaY * 0.001, 0.65, 1.8)) }}>
      <svg viewBox="0 0 1000 630" role="img" aria-label={`Three-dimensional lineage tree with ${nodes.length} visible nodes`}>
        <g className={styles.guide}><ellipse cx="500" cy="324" rx="340" ry="130" /><line x1="500" x2="500" y1="65" y2="545" /><text x="504" y="60">LATER MODELS</text><text x="504" y="563">FOUNDATIONS</text></g>
        {visibleEdges.map((edge, index) => { const from = projected.get(edge.from)!; const to = projected.get(edge.to)!; const active = selected && (edge.from === selected || edge.to === selected); return <line key={`${edge.from}-${edge.to}-${index}`} className={`${styles.edge} ${active ? styles.activeEdge : ''}`} x1={from.x} y1={from.y} x2={to.x} y2={to.y} strokeDasharray={edge.relation === 'variant' ? '2 5' : edge.relation === 'backbone' ? '4 5' : undefined} /> })}
        {ordered.map((node) => { const point = projected.get(node.id)!; const active = selected === node.id; const dim = selected && !connected.has(node.id); return <g key={node.id} data-node={node.id} data-kind={node.kind} className={`${styles.node} ${active ? styles.activeNode : ''} ${dim ? styles.dimNode : ''}`} transform={`translate(${point.x} ${point.y})`} role="button" tabIndex={0} aria-label={`${node.name}, ${node.kind === 'foundation' ? 'foundation model' : node.kind}`} aria-pressed={active} onClick={() => choose(node)} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose(node) } }}><circle r="23" className={styles.hit} /><circle r={node.kind === 'foundation' ? 5 : 6.5} className={styles.mark} data-kind={node.kind} /><text x="13" y="4">{node.name}</text></g> })}
      </svg>
    </div>
    <div className={styles.details} aria-live="polite">{selectedNode ? <><div><strong>{selectedNode.name}</strong><span>{selectedNode.kind === 'foundation' ? 'Named foundation' : selectedNode.kind.toUpperCase()}{selectedNode.date ? ` · ${selectedNode.date.slice(0, 7)}` : ''}</span></div><div className={styles.relationships}>{selectedEdges.length ? selectedEdges.map((edge, index) => { const other = graph.nodes.find((node) => node.id === (edge.from === selected ? edge.to : edge.from)); return <span key={index}>{edge.from === selected ? 'Used by' : edge.relation === 'backbone' ? 'Built on' : edge.relation.replace('-', ' ')} {other?.name}{edge.source && <> · <a href={edge.source} target="_blank" rel="noreferrer">source</a></>}</span> }) : <span>No documented link in this catalog</span>}</div><div className={styles.links}>{selectedNode.href && <Link href={selectedNode.href}>Open model</Link>}{selectedNode.source && <a href={selectedNode.source} target="_blank" rel="noreferrer">Primary source</a>}<button onClick={() => setSelected(null)}>Clear selection</button></div></> : <p>Select a node to inspect its ancestry. Solid lines show model lineage; dashed lines show a documented backbone.</p>}</div>
    <p className={styles.note}>The tree contains the entries researched for this catalog so far. Position is a layout aid; the dates and links carry the evidence.</p>
    <div className={styles.foundationIndex} aria-label="Named foundations in this tree">{graph.nodes.filter((node) => node.kind === 'foundation').map((node) => <button key={node.id} onClick={() => choose(node)} aria-pressed={selected === node.id}>{node.name}</button>)}</div>
  </section>
}
