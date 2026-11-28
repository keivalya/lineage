'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { TreeEdge, TreeGraph, TreeNode, Vec3 } from '@/lib/tree/graph'
import { computeDegrees, placeLabels, projectNodes, projectPoint } from '@/lib/tree/labels'
import styles from './lineage-tree.module.css'

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

/** Deterministic deep-space background starfield (no runtime randomness / hydration mismatch). */
const BG_STARS = Array.from({ length: 110 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 78.233) * 43758.5453
  const s2 = Math.sin(i * 93.9898 + 19.133) * 24634.6345
  const s3 = Math.sin(i * 45.164 + 63.726) * 19283.4712
  const fx = s1 - Math.floor(s1)
  const fy = s2 - Math.floor(s2)
  const fz = s3 - Math.floor(s3)
  return {
    x: +(fx * 1440).toFixed(1),
    y: +(fy * 860).toFixed(1),
    r: +(0.45 + fz * 1.25).toFixed(2),
    o: +(0.18 + fz * 0.52).toFixed(2),
    twinkle: i % 5 === 0,
  }
})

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

function polylinePath(pts: { x: number; y: number }[], closed = false): string {
  if (pts.length === 0) return ''
  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${pts[i]!.x.toFixed(1)} ${pts[i]!.y.toFixed(1)}`
  }
  return closed ? `${d} Z` : d
}

/** 4-point diffraction starlight flare path centered at (0, 0). */
function starFlarePath(radius: number): string {
  const r = radius.toFixed(1)
  const k = (radius * 0.14).toFixed(1)
  return `M 0 -${r} L ${k} -${k} L ${r} 0 L ${k} ${k} L 0 ${r} L -${k} ${k} L -${r} 0 L -${k} -${k} Z`
}

export function LineageTree({ graph }: { graph: TreeGraph }) {
  const [yaw, setYaw] = useState(-0.38)
  const [pitch, setPitch] = useState(0.28)
  const [zoom, setZoom] = useState(1.0)
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number; moved: boolean } | null>(null)
  const raf = useRef<number | null>(null)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      if (raf.current !== null) cancelAnimationFrame(raf.current)
    }
  }, [])

  const { nodeById, incoming, outgoing, degrees } = useMemo(() => {
    const byId = new Map<string, TreeNode>()
    for (const node of graph.nodes) byId.set(node.id, node)
    const inc = new Map<string, TreeEdge[]>()
    const out = new Map<string, TreeEdge[]>()
    for (const edge of graph.edges) {
      inc.set(edge.to, [...(inc.get(edge.to) ?? []), edge])
      out.set(edge.from, [...(out.get(edge.from) ?? []), edge])
    }
    return { nodeById: byId, incoming: inc, outgoing: out, degrees: computeDegrees(graph) }
  }, [graph])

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
    const segs = 32
    return graph.rings.map((ring) => {
      const pts: { x: number; y: number }[] = []
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2
        const v: Vec3 = { x: ring.radius * Math.cos(a), y: ring.y, z: ring.radius * 0.85 * Math.sin(a) }
        pts.push(projectPoint(v, cosY, sinY, cosP, sinP, zoom))
      }
      const labelPt = projectPoint({ x: ring.radius + 0.22, y: ring.y, z: 0 }, cosY, sinY, cosP, sinP, zoom)
      return { year: ring.year, path: polylinePath(pts, true), labelPt }
    })
  }, [graph.rings, cosY, sinY, cosP, sinP, zoom])

  const projectedEdges = useMemo(() => {
    return graph.edges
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
  }, [graph.edges, projected, cosY, sinY, cosP, sinP, zoom, nodeById])

  const ordered = useMemo(
    () => [...graph.nodes].sort((a, b) => (projected.get(b.id)?.depth ?? 0) - (projected.get(a.id)?.depth ?? 0)),
    [graph.nodes, projected],
  )

  const connectedSet = useMemo(() => traced?.nodes ?? new Set<string>(), [traced])

  const labels = useMemo(
    () =>
      placeLabels(ordered, projected, {
        selected,
        connected: connectedSet,
        degree: degrees,
        viewportWidth: 1440,
        viewportHeight: 860,
      }),
    [ordered, projected, selected, connectedSet, degrees],
  )

  const choose = (node: TreeNode) => setSelected(node.id)

  const relationLabel = (rel: TreeEdge['relation']) => {
    if (rel === 'backbone' || rel === 'built-on') return 'Built on'
    if (rel === 'component') return 'Includes'
    if (rel === 'inspired-by') return 'Inspired by'
    return rel.replace('-', ' ')
  }

  return (
    <section aria-label="Interactive model lineage tree" className={styles.fullscreen}>
      <div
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
          const nextYaw = drag.current.yaw + dx * 0.0055
          const nextPitch = clamp(drag.current.pitch + dy * 0.004, -0.62, 0.62)
          if (raf.current !== null) cancelAnimationFrame(raf.current)
          raf.current = requestAnimationFrame(() => {
            setYaw(nextYaw)
            setPitch(nextPitch)
            raf.current = null
          })
        }}
        onPointerUp={() => {
          if (drag.current && !drag.current.moved) setSelected(null)
          drag.current = null
        }}
        onDoubleClick={() => {
          setYaw(-0.38)
          setPitch(0.28)
          setZoom(1.0)
        }}
        onWheel={(event) => {
          if (event.ctrlKey) return
          setZoom((value) => clamp(value - event.deltaY * 0.0009, 0.6, 2.2))
        }}
      >
        <svg
          viewBox="0 0 1440 860"
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`Three-dimensional lineage tree with ${graph.nodes.length} visible nodes`}
        >
          <defs>
            <radialGradient id="space-bg" cx="50%" cy="54%" r="65%">
              <stop offset="0%" stopColor="#102140" stopOpacity="0.95" />
              <stop offset="46%" stopColor="#081022" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#03060e" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="trunk-grad" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor="#f5d184" stopOpacity="0.9" />
              <stop offset="44%" stopColor="#94daff" stopOpacity="0.96" />
              <stop offset="78%" stopColor="#c4b5ff" stopOpacity="0.94" />
              <stop offset="100%" stopColor="#eab0ff" stopOpacity="0.78" />
            </linearGradient>
            <radialGradient id="star-halo-foundation" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff8dc" stopOpacity="0.95" />
              <stop offset="32%" stopColor="#f6cc78" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f6cc78" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="star-halo-vla" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="34%" stopColor="#8fd4ff" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#5aaeff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="star-halo-wam" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fff2ff" stopOpacity="0.95" />
              <stop offset="34%" stopColor="#d896ff" stopOpacity="0.58" />
              <stop offset="100%" stopColor="#b066ff" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="star-halo-policy" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#effffb" stopOpacity="0.95" />
              <stop offset="34%" stopColor="#75e8d4" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#42c8b2" stopOpacity="0" />
            </radialGradient>
            <filter id="trunk-glow" x="-30%" y="-20%" width="160%" height="140%">
              <feGaussianBlur stdDeviation="6.5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
            <filter id="filament-glow" x="-25%" y="-25%" width="150%" height="150%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <rect x="0" y="0" width="1440" height="860" fill="url(#space-bg)" />

          {/* Ambient Deep-Space Starfield */}
          <g className={styles.starfield} aria-hidden="true">
            {BG_STARS.map((s, i) => (
              <circle
                key={i}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="#d8e9ff"
                opacity={s.o}
                className={s.twinkle ? styles.twinkle : undefined}
              />
            ))}
          </g>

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
              const depthFade = clamp(1 - (depth + 3.5) / 14, 0.22, 0.96)
              const baseWidth = clamp(0.8 + weight * 0.34, 0.9, 2.7) * (0.75 + depthFade * 0.35)
              const isCross = edge.relation === 'inspired-by' || edge.relation === 'other'
              const isRoot = edge.relation === 'backbone' || edge.relation === 'component'
              const strokeColor = isHighlighted
                ? '#fff5d6'
                : isRoot
                  ? '#e6c278'
                  : isCross
                    ? '#ca8cff'
                    : targetKind === 'wam'
                      ? '#d896ff'
                      : targetKind === 'latent' || targetKind === 'policy'
                        ? '#76e6d3'
                        : '#91d0ff'

              return (
                <g key={`${edge.from}-${edge.to}-${edge.relation}-${index}`}>
                  {(isHighlighted || (!isDim && weight >= 2.2)) && (
                    <path
                      d={d}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={isHighlighted ? baseWidth * 3.2 : baseWidth * 2.3}
                      strokeOpacity={isHighlighted ? 0.42 : 0.16 * depthFade}
                      filter="url(#filament-glow)"
                      className={styles.branchAura}
                    />
                  )}
                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isHighlighted ? Math.max(2.1, baseWidth * 1.35) : baseWidth}
                    strokeOpacity={isHighlighted ? 0.96 : isDim ? 0.08 : (isCross ? 0.44 : 0.66) * depthFade}
                    strokeDasharray={isCross ? '3 5' : edge.relation === 'variant' ? '2 4' : isRoot ? '5 4' : undefined}
                    className={styles.branch}
                  />
                  {(isHighlighted || (!isDim && weight >= 2.8)) && (
                    <path
                      d={d}
                      fill="none"
                      stroke={isHighlighted ? '#ffffff' : strokeColor}
                      strokeWidth={isHighlighted ? 1.7 : 1.15}
                      strokeOpacity={isHighlighted ? 0.92 : 0.5 * depthFade}
                      className={styles.branchFlow}
                    />
                  )}
                </g>
              )
            })}
          </g>

          {/* Depth-Sorted Luminous Star Nodes (prominence -> brightness & starlight flare) */}
          {ordered.map((node) => {
            const point = projected.get(node.id)!
            const label = labels.get(node.id)
            const active = selected === node.id
            const inTrace = traced !== null && traced.nodes.has(node.id)
            const dim = traced !== null && !inTrace
            const hiddenLabel = label ? !label.visible : node.kind === 'foundation'

            // Influence / luminosity scales with node.weight (1.0 -> 5.0)
            const prominence = clamp((node.weight - 1) / 3.5, 0, 1)
            const coreR = clamp((2.6 + prominence * 3.8) * point.scale, 2.2, 7.6)
            const haloR = coreR * (2.6 + prominence * 2.1)
            const flareR = coreR * (2.8 + prominence * 2.6)
            const haloId =
              node.kind === 'foundation'
                ? 'url(#star-halo-foundation)'
                : node.kind === 'wam'
                  ? 'url(#star-halo-wam)'
                  : node.kind === 'policy' || node.kind === 'latent'
                    ? 'url(#star-halo-policy)'
                    : 'url(#star-halo-vla)'

            return (
              <g
                key={node.id}
                data-node={node.id}
                data-kind={node.kind}
                data-label-hidden={hiddenLabel ? 'true' : undefined}
                className={`${styles.node} ${active ? styles.activeNode : ''} ${inTrace ? styles.tracedNode : ''} ${dim ? styles.dimNode : ''}`}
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
                <circle r="11" className={styles.hit} />
                {/* Radial luminous starlight glow scaled by influence */}
                <circle
                  r={active ? haloR * 1.45 : haloR}
                  fill={haloId}
                  opacity={active ? 1 : inTrace ? 0.92 : clamp(0.45 + prominence * 0.55, 0.45, 1)}
                  className={styles.starHalo}
                />
                {/* 4-point diffraction spikes on influential / active / traced stars */}
                {(prominence >= 0.28 || active || inTrace) && (
                  <path
                    d={starFlarePath(active ? flareR * 1.35 : flareR)}
                    className={styles.starFlare}
                    data-kind={node.kind}
                    opacity={active ? 0.95 : clamp(0.38 + prominence * 0.58, 0.38, 0.92)}
                  />
                )}
                {/* Star body + white-hot incandescent center */}
                <circle r={coreR} className={styles.mark} data-kind={node.kind} />
                <circle r={Math.max(1.2, coreR * 0.48)} fill="#ffffff" className={styles.starCore} />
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

      {/* Minimal floating glass details card — appears only when a star is selected */}
      {selectedNode && (
        <aside className={styles.card} aria-live="polite" aria-label={`Details for ${selectedNode.name}`}>
          <div className={styles.cardHead}>
            <div>
              <strong>{selectedNode.name}</strong>
              <span className={styles.meta}>
                {selectedNode.kind === 'foundation'
                  ? `Foundation${selectedNode.family ? ` · ${selectedNode.family}` : ''}`
                  : selectedNode.kind.toUpperCase()}
                {selectedNode.date ? ` · ${selectedNode.date.slice(0, 7)}` : ''}
              </span>
            </div>
            <button type="button" className={styles.close} onClick={() => setSelected(null)} aria-label="Clear selection">
              ×
            </button>
          </div>
          <div className={styles.relationships}>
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
            {directOutgoing.slice(0, 8).map((edge, index) => {
              const child = nodeById.get(edge.to)
              return (
                <span key={`out-${index}`} className={styles.relItem}>
                  {edge.relation === 'inspired-by' ? 'Inspired' : 'Used by'}{' '}
                  <button type="button" className={styles.nodeJump} onClick={() => child && choose(child)}>
                    {child?.name ?? edge.to}
                  </button>
                </span>
              )
            })}
            {directOutgoing.length > 8 && <span className={styles.meta}>+{directOutgoing.length - 8} more descendants</span>}
          </div>
          <div className={styles.cardLinks}>
            {selectedNode.href && <Link href={selectedNode.href}>Open model</Link>}
            {selectedNode.source && (
              <a href={selectedNode.source} target="_blank" rel="noreferrer">
                Primary source
              </a>
            )}
          </div>
        </aside>
      )}
    </section>
  )
}
