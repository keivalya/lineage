'use client'

import Link from 'next/link'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { VIDEO_LINK_LABEL } from '@/lib/labels'
import type { TreeEdge, TreeGraph, TreeNode } from '@/lib/tree/graph'
import { computeDegrees, placeLabels, type ProjectedPoint } from '@/lib/tree/labels'
import type { LineageScene, Projected } from '@/lib/tree/scene'
import { edgeKey, layoutSpace } from '@/lib/tree/space'
import { layoutStrands } from '@/lib/tree/strands'
import { LineageTree2D } from './LineageTree2D'
import styles from './lineage-tree.module.css'
import { formatMonthYear, Relationships } from './Relationships'

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const KIND_LABEL: Record<TreeNode['kind'], string> = {
  foundation: 'foundation model',
  vla: 'vla',
  wam: 'world action model',
  policy: 'generalist policy',
  latent: 'latent-action model',
}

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

/**
 * The home-page lineage tree as a cinematic 3D scene. The light is WebGL (loaded on demand);
 * names, focus and click targets live in an SVG overlay that follows the camera every frame.
 * Falls back to the 2D renderer when WebGL is unavailable.
 */
export function LineageTree({ graph }: { graph: TreeGraph }) {
  const flat = useMemo(() => layoutStrands(graph), [graph])
  const space = useMemo(() => layoutSpace(flat), [flat])
  const [mode, setMode] = useState<'3d' | '2d'>('3d')
  const [ready, setReady] = useState(false)
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [focusIdx, setFocusIdx] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<LineageScene | null>(null)
  const nodeRefs = useRef(new Map<string, SVGGElement>())
  const labelRefs = useRef(new Map<string, SVGTextElement>())
  const yearRefs = useRef(new Map<number, SVGTextElement>())
  const proj = useRef(new Map<string, ProjectedPoint>())
  const live = useRef<{ selected: string | null; hovered: string | null; connected: Set<string> }>({ selected: null, hovered: null, connected: new Set() })
  const frames = useRef(0)
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean; pan: boolean } | null>(null)
  const touches = useRef(new Map<number, { x: number; y: number }>())
  const multiTouch = useRef(false)
  const lastTap = useRef<{ time: number; x: number; y: number } | null>(null)
  const suppressClick = useRef(false)

  const { nodeById, incoming, outgoing, degrees, order } = useMemo(() => {
    const byId = new Map(graph.nodes.map((n) => [n.id, n]))
    const inc = new Map<string, TreeEdge[]>()
    const out = new Map<string, TreeEdge[]>()
    for (const e of graph.edges) {
      inc.set(e.to, [...(inc.get(e.to) ?? []), e])
      out.set(e.from, [...(out.get(e.from) ?? []), e])
    }
    const ord = [...graph.nodes].sort((a, b) => (flat.nodes.get(a.id)?.x ?? 0) - (flat.nodes.get(b.id)?.x ?? 0))
    return { nodeById: byId, incoming: inc, outgoing: out, degrees: computeDegrees(graph), order: ord }
  }, [graph, flat])

  const focusId = selected ?? hovered
  const traced = useMemo(() => (focusId ? traceLineage(focusId, incoming, outgoing) : null), [focusId, incoming, outgoing])

  // Keep the per-frame overlay writer's view of the selection current.
  useEffect(() => {
    live.current = { selected, hovered, connected: traced?.nodes ?? new Set() }
    frames.current = 0
    const keys = traced ? new Set([...traced.edges].map((e) => edgeKey(e.from, e.to, e.relation))) : null
    sceneRef.current?.setHighlight(keys, traced?.nodes ?? null, hovered, selected)
  }, [traced, hovered, selected, ready])

  // Create the scene once the WebGL chunk arrives; fall back to 2D if it can't start.
  useEffect(() => {
    if (mode !== '3d') return
    let disposed = false
    let scene: LineageScene | null = null
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const intro = true

    const onFrame = (projected: Map<string, Projected>, years: { year: number; x: number; y: number; visible: boolean }[], w: number, h: number) => {
      frames.current++
      for (const [id, p] of projected) {
        const g = nodeRefs.current.get(id)
        if (g) {
          g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`)
          g.style.visibility = p.visible ? 'visible' : 'hidden'
        }
        const q = proj.current.get(id)
        if (q) {
          q.x = p.x
          q.y = p.y
          q.depth = p.depth
        } else proj.current.set(id, { x: p.x, y: p.y, depth: p.depth, scale: 1 })
      }
      let previousYear: { x: number; y: number } | null = null
      years.forEach((y) => {
        const el = yearRefs.current.get(y.year)
        if (!el) return
        el.setAttribute('x', y.x.toFixed(1))
        el.setAttribute('y', y.y.toFixed(1))
        const show = y.visible && (!previousYear || Math.hypot(y.x - previousYear.x, y.y - previousYear.y) >= 42)
        el.style.display = show ? '' : 'none'
        if (show) previousYear = y
      })
      if (frames.current % 3 !== 1) return
      const { selected: sel, hovered: hov, connected } = live.current
      const visibleOrder = order.filter((n) => projected.get(n.id)?.visible)
      const placed = placeLabels(visibleOrder, proj.current, { selected: sel, connected, degree: degrees, showAllFoundations: true, viewportWidth: w, viewportHeight: h })
      for (const n of order) {
        const el = labelRefs.current.get(n.id)
        if (!el) continue
        const l = placed.get(n.id)
        const p = projected.get(n.id)
        const show = !!p?.visible && ((l?.visible ?? false) || n.id === sel || n.id === hov)
        el.style.display = show ? '' : 'none'
        if (!show) continue
        el.setAttribute('x', String(l?.dx ?? 12))
        el.setAttribute('y', String(l?.dy ?? 4))
        el.setAttribute('text-anchor', l?.anchor ?? 'start')
        el.style.opacity = n.id === sel || n.id === hov ? '1' : clamp(1.3 - (p!.depth - 5) / 16, w < 720 ? 0.8 : 0.38, 1).toFixed(2)
      }
    }

    import('@/lib/tree/scene')
      .then(({ LineageScene: Scene, webglAvailable }) => {
        if (disposed || !canvas.current || !stage.current) return
        if (!webglAvailable()) {
          setMode('2d')
          return
        }
        try {
          scene = new Scene(canvas.current, space, { reducedMotion: reduced, intro, onFrame })
          sceneRef.current = scene
          const r = stage.current.getBoundingClientRect()
          scene.resize(r.width, r.height, window.devicePixelRatio || 1)
          setReady(true)
        } catch {
          setMode('2d')
        }
      })
      .catch(() => setMode('2d'))

    const ro = new ResizeObserver(([entry]) => {
      if (entry) scene?.resize(entry.contentRect.width, entry.contentRect.height, window.devicePixelRatio || 1)
    })
    if (stage.current) ro.observe(stage.current)

    const el = stage.current
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      sceneRef.current?.dolly(Math.exp(e.deltaY * 0.0012))
    }
    el?.addEventListener('wheel', onWheel, { passive: false })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !(e.target instanceof Element && e.target.closest('dialog'))) setSelected(null)
      const target = e.target
      const control = target instanceof Element && target.closest('input, textarea, select, button, a, [contenteditable], dialog')
      if (e.code === 'Space' && !control && !e.repeat) {
        e.preventDefault()
        setSelected(null)
        setHovered(null)
        sceneRef.current?.reset()
      }
    }
    window.addEventListener('keydown', onKey)

    return () => {
      disposed = true
      ro.disconnect()
      el?.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
      scene?.dispose()
      sceneRef.current = null
    }
  }, [mode, space, order, degrees])

  if (mode === '2d') return <LineageTree2D graph={graph} />

  const choose = (id: string) => {
    if (suppressClick.current) return
    setSelected(id)
    sceneRef.current?.flyTo(id)
  }

  const onNodeKey = (e: ReactKeyboardEvent<SVGGElement>, i: number) => {
    const here = proj.current.get(order[i]!.id)
    let j: number | null = null
    if (e.key === 'ArrowRight') j = Math.min(order.length - 1, i + 1)
    if (e.key === 'ArrowLeft') j = Math.max(0, i - 1)
    if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && here) {
      const dir = e.key === 'ArrowUp' ? -1 : 1
      let best = Infinity
      order.forEach((n, k) => {
        const p = proj.current.get(n.id)
        if (!p) return
        const dy = (p.y - here.y) * dir
        if (dy <= 4) return
        const d = dy + Math.abs(p.x - here.x) * 2
        if (d < best) {
          best = d
          j = k
        }
      })
    }
    if (e.key === 'Enter') {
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
      sceneRef.current?.flyTo(id)
    }
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.target instanceof Element && e.target.closest('button, a, aside') || (e.pointerType !== 'touch' && e.target instanceof Element && e.target.closest('[data-node]'))) return
    if (e.pointerType === 'touch') {
      touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (touches.current.size >= 2) {
        multiTouch.current = true
        lastTap.current = null
        if (drag.current) drag.current.moved = true
        return
      }
    }
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, pan: e.shiftKey || e.button === 2 }
    if (e.pointerType !== 'touch') e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const scene = sceneRef.current
    const r = stage.current?.getBoundingClientRect()
    if (scene && r && e.pointerType === 'mouse') scene.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1)
    const t = touches.current
    if (t.has(e.pointerId) && t.size === 2) {
      const before = [...t.values()]
      t.set(e.pointerId, { x: e.clientX, y: e.clientY })
      const after = [...t.values()]
      const midBeforeX = (before[0]!.x + before[1]!.x) * 0.5
      const midBeforeY = (before[0]!.y + before[1]!.y) * 0.5
      const midAfterX = (after[0]!.x + after[1]!.x) * 0.5
      const midAfterY = (after[0]!.y + after[1]!.y) * 0.5
      scene?.pan(midAfterX - midBeforeX, midAfterY - midBeforeY)
      const d0 = Math.hypot(before[0]!.x - before[1]!.x, before[0]!.y - before[1]!.y)
      const d1 = Math.hypot(after[0]!.x - after[1]!.x, after[0]!.y - after[1]!.y)
      if (d0 > 0 && d1 > 0) scene?.dolly(d0 / d1)
      if (drag.current) drag.current.moved = true
      return
    }
    if (t.has(e.pointerId)) t.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (e.pointerType === 'touch' && multiTouch.current) return
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (e.pointerType === 'touch' && !d.moved && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) e.currentTarget.setPointerCapture(e.pointerId)
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true
    d.x = e.clientX
    d.y = e.clientY
    if (d.pan) scene?.pan(dx, dy)
    else scene?.orbit(dx, dy)
  }
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const wasMulti = multiTouch.current
    touches.current.delete(e.pointerId)
    if (touches.current.size === 0) multiTouch.current = false
    if (drag.current?.id === e.pointerId) {
      const moved = drag.current.moved
      drag.current = null
      if (!moved && !wasMulti) {
        if (e.pointerType === 'touch') {
          const now = e.timeStamp
          const prev = lastTap.current
          if (prev && now - prev.time < 320 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 40) {
            lastTap.current = null
            suppressClick.current = true
            window.setTimeout(() => { suppressClick.current = false }, 350)
            setSelected(null)
            setHovered(null)
            sceneRef.current?.reset()
            return
          }
          lastTap.current = { time: now, x: e.clientX, y: e.clientY }
          if (!(e.target instanceof Element && e.target.closest('[data-node]'))) setSelected(null)
        } else {
          setSelected(null)
        }
      }
    }
  }

  const selectedNode = selected ? nodeById.get(selected) : undefined
  const directIn = selected ? (incoming.get(selected) ?? []) : []
  const directOut = selected ? (outgoing.get(selected) ?? []) : []
  const modelCount = graph.nodes.filter((n) => n.kind !== 'foundation').length
  const foundationCount = graph.nodes.length - modelCount

  return (
    <section aria-label="Lineage of robot models" className={styles.fullscreen}>
      <div
        ref={stage}
        className={styles.stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => sceneRef.current?.setPointer(0, 0)}
        onDoubleClick={() => {
          setSelected(null)
          setHovered(null)
          sceneRef.current?.reset()
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas
          ref={canvas}
          className={`${styles.canvas} ${styles.fade} ${ready ? styles.shown : ''}`}
          role="img"
          aria-label={`Timeline of robot model lineages, ${flat.minYear} to ${flat.maxYear}: ${modelCount} robot models branching from a trunk of ${foundationCount} foundation models`}
        />
        <svg className={styles.overlay} role="group" aria-label="Models on the timeline; use arrow keys to move between them">
          {space.years.map((y) => (
            <text
              key={y.year}
              ref={(el) => {
                if (el) yearRefs.current.set(y.year, el)
              }}
              className={styles.year}
              textAnchor="middle"
              style={{ display: 'none' }}
            >
              {y.year}
            </text>
          ))}
          {order.map((n, i) => {
            const isSel = selected === n.id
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
                style={{ visibility: 'hidden' }}
                className={`${styles.node} ${dim ? styles.dim : ''} ${isSel ? styles.selected : ''}`}
                role="button"
                tabIndex={i === focusIdx ? 0 : -1}
                aria-label={`${n.name}, ${KIND_LABEL[n.kind]}${n.date ? `, ${n.date.slice(0, 7)}` : ''}`}
                aria-pressed={isSel}
                onMouseEnter={() => { if (!sceneRef.current?.introPlaying) setHovered(n.id) }}
                onMouseLeave={() => setHovered((h) => (h === n.id ? null : h))}
                onFocus={() => {
                  setFocusIdx(i)
                  setHovered(n.id)
                  if (nodeRefs.current.get(n.id)?.style.visibility === 'hidden') sceneRef.current?.flyTo(n.id)
                }}
                onBlur={() => setHovered((h) => (h === n.id ? null : h))}
                onClick={() => choose(n.id)}
                onKeyDown={(e) => onNodeKey(e, i)}
              >
                <circle r={14} className={styles.hit} />
                {isSel && <circle r={11} className={styles.ringRipple} />}
                <circle r={9} className={styles.ring} />
                <text
                  ref={(el) => {
                    if (el) labelRefs.current.set(n.id, el)
                    else labelRefs.current.delete(n.id)
                  }}
                  className={n.kind === 'foundation' ? styles.foundationLabel : styles.label}
                  style={{ display: 'none' }}
                >
                  {n.name}
                </text>
              </g>
            )
          })}
        </svg>
      </div>

      {selectedNode && (
        <aside key={selectedNode.id} className={styles.card} aria-live="polite" aria-label={`Details for ${selectedNode.name}`}>
          <div className={styles.cardHead}>
            <div>
              <strong>{selectedNode.name}</strong>
              <span className={styles.meta}>
                <span>{selectedNode.kind === 'foundation' ? `${selectedNode.historical ? 'Historical work' : 'Foundation model'}${selectedNode.family ? `, ${selectedNode.family}` : ''}` : selectedNode.kind === 'vla' ? 'VLA' : KIND_LABEL[selectedNode.kind]}</span>
                {selectedNode.date && <span>{formatMonthYear(selectedNode.date)}</span>}
              </span>
            </div>
            <button type="button" className={styles.close} onClick={() => setSelected(null)} aria-label="Clear selection">
              ×
            </button>
          </div>
          {selectedNode.historical && <p className={styles.historySummary}>{selectedNode.summary}</p>}
          <Relationships key={selectedNode.id} incoming={directIn} outgoing={directOut} nodes={nodeById} choose={choose} />
          <div className={styles.cardLinks}>
            {selectedNode.href && <Link href={selectedNode.href}>Open model</Link>}
            {selectedNode.reel && <Link href={selectedNode.reel}>Watch the reel</Link>}
            {selectedNode.video && (
              <a
                href={selectedNode.video.url}
                target="_blank"
                rel="noreferrer"
                title={`${selectedNode.video.title} (${selectedNode.video.channel})`}
                aria-label={`${VIDEO_LINK_LABEL[selectedNode.video.kind]}: ${selectedNode.video.title} by ${selectedNode.video.channel}`}
              >
                {VIDEO_LINK_LABEL[selectedNode.video.kind]}
              </a>
            )}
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
