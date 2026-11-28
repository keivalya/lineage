'use client'

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import styles from './primitives.module.css'

/**
 * Hover or focus shows the tip; Esc or leaving hides it (WCAG 1.4.13: dismissible, hoverable, persistent).
 * For SVG marks use OverlayTip instead.
 */
export function Tip({ content, children, className }: { content: ReactNode; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const id = useId()
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const show = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(true), 120)
  }
  const hide = () => {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setOpen(false), 80)
  }
  useEffect(() => () => clearTimeout(timer.current), [])
  return (
    <span
      className={`${styles.anchor} ${className ?? ''}`}
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={() => setOpen(true)}
      onBlur={() => setOpen(false)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') setOpen(false)
      }}
    >
      <span tabIndex={0} className={styles.trigger} aria-describedby={open ? id : undefined}>
        {children}
      </span>
      {open && (
        <span role="tooltip" id={id} className={styles.tip}>
          {content}
        </span>
      )}
    </span>
  )
}

export interface OverlayState {
  x: number
  y: number
  content: ReactNode
  pinned?: boolean
}

/** Tooltip state for marks inside an SVG: position is relative to the figure's container. */
export function useOverlay() {
  const [tip, setTip] = useState<OverlayState | null>(null)
  const container = useRef<HTMLDivElement>(null)
  const showAt = useCallback((el: Element, content: ReactNode, pinned = false) => {
    const box = container.current?.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    if (!box) return
    setTip({ x: Math.max(0, Math.min(r.left - box.left, box.width - 320)), y: r.bottom - box.top + 6, content, pinned })
  }, [])
  const hide = useCallback((force = false) => setTip((t) => (t?.pinned && !force ? t : null)), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTip(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  return { tip, showAt, hide, container }
}

export function OverlayTip({ tip }: { tip: OverlayState | null }) {
  if (!tip) return null
  return (
    <div role="tooltip" className={styles.overlay} style={{ left: tip.x, top: tip.y }}>
      {tip.content}
    </div>
  )
}
