'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import type { TreeEdge, TreeGraph, TreeNode } from '@/lib/tree/graph'
import { computeDegrees, placeLabels, type ProjectedPoint } from '@/lib/tree/labels'
import { KIND_RGB, renderTree, sizeSurfaces, type Surfaces, type View } from '@/lib/tree/render'
import { layoutStrands, LAYOUT_H, LAYOUT_W } from '@/lib/tree/strands'
import styles from './lineage-tree.module.css'

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const KIND_LABEL: Record<TreeNode['kind'], string> = {
  foundation: 'foundation model',
  vla: 'vla',
  wam: 'world action model',
  policy: 'generalist policy',
  latent: 'latent-action model',
}

/** Full ancestry and descent of one node, through every relation. */
function traceLineage(start: string, incoming: ReadonlyMap<string, TreeEdge[]>, outgoing: ReadonlyMap<string, TreeEdge[]>) {
  const nodes = new Set<string>([start])
  const edges = new Set<TreeEdge>()
  for (const [map, dir] of [
    [incoming, 'from'],
    [outgoing, 'to'],
  ] as const) {
    const queue = [start]
    while (queue.length) {
      const cur = queue.shift()!
      for (const e of map.get(cur) ?? []) {
        edges.add(e)
        const next = e[dir]
        if (!nodes.has(next)) {
          nodes.add(next)
          queue.push(next)
        }
      }
    }
  }
  return { nodes, edges }
}

interface Cam {
  k: number
  px: number
  py: number
}

function baseScale(w: number, h: number) {
  const portrait = w / h < 1.1
  return portrait ? (h / LAYOUT_H) * 0.94 : Math.min(w / LAYOUT_W, h / LAYOUT_H)
}

/** Initial camera: whole timeline on wide screens; on narrow ones, fill the height and start at the present. */
function homeCam(w: number, h: number): Cam {
  const s = baseScale(w, h)
  const contentW = LAYOUT_W * s
  if (contentW <= w) return { k: 1, px: 0, py: 0 }
  return { k: 1, px: (w - contentW) / 2 - 8, py: 0 }
}

function viewFor(cam: Cam, w: number, h: number): View {
  const scale = baseScale(w, h) * cam.k
  return { scale, tx: (w - LAYOUT_W * scale) / 2 + cam.px, ty: (h - LAYOUT_H * scale) / 2 + cam.py }
}

export function LineageTree2D({ graph }: { graph: TreeGraph }) {
  const layout = useMemo(() => layoutStrands(graph), [graph])
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const surfaces = useRef<Surfaces | null>(null)
  const [size, setSize] = useState({ w: 1440, h: 800 })
  const [cam, setCam] = useState<Cam>({ k: 1, px: 0, py: 0 })
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focusIdx, setFocusIdx] = useState(0)
  const [reduced, setReduced] = useState(false)
  const quality = useRef(1)
  const dirty = useRef(true)
  const drag = useRef<{ id: number; x: number; y: number; px: number; py: number; moved: boolean } | null>(null)
  const pinch = useRef(new Map<number, { x: number; y: number }>())
  const nodeRefs = useRef(new Map<string, SVGGElement>())

  const { nodeById, incoming, outgoing, degrees, order } = useMemo(() => {
    const byId = new Map(graph.nodes.map((n) => [n.id, n]))
    const inc = new Map<string, TreeEdge[]>()
    const out = new Map<string, TreeEdge[]>()
    for (const e of graph.edges) {
      inc.set(e.to, [...(inc.get(e.to) ?? []), e])
      out.set(e.from, [...(out.get(e.from) ?? []), e])
    }
    const ord = [...graph.nodes].sort((a, b) => (layout.nodes.get(a.id)?.x ?? 0) - (layout.nodes.get(b.id)?.x ?? 0))
    return { nodeById: byId, incoming: inc, outgoing: out, degrees: computeDegrees(graph), order: ord }
  }, [graph, layout])

  const focusId = selected ?? hovered
  const traced = useMemo(() => (focusId ? traceLineage(focusId, incoming, outgoing) : null), [focusId, incoming, outgoing])
  const view = viewFor(cam, size.w, size.h)

  // Size to the element; reset the camera on first measure.
  useEffect(() => {
    const el = stage.current
    if (!el) return
    let first = true
    const ro = new ResizeObserver(([entry]) => {
      const w = Math.round(entry!.contentRect.width)
      const h = Math.round(entry!.contentRect.height)
      setSize({ w, h })
      if (first) {
        setCam(homeCam(w, h))
        first = false
      }
      dirty.current = true
    })
    ro.observe(el)
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setReduced(mq.matches)
    syncMotion()
    mq.addEventListener('change', syncMotion)
    return () => {
      ro.disconnect()
      mq.removeEventListener('change', syncMotion)
    }
  }, [])

  // Anything that changes the picture marks it dirty.
  useEffect(() => {
    dirty.current = true
  }, [cam, size, traced, selected, hovered])

  // Render loop: the fibres shimmer slowly; static under reduced motion or when hidden.
  useEffect(() => {
    if (!canvas.current) return
    if (!surfaces.current) {
      const make = () => document.createElement('canvas')
      surfaces.current = { main: canvas.current, glow: make(), near: make(), far: make() }
    }
    const surf = surfaces.current
    let raf = 0
    let last = 0
    const start = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const animate = !reduced && document.visibilityState === 'visible'
      if (!dirty.current && (!animate || now - last < 33)) return
      last = now
      dirty.current = false
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      sizeSurfaces(surf, size.w, size.h, dpr)
      const t0 = performance.now()
      renderTree(surf, layout, viewFor(cam, size.w, size.h), { time: animate ? (now - start) / 1000 : 0, traced, selected, hovered, quality: quality.current }, { ...size, dpr })
      const dt = performance.now() - t0
      if (dt > 26) quality.current = Math.max(0.4, quality.current - 0.1)
      else if (dt < 12) quality.current = Math.min(1, quality.current + 0.02)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [layout, cam, size, traced, selected, hovered, reduced])

  const zoomAt = (sx: number, sy: number, factor: number) => {
    setCam((c) => {
      const k = clamp(c.k * factor, 1, 7)
      const v = viewFor(c, size.w, size.h)
      const lx = (sx - v.tx) / v.scale
      const ly = (sy - v.ty) / v.scale
      const nv = viewFor({ ...c, k }, size.w, size.h)
      return { k, px: c.px + (sx - (lx * nv.scale + nv.tx)), py: c.py + (sy - (ly * nv.scale + nv.ty)) }
    })
  }

  // Wheel zoom around the cursor (non-passive so the page doesn't scroll).
  useEffect(() => {
    const el = stage.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, Math.exp(-e.deltaY * 0.0015))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })

  // Screen positions and collision-free labels.
  const projected = useMemo(() => {
    const m = new Map<string, ProjectedPoint>()
    for (const n of layout.nodes.values()) m.set(n.id, { x: n.x * view.scale + view.tx, y: n.y * view.scale + view.ty, depth: 0, scale: 1 })
    return m
  }, [layout, view.scale, view.tx, view.ty])
  const labels = useMemo(
    () => placeLabels(order, projected, { selected, connected: traced?.nodes ?? new Set(), degree: degrees, viewportWidth: size.w, viewportHeight: size.h }),
    [order, projected, selected, traced, degrees, size],
  )

  const centerOn = (id: string) => {
    const p = projected.get(id)
    if (!p) return
    if (p.x < 40 || p.x > size.w - 40 || p.y < 40 || p.y > size.h - 40) setCam((c) => ({ ...c, px: c.px + (size.w / 2 - p.x), py: c.py + (size.h / 2 - p.y) }))
  }
  const choose = (id: string) => {
    setSelected(id)
    centerOn(id)
  }

  const onNodeKey = (e: ReactKeyboardEvent<SVGGElement>, i: number) => {
    const here = projected.get(order[i]!.id)!
    let j: number | null = null
    if (e.key === 'ArrowRight') j = Math.min(order.length - 1, i + 1)
    if (e.key === 'ArrowLeft') j = Math.max(0, i - 1)
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      const dir = e.key === 'ArrowUp' ? -1 : 1
      let best = Infinity
      order.forEach((n, k) => {
        const p = projected.get(n.id)!
        const dy = (p.y - here.y) * dir
        if (dy <= 4) return
        const d = dy + Math.abs(p.x - here.x) * 2
        if (d < best) {
          best = d
          j = k
        }
      })
    }
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(order[i]!.id)
      return
    }
    if (j !== null) {
      e.preventDefault()
      setFocusIdx(j)
      const id = order[j]!.id
      nodeRefs.current.get(id)?.focus()
      setHovered(id)
      centerOn(id)
    }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest('[data-node], button, a, aside')) return
    pinch.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, px: cam.px, py: cam.py, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const pts = pinch.current
    if (pts.has(e.pointerId)) {
      const prev = pts.get(e.pointerId)!
      if (pts.size === 2) {
        const [a, b] = [...pts.entries()].map(([id, p]) => (id === e.pointerId ? { x: e.clientX, y: e.clientY } : p))
        const before = [...pts.values()]
        const d0 = Math.hypot(before[0]!.x - before[1]!.x, before[0]!.y - before[1]!.y)
        const d1 = Math.hypot(a!.x - b!.x, a!.y - b!.y)
        const rect = stage.current!.getBoundingClientRect()
        if (d0 > 0) zoomAt((a!.x + b!.x) / 2 - rect.left, (a!.y + b!.y) / 2 - rect.top, d1 / d0)
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
        return
      }
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY })
      void prev
    }
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.abs(dx) + Math.abs(dy) > 3) d.moved = true
    setCam((c) => ({ ...c, px: d.px + dx, py: d.py + dy }))
  }
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    pinch.current.delete(e.pointerId)
    if (drag.current?.id === e.pointerId) {
      if (!drag.current.moved) setSelected(null)
      drag.current = null
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const selectedNode = selected ? nodeById.get(selected) : undefined
  const directIn = selected ? (incoming.get(selected) ?? []) : []
  const directOut = selected ? (outgoing.get(selected) ?? []) : []
  const relationLabel = (rel: TreeEdge['relation']) =>
    rel === 'backbone' || rel === 'built-on' ? 'Built on' : rel === 'component' ? 'Includes' : rel === 'inspired-by' ? 'Inspired by' : rel === 'successor' ? 'Successor of' : rel === 'variant' ? 'Variant of' : 'Related to'
  const years = `${layout.minYear} to ${layout.maxYear}`
  const modelCount = graph.nodes.filter((n) => n.kind !== 'foundation').length
  const foundationCount = graph.nodes.length - modelCount

  return (
    <section aria-label="Lineage of robot models" className={styles.fullscreen}>
      <div ref={stage} className={styles.stage} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onDoubleClick={() => setCam(homeCam(size.w, size.h))}>
        <canvas
          ref={canvas}
          className={styles.canvas}
          role="img"
          aria-label={`Timeline of robot model lineages, ${years}: ${modelCount} robot models branching from a trunk of ${foundationCount} foundation models`}
        />
        <svg className={styles.overlay} width={size.w} height={size.h} viewBox={`0 0 ${size.w} ${size.h}`} role="group" aria-label="Models on the timeline; use arrow keys to move between them">
          {layout.years.map((y) => {
            const x = y.x * view.scale + view.tx
            return x > -20 && x < size.w + 20 ? (
              <text key={y.year} x={x} y={size.h - 18} className={styles.year} textAnchor="middle">
                {y.year}
              </text>
            ) : null
          })}
          {order.map((n, i) => {
            const p = projected.get(n.id)!
            const label = labels.get(n.id)
            const isSel = selected === n.id
            const showLabel = (label?.visible ?? false) || isSel || hovered === n.id
            const dim = traced !== null && !traced.nodes.has(n.id)
            return (
              <g
                key={n.id}
                ref={(el) => {
                  if (el) nodeRefs.current.set(n.id, el)
                  else nodeRefs.current.delete(n.id)
                }}
                data-node={n.id}
                data-kind={n.kind}
                transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
                className={`${styles.node} ${dim ? styles.dim : ''} ${isSel ? styles.selected : ''}`}
                role="button"
                tabIndex={i === focusIdx ? 0 : -1}
                aria-label={`${n.name}, ${KIND_LABEL[n.kind]}${n.date ? `, ${n.date.slice(0, 7)}` : ''}`}
                aria-pressed={isSel}
                onMouseEnter={() => setHovered(n.id)}
                onMouseLeave={() => setHovered((h) => (h === n.id ? null : h))}
                onFocus={() => {
                  setFocusIdx(i)
                  setHovered(n.id)
                }}
                onBlur={() => setHovered((h) => (h === n.id ? null : h))}
                onClick={() => choose(n.id)}
                onKeyDown={(e) => onNodeKey(e, i)}
              >
                <circle r={13} className={styles.hit} />
                <circle r={9} className={styles.ring} />
                {showLabel && (
                  <text x={label?.dx ?? 11} y={label?.dy ?? 4} textAnchor={label?.anchor ?? 'start'} className={n.kind === 'foundation' ? styles.foundationLabel : styles.label}>
                    {n.name}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className={styles.legend} aria-hidden="true">
        {(['vla', 'wam', 'policy', 'latent'] as const).map((k) => (
          <span key={k} className={styles.legendItem}>
            <span className={styles.legendSwatch} style={{ background: `rgb(${KIND_RGB[k].join(',')})` }} />
            {KIND_LABEL[k] === 'vla' ? 'VLA' : KIND_LABEL[k]}
          </span>
        ))}
        <span className={styles.legendItem}>
          <span className={styles.legendSwatch} style={{ background: '#eef6ff' }} />
          trunk: foundation models
        </span>
      </div>

      <div className={styles.zoom}>
        <button type="button" onClick={() => zoomAt(size.w / 2, size.h / 2, 1.5)} aria-label="Zoom in">
          +
        </button>
        <button type="button" onClick={() => zoomAt(size.w / 2, size.h / 2, 1 / 1.5)} aria-label="Zoom out">
          −
        </button>
        <button type="button" onClick={() => setCam(homeCam(size.w, size.h))}>
          Reset
        </button>
      </div>

      {selectedNode && (
        <aside className={styles.card} aria-live="polite" aria-label={`Details for ${selectedNode.name}`}>
          <div className={styles.cardHead}>
            <div>
              <strong>{selectedNode.name}</strong>
              <span className={styles.meta}>
                <span>{selectedNode.kind === 'foundation' ? `Foundation model${selectedNode.family ? `, ${selectedNode.family}` : ''}` : KIND_LABEL[selectedNode.kind] === 'vla' ? 'VLA' : KIND_LABEL[selectedNode.kind]}</span>
                {selectedNode.date && <span>{selectedNode.date.slice(0, 7)}</span>}
              </span>
            </div>
            <button type="button" className={styles.close} onClick={() => setSelected(null)} aria-label="Clear selection">
              ×
            </button>
          </div>
          <div className={styles.relationships}>
            {directIn.map((e, i) => {
              const parent = nodeById.get(e.from)
              return (
                <span key={`in-${i}`} className={styles.relItem}>
                  {relationLabel(e.relation)}{' '}
                  <button type="button" className={styles.nodeJump} onClick={() => parent && choose(parent.id)}>
                    {parent?.name ?? e.from}
                  </button>
                  {e.source && (
                    <a href={e.source} target="_blank" rel="noreferrer" className={styles.sourceLink}>
                      source
                    </a>
                  )}
                </span>
              )
            })}
            {directOut.slice(0, 8).map((e, i) => {
              const child = nodeById.get(e.to)
              return (
                <span key={`out-${i}`} className={styles.relItem}>
                  {e.relation === 'inspired-by' ? 'Inspired' : 'Used by'}{' '}
                  <button type="button" className={styles.nodeJump} onClick={() => child && choose(child.id)}>
                    {child?.name ?? e.to}
                  </button>
                </span>
              )
            })}
            {directOut.length > 8 && <span className={styles.meta}>and {directOut.length - 8} more</span>}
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
