'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TreeEdge, TreeGraph, TreeNode } from '@/lib/tree/graph'
import { computeDegrees, placeLabels, projectNodes } from '@/lib/tree/labels'
import styles from './lineage-tree.module.css'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

export function LineageTree({ graph }: { graph: TreeGraph }) {
  const [yaw, setYaw] = useState(-0.4)
  const [pitch, setPitch] = useState(0.45)
  const [zoom, setZoom] = useState(0.92)
  const [selected, setSelected] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number; moved: boolean } | null>(null)
  const raf = useRef<number | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (stageRef.current && stageRef.current.scrollWidth > stageRef.current.clientWidth) {
      stageRef.current.scrollLeft = (stageRef.current.scrollWidth - stageRef.current.clientWidth) / 2
    }
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current)
    }
  }, [])

  const { nodeById, edgesByNode, degrees, modelCount, foundationCount, foundations } = useMemo(() => {
    const byId = new Map<string, TreeNode>()
    const fnds: TreeNode[] = []
    let models = 0
    for (const node of graph.nodes) {
      byId.set(node.id, node)
      if (node.kind === 'foundation') fnds.push(node)
      else models++
    }
    const adj = new Map<string, TreeEdge[]>()
    for (const edge of graph.edges) {
      adj.set(edge.from, [...(adj.get(edge.from) ?? []), edge])
      adj.set(edge.to, [...(adj.get(edge.to) ?? []), edge])
    }
    return {
      nodeById: byId,
      edgesByNode: adj,
      degrees: computeDegrees(graph),
      modelCount: models,
      foundationCount: fnds.length,
      foundations: fnds,
    }
  }, [graph])

  const nodes = useMemo(() => {
    const q = query.trim().toLocaleLowerCase()
    return graph.nodes.filter((node) => (kind === 'all' || node.kind === kind) && (!q || node.name.toLocaleLowerCase().includes(q)))
  }, [graph.nodes, kind, query])

  const visibleEdges = useMemo(() => {
    const nodeIds = new Set(nodes.map((node) => node.id))
    return graph.edges.filter((edge) => nodeIds.has(edge.from) && nodeIds.has(edge.to))
  }, [graph.edges, nodes])

  const selectedNode = selected ? nodeById.get(selected) : undefined
  const selectedEdges = useMemo(() => (selected ? (edgesByNode.get(selected) ?? []) : []), [edgesByNode, selected])
  const connected = useMemo(() => new Set(selectedEdges.flatMap((edge) => [edge.from, edge.to])), [selectedEdges])

  const projected = useMemo(() => projectNodes(graph.nodes, yaw, pitch, zoom), [graph.nodes, yaw, pitch, zoom])

  const ordered = useMemo(
    () => [...nodes].sort((a, b) => (projected.get(b.id)?.depth ?? 0) - (projected.get(a.id)?.depth ?? 0)),
    [nodes, projected],
  )

  const labels = useMemo(
    () =>
      placeLabels(ordered, projected, {
        selected,
        connected,
        degree: degrees,
        showAllFoundations: kind === 'foundation',
        searchActive: query.trim().length > 0,
      }),
    [ordered, projected, selected, connected, degrees, kind, query],
  )

  const reset = () => {
    setYaw(-0.4)
    setPitch(0.45)
    setZoom(0.92)
  }
  const choose = (node: TreeNode) => setSelected(node.id)

  return (
    <section aria-label="Interactive model lineage tree" className={styles.section}>
      <div className={styles.topline}>
        <p>
          {modelCount} robot models <span aria-hidden="true">/</span> {foundationCount} named foundations
        </p>
        <p className={styles.desktopHint}>Drag to rotate. Select a node to trace its links.</p>
        <p className={styles.mobileHint}>Swipe to explore. Use the controls to rotate.</p>
      </div>
      <div className={styles.controls}>
        <label className={styles.search}>
          Find a model or foundation
          <input value={query} onChange={(event) => setQuery(event.target.value)} type="search" placeholder="Search this tree" />
        </label>
        <label className={styles.filter}>
          Show
          <select value={kind} onChange={(event) => setKind(event.target.value)}>
            <option value="all">All nodes</option>
            <option value="foundation">Foundations</option>
            <option value="vla">VLAs</option>
            <option value="wam">WAMs</option>
            <option value="policy">Other policies</option>
          </select>
        </label>
        <div className={styles.camera} aria-label="Tree camera controls">
          <button onClick={() => setYaw((value) => value - 0.22)} aria-label="Rotate left">↶</button>
          <button onClick={() => setYaw((value) => value + 0.22)} aria-label="Rotate right">↷</button>
          <button onClick={() => setZoom((value) => clamp(value + 0.18, 0.55, 2.0))} aria-label="Zoom in">+</button>
          <button onClick={() => setZoom((value) => clamp(value - 0.18, 0.55, 2.0))} aria-label="Zoom out">−</button>
          <button onClick={reset}>Reset view</button>
        </div>
      </div>
      <div
        ref={stageRef}
        className={styles.stage}
        onPointerDown={(event) => {
          if (event.pointerType !== 'mouse' || (event.target instanceof Element && event.target.closest('[data-node]'))) return
          drag.current = { x: event.clientX, y: event.clientY, yaw, pitch, moved: false }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          if (!drag.current) return
          const dx = event.clientX - drag.current.x
          const dy = event.clientY - drag.current.y
          if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true
          const nextYaw = drag.current.yaw + dx * 0.006
          const nextPitch = clamp(drag.current.pitch + dy * 0.004, -0.58, 0.58)
          if (raf.current !== null) cancelAnimationFrame(raf.current)
          raf.current = requestAnimationFrame(() => {
            setYaw(nextYaw)
            setPitch(nextPitch)
            raf.current = null
          })
        }}
        onPointerUp={() => {
          drag.current = null
        }}
        onWheel={(event) => {
          if (event.ctrlKey) return
          setZoom((value) => clamp(value - event.deltaY * 0.001, 0.55, 2.0))
        }}
      >
        <svg viewBox="0 0 1000 630" role="img" aria-label={`Three-dimensional lineage tree with ${nodes.length} visible nodes`}>
          <g className={styles.guide}>
            <ellipse cx="500" cy="340" rx="355" ry="135" />
            <line x1="500" x2="500" y1="55" y2="565" />
            <text x="504" y="50">LATER MODELS</text>
            <text x="504" y="582">FOUNDATIONS</text>
          </g>
          {visibleEdges.map((edge, index) => {
            const from = projected.get(edge.from)!
            const to = projected.get(edge.to)!
            const active = selected !== null && (edge.from === selected || edge.to === selected)
            return (
              <line
                key={`${edge.from}-${edge.to}-${index}`}
                className={`${styles.edge} ${active ? styles.activeEdge : ''}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                strokeDasharray={edge.relation === 'variant' ? '2 5' : edge.relation === 'backbone' || edge.relation === 'component' ? '4 5' : undefined}
              />
            )
          })}
          {ordered.map((node) => {
            const point = projected.get(node.id)!
            const label = labels.get(node.id)
            const active = selected === node.id
            const dim = selected !== null && !connected.has(node.id) && !active
            const hiddenLabel = label ? !label.visible : node.kind === 'foundation'
            return (
              <g
                key={node.id}
                data-node={node.id}
                data-kind={node.kind}
                data-label-hidden={hiddenLabel ? 'true' : undefined}
                className={`${styles.node} ${active ? styles.activeNode : ''} ${dim ? styles.dimNode : ''} ${hiddenLabel ? styles.hiddenLabel : ''}`}
                transform={`translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`}
                role="button"
                tabIndex={0}
                aria-label={`${node.name}, ${node.kind === 'foundation' ? 'foundation model' : node.kind}`}
                aria-pressed={active}
                onClick={() => choose(node)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    choose(node)
                  }
                }}
              >
                <circle r="11" className={styles.hit} />
                <circle r={node.kind === 'foundation' ? 4.5 : 6} className={styles.mark} data-kind={node.kind} />
                <text x={label?.dx ?? 11} y={label?.dy ?? 4} textAnchor={label?.anchor ?? 'start'}>
                  {node.name}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className={styles.details} aria-live="polite">
        {selectedNode ? (
          <>
            <div>
              <strong>{selectedNode.name}</strong>
              <span>
                {selectedNode.kind === 'foundation'
                  ? `Named foundation${selectedNode.family ? ` (${selectedNode.family})` : ''}`
                  : selectedNode.kind.toUpperCase()}
                {selectedNode.date ? ` · ${selectedNode.date.slice(0, 7)}` : ''}
              </span>
            </div>
            <div className={styles.relationships}>
              {selectedEdges.length ? (
                selectedEdges.map((edge, index) => {
                  const other = nodeById.get(edge.from === selected ? edge.to : edge.from)
                  return (
                    <span key={index}>
                      {edge.from === selected
                        ? 'Used by'
                        : edge.relation === 'backbone'
                          ? 'Built on'
                          : edge.relation.replace('-', ' ')}{' '}
                      {other?.name}
                      {edge.source && (
                        <>
                          {' '}
                          ·{' '}
                          <a href={edge.source} target="_blank" rel="noreferrer">
                            source
                          </a>
                        </>
                      )}
                    </span>
                  )
                })
              ) : (
                <span>No documented link in this catalog</span>
              )}
            </div>
            <div className={styles.links}>
              {selectedNode.href && <Link href={selectedNode.href}>Open model</Link>}
              {selectedNode.source && (
                <a href={selectedNode.source} target="_blank" rel="noreferrer">
                  Primary source
                </a>
              )}
              <button onClick={() => setSelected(null)}>Clear selection</button>
            </div>
          </>
        ) : (
          <p>Select a node to inspect its ancestry. Solid lines show model lineage; dashed lines show a documented backbone or component.</p>
        )}
      </div>
      <p className={styles.note}>
        The tree contains the entries researched for this catalog so far. Position is a layout aid; the dates and links carry the evidence.
      </p>
      <div className={styles.foundationIndex} aria-label="Named foundations in this tree">
        {foundations.map((node) => (
          <button key={node.id} onClick={() => choose(node)} aria-pressed={selected === node.id}>
            {node.name}
          </button>
        ))}
      </div>
    </section>
  )
}
