'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TreeEdge, TreeGraph, TreeNode, Vec3 } from '@/lib/tree/graph'
import { computeDegrees, placeLabels, projectNodes, projectPoint } from '@/lib/tree/labels'
import styles from './lineage-tree.module.css'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/** Compute full transitive upstream ancestors and downstream descendants for many-to-many lineage tracing. */
function traceLineage(
  startId: string,
  incoming: ReadonlyMap<string, TreeEdge[]>,
  outgoing: ReadonlyMap<string, TreeEdge[]>,
): { nodes: Set<string>; edges: Set<TreeEdge> } {
  const nodes = new Set<string>([startId])
  const edges = new Set<TreeEdge>()

  const upQueue = [startId]
  while (upQueue.length > 0) {
    const cur = upQueue.shift()!
    for (const edge of incoming.get(cur) ?? []) {
      edges.add(edge)
      if (!nodes.has(edge.from)) {
        nodes.add(edge.from)
        upQueue.push(edge.from)
      }
    }
  }

  const downQueue = [startId]
  while (downQueue.length > 0) {
    const cur = downQueue.shift()!
    for (const edge of outgoing.get(cur) ?? []) {
      edges.add(edge)
      if (!nodes.has(edge.to)) {
        nodes.add(edge.to)
        downQueue.push(edge.to)
      }
    }
  }

  return { nodes, edges }
}

/** Build a smooth SVG path through a list of projected 2D points. */
function polylinePath(pts: { x: number; y: number }[], closed = false): string {
  if (pts.length === 0) return ''
  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i]!.x.toFixed(1)} ${pts[i]!.y.toFixed(1)}`
  }
  return closed ? `${d} Z` : d
}

export function LineageTree({ graph }: { graph: TreeGraph }) {
  const [yaw, setYaw] = useState(-0.38)
  const [pitch, setPitch] = useState(0.32)
  const [zoom, setZoom] = useState(0.9)
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const [orbiting, setOrbiting] = useState(false)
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

  // Gentle alive 3D orbit when idle (automatically pauses on selection, drag, search, or reduced-motion).
  useEffect(() => {
    if (!orbiting || selected !== null || query.trim().length > 0) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    let frameId = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(50, now - last)
      last = now
      if (!drag.current) {
        setYaw((v) => v + dt * 0.00014)
      }
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [orbiting, selected, query])

  const { nodeById, incoming, outgoing, degrees, modelCount, foundationCount, foundations } = useMemo(() => {
    const byId = new Map<string, TreeNode>()
    const fnds: TreeNode[] = []
    let models = 0
    for (const node of graph.nodes) {
      byId.set(node.id, node)
      if (node.kind === 'foundation') fnds.push(node)
      else models++
    }
    const inc = new Map<string, TreeEdge[]>()
    const out = new Map<string, TreeEdge[]>()
    for (const edge of graph.edges) {
      inc.set(edge.to, [...(inc.get(edge.to) ?? []), edge])
      out.set(edge.from, [...(out.get(edge.from) ?? []), edge])
    }
    return {
      nodeById: byId,
      incoming: inc,
      outgoing: out,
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

  const focusId = selected ?? hovered
  const traced = useMemo(() => {
    if (!focusId) return null
    return traceLineage(focusId, incoming, outgoing)
  }, [focusId, incoming, outgoing])

  const selectedNode = selected ? nodeById.get(selected) : undefined
  const directIncoming = useMemo(() => (selected ? (incoming.get(selected) ?? []) : []), [incoming, selected])
  const directOutgoing = useMemo(() => (selected ? (outgoing.get(selected) ?? []) : []), [outgoing, selected])

  const cosY = Math.cos(yaw)
  const sinY = Math.sin(yaw)
  const cosP = Math.cos(pitch)
  const sinP = Math.sin(pitch)

  const projected = useMemo(() => projectNodes(graph.nodes, yaw, pitch, zoom), [graph.nodes, yaw, pitch, zoom])

  const trunkPath = useMemo(() => {
    const pts = graph.trunk.map((p) => projectPoint(p, cosY, sinY, cosP, sinP, zoom))
    return polylinePath(pts)
  }, [graph.trunk, cosY, sinY, cosP, sinP, zoom])

  const projectedRings = useMemo(() => {
    const segs = 28
    return graph.rings.map((ring) => {
      const pts: { x: number; y: number }[] = []
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2
        const v: Vec3 = { x: ring.radius * Math.cos(a), y: ring.y, z: ring.radius * 0.85 * Math.sin(a) }
        pts.push(projectPoint(v, cosY, sinY, cosP, sinP, zoom))
      }
      const labelPt = projectPoint({ x: ring.radius + 0.25, y: ring.y, z: 0 }, cosY, sinY, cosP, sinP, zoom)
      return { year: ring.year, path: polylinePath(pts, true), labelPt }
    })
  }, [graph.rings, cosY, sinY, cosP, sinP, zoom])

  // Depth-sorted 3D curved branches so background filaments render cleanly behind foreground boughs.
  const projectedEdges = useMemo(() => {
    return visibleEdges
      .map((edge) => {
        const from = projected.get(edge.from)!
        const to = projected.get(edge.to)!
        const c1 = projectPoint(edge.cp1, cosY, sinY, cosP, sinP, zoom)
        const c2 = projectPoint(edge.cp2, cosY, sinY, cosP, sinP, zoom)
        const depth = (from.depth + to.depth) * 0.5
        const targetNode = nodeById.get(edge.to)
        const sourceNode = nodeById.get(edge.from)
        const weight = Math.max(sourceNode?.weight ?? 1, targetNode?.weight ?? 1)
        const d = `M ${from.x.toFixed(1)} ${from.y.toFixed(1)} C ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}, ${c2.x.toFixed(1)} ${c2.y.toFixed(1)}, ${to.x.toFixed(1)} ${to.y.toFixed(1)}`
        return { edge, d, depth, weight, targetKind: targetNode?.kind ?? 'vla' }
      })
      .sort((a, b) => b.depth - a.depth)
  }, [visibleEdges, projected, cosY, sinY, cosP, sinP, zoom, nodeById])

  const ordered = useMemo(
    () => [...nodes].sort((a, b) => (projected.get(b.id)?.depth ?? 0) - (projected.get(a.id)?.depth ?? 0)),
    [nodes, projected],
  )

  const connectedSet = useMemo(() => traced?.nodes ?? new Set<string>(), [traced])

  const labels = useMemo(
    () =>
      placeLabels(ordered, projected, {
        selected,
        connected: connectedSet,
        degree: degrees,
        showAllFoundations: kind === 'foundation',
        searchActive: query.trim().length > 0,
      }),
    [ordered, projected, selected, connectedSet, degrees, kind, query],
  )

  const reset = () => {
    setYaw(-0.38)
    setPitch(0.32)
    setZoom(0.9)
    setSelected(null)
  }
  const choose = (node: TreeNode) => setSelected(node.id)

  const relationLabel = (rel: TreeEdge['relation']) => {
    if (rel === 'backbone') return 'Built on'
    if (rel === 'component') return 'Includes'
    if (rel === 'inspired-by') return 'Inspired by'
    if (rel === 'built-on') return 'Built on'
    return rel.replace('-', ' ')
  }

  return (
    <section aria-label="Interactive model lineage tree" className={styles.section}>
      <div className={styles.topline}>
        <p>
          {modelCount} robot models <span aria-hidden="true">/</span> {foundationCount} named foundations{' '}
          <span aria-hidden="true">/</span> {graph.edges.length} sourced links
        </p>
        <p className={styles.desktopHint}>Drag to orbit in 3D. Select any node to illuminate its full ancestry &amp; descendants.</p>
        <p className={styles.mobileHint}>Swipe to explore. Use the controls to orbit in 3D.</p>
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
            <option value="latent">Latent-action</option>
            <option value="policy">Other policies</option>
          </select>
        </label>
        <div className={styles.camera} aria-label="Tree camera controls">
          <button onClick={() => setOrbiting((v) => !v)} aria-pressed={orbiting} title="Toggle gentle 3D orbit">
            {orbiting ? 'Pause' : 'Orbit'}
          </button>
          <button onClick={() => setYaw((value) => value - 0.25)} aria-label="Rotate left">↶</button>
          <button onClick={() => setYaw((value) => value + 0.25)} aria-label="Rotate right">↷</button>
          <button onClick={() => setZoom((value) => clamp(value + 0.18, 0.55, 2.1))} aria-label="Zoom in">+</button>
          <button onClick={() => setZoom((value) => clamp(value - 0.18, 0.55, 2.1))} aria-label="Zoom out">−</button>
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
          const nextYaw = drag.current.yaw + dx * 0.0065
          const nextPitch = clamp(drag.current.pitch + dy * 0.0045, -0.62, 0.62)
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
          setZoom((value) => clamp(value - event.deltaY * 0.001, 0.55, 2.1))
        }}
      >
        <svg viewBox="0 0 1000 680" role="img" aria-label={`Three-dimensional lineage tree with ${nodes.length} visible nodes`}>
          <defs>
            <radialGradient id="tree-cosmos" cx="50%" cy="54%" r="62%">
              <stop offset="0%" stopColor="#132645" stopOpacity="0.92" />
              <stop offset="48%" stopColor="#0a1326" stopOpacity="0.96" />
              <stop offset="100%" stopColor="#050811" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="trunk-grad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#f0ca7d" stopOpacity="0.85" />
              <stop offset="42%" stopColor="#8ed4ff" stopOpacity="0.95" />
              <stop offset="78%" stopColor="#b9b8ff" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#e2a8ff" stopOpacity="0.72" />
            </linearGradient>
            <filter id="trunk-glow" x="-30%" y="-20%" width="160%" height="140%">
              <feGaussianBlur stdDeviation="5.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="filament-glow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="2.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="1000" height="680" fill="url(#tree-cosmos)" />

          {/* 3D Chronological Timeline Rings */}
          <g className={styles.rings} aria-hidden="true">
            {projectedRings.map((ring) => (
              <g key={ring.year}>
                <path d={ring.path} className={styles.ring} />
                <text x={ring.labelPt.x.toFixed(1)} y={ring.labelPt.y.toFixed(1)} className={styles.ringYear}>
                  {ring.year}
                </text>
              </g>
            ))}
          </g>

          {/* Central Living Luminous Trunk */}
          <g className={styles.trunkGroup} aria-hidden="true">
            <path d={trunkPath} className={styles.trunkAura} filter="url(#trunk-glow)" />
            <path d={trunkPath} className={styles.trunkCore} />
            <path d={trunkPath} className={styles.trunkPulse} />
          </g>

          {/* 3D Curved Organic Branches & Many-to-Many Filaments */}
          <g className={styles.branches}>
            {projectedEdges.map(({ edge, d, depth, weight, targetKind }, index) => {
              const isHighlighted = traced !== null && traced.edges.has(edge)
              const isDim = traced !== null && !isHighlighted
              const depthFade = clamp(1 - (depth + 3.5) / 14, 0.24, 0.96)
              const baseWidth = clamp(0.85 + weight * 0.32, 0.9, 2.4) * (0.75 + depthFade * 0.35)
              const isCross = edge.relation === 'inspired-by' || edge.relation === 'other'
              const isRoot = edge.relation === 'backbone' || edge.relation === 'component'
              const strokeColor = isHighlighted
                ? '#fff3d1'
                : isRoot
                  ? '#d7b97c'
                  : isCross
                    ? '#c684f5'
                    : targetKind === 'wam'
                      ? '#d28eff'
                      : targetKind === 'latent'
                        ? '#6fe5d0'
                        : targetKind === 'policy'
                          ? '#7dd3c8'
                          : '#8ecbff'

              return (
                <g key={`${edge.from}-${edge.to}-${edge.relation}-${index}`}>
                  {/* Soft luminous aura for highlighted or trunk-heavy branches */}
                  {(isHighlighted || (!isDim && weight >= 2.2)) && (
                    <path
                      d={d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isHighlighted ? baseWidth * 3.1 : baseWidth * 2.2}
                      strokeOpacity={isHighlighted ? 0.36 : 0.14 * depthFade}
                      filter="url(#filament-glow)"
                      className={styles.branchAura}
                    />
                  )}
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isHighlighted ? Math.max(2, baseWidth * 1.35) : baseWidth}
                    strokeOpacity={isHighlighted ? 0.95 : isDim ? 0.08 : (isCross ? 0.42 : 0.62) * depthFade}
                    strokeDasharray={isCross ? '3 5' : edge.relation === 'variant' ? '2 4' : isRoot ? '5 4' : undefined}
                    className={styles.branch}
                  />
                  {/* Flowing luminous energy pulse along active traced pathways or major trunk boughs */}
                  {(isHighlighted || (!isDim && weight >= 2.6)) && (
                    <path
                      d={d}
                      fill="none"
                      stroke={isHighlighted ? '#ffffff' : strokeColor}
                      strokeWidth={isHighlighted ? 1.6 : 1.15}
                      strokeOpacity={isHighlighted ? 0.9 : 0.48 * depthFade}
                      className={styles.branchFlow}
                    />
                  )}
                </g>
              )
            })}
          </g>

          {/* Depth-Sorted 3D Nodes */}
          {ordered.map((node) => {
            const point = projected.get(node.id)!
            const label = labels.get(node.id)
            const active = selected === node.id
            const inTrace = traced !== null && traced.nodes.has(node.id)
            const dim = traced !== null && !inTrace
            const hiddenLabel = label ? !label.visible : node.kind === 'foundation'
            const baseR = node.kind === 'foundation' ? 4.2 : 5.4
            const scaledR = clamp(baseR * point.scale + (node.weight - 1) * 0.7, 3.2, 8.2)
            return (
              <g
                key={node.id}
                data-node={node.id}
                data-kind={node.kind}
                data-label-hidden={hiddenLabel ? 'true' : undefined}
                className={`${styles.node} ${active ? styles.activeNode : ''} ${inTrace ? styles.tracedNode : ''} ${dim ? styles.dimNode : ''} ${hiddenLabel ? styles.hiddenLabel : ''}`}
                transform={`translate(${point.x.toFixed(1)} ${point.y.toFixed(1)})`}
                role="button"
                tabIndex={0}
                aria-label={`${node.name}, ${node.kind === 'foundation' ? 'foundation model' : node.kind}`}
                aria-pressed={active}
                onMouseEnter={() => setHovered(node.id)}
                onMouseLeave={() => setHovered((cur) => (cur === node.id ? null : cur))}
                onClick={() => choose(node)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    choose(node)
                  }
                }}
              >
                <circle r="10.5" className={styles.hit} />
                {(active || inTrace || node.weight >= 2.2) && (
                  <circle r={scaledR * 2.1} className={styles.halo} data-kind={node.kind} />
                )}
                <circle r={scaledR} className={styles.mark} data-kind={node.kind} />
                {(!hiddenLabel || active || hovered === node.id) && (
                  <text x={label?.dx ?? 11} y={label?.dy ?? 4} textAnchor={label?.anchor ?? 'start'}>
                    {node.name}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className={styles.legend} aria-label="Tree color and branch legend">
        <span><i className={styles.dotFoundation} /> Foundation root</span>
        <span><i className={styles.dotVla} /> VLA bough</span>
        <span><i className={styles.dotWam} /> World-action (WAM)</span>
        <span><i className={styles.dotLatent} /> Latent-action</span>
        <span><i className={styles.dotPolicy} /> Generalist policy</span>
        <span><i className={styles.lineSolid} /> Direct lineage</span>
        <span><i className={styles.lineDashed} /> Backbone / root</span>
        <span><i className={styles.lineCross} /> Cross-inspiration</span>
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
              {traced && traced.nodes.size > 1 && (
                <span className={styles.traceCount}>
                  {traced.nodes.size - 1} connected nodes across full lineage
                </span>
              )}
            </div>
            <div className={styles.relationships}>
              {directIncoming.length > 0 && (
                <div className={styles.relGroup}>
                  {directIncoming.map((edge, index) => {
                    const parent = nodeById.get(edge.from)
                    return (
                      <span key={`in-${index}`} className={styles.relItem}>
                        {relationLabel(edge.relation)}{' '}
                        <button type="button" className={styles.nodeJump} onClick={() => parent && choose(parent)}>
                          {parent?.name ?? edge.from}
                        </button>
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
                  })}
                </div>
              )}
              {directOutgoing.length > 0 && (
                <div className={styles.relGroup}>
                  {directOutgoing.map((edge, index) => {
                    const child = nodeById.get(edge.to)
                    return (
                      <span key={`out-${index}`} className={styles.relItem}>
                        {edge.relation === 'inspired-by' ? 'Inspired' : 'Used by'}{' '}
                        <button type="button" className={styles.nodeJump} onClick={() => child && choose(child)}>
                          {child?.name ?? edge.to}
                        </button>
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
                  })}
                </div>
              )}
              {directIncoming.length === 0 && directOutgoing.length === 0 && (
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
          <p>
            Select any foundation or robot model to illuminate its full upstream ancestry and downstream canopy. Solid glowing boughs show direct lineage; dashed gold tendrils show backbones; violet arcs show cross-lineage inspirations.
          </p>
        )}
      </div>
      <p className={styles.note}>
        The tree rises chronologically from foundational roots (2021–2025) through 2022–2026 robot lineages. Every branch links directly to a primary source.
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
