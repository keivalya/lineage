'use client'

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import styles from './Popover.module.css'

export type CloseReason = 'escape' | 'outside' | 'blur'

/**
 * A non-modal popover anchored to an element, rendered in a portal so figures and overflow
 * containers can't clip it. Esc, a pointer-down outside, or focus leaving it closes it.
 */
export function Popover({
  open,
  anchor,
  id,
  label,
  width = 400,
  onClose,
  onPointerEnter,
  onPointerLeave,
  panelRef,
  children,
}: {
  open: boolean
  anchor: RefObject<HTMLElement | null>
  id: string
  label: string
  width?: number
  onClose: (reason: CloseReason) => void
  onPointerEnter?: () => void
  onPointerLeave?: () => void
  panelRef?: RefObject<HTMLDivElement | null>
  children: ReactNode
}) {
  const own = useRef<HTMLDivElement>(null)
  const ref = panelRef ?? own
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const a = anchor.current?.getBoundingClientRect()
      const p = ref.current
      if (!a || !p) return
      const vw = window.innerWidth
      const vh = window.innerHeight
      const w = Math.min(width, vw - 32)
      const h = p.offsetHeight
      const left = Math.max(16, Math.min(a.left, vw - w - 16))
      const below = a.bottom + 8
      const top = below + h > vh - 8 && a.top - h - 8 > 8 ? a.top - h - 8 : below
      setPos({ top, left, width: w })
    }
    place()
    const ro = new ResizeObserver(place)
    if (ref.current) ro.observe(ref.current)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, anchor, ref, width])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose('escape')
      }
    }
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node
      if (ref.current?.contains(t) || anchor.current?.contains(t)) return
      onClose('outside')
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('pointerdown', onDown, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('pointerdown', onDown, true)
    }
  }, [open, onClose, anchor, ref])

  if (!open || typeof document === 'undefined') return null
  return createPortal(
    <div
      ref={ref}
      id={id}
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      className={styles.panel}
      style={pos ? { top: pos.top, left: pos.left, width: pos.width } : { top: -9999, left: 0, width: Math.min(width, 9999) }}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onBlur={(e) => {
        const next = e.relatedTarget as Node | null
        if (next && (ref.current?.contains(next) || anchor.current?.contains(next))) return
        if (next) onClose('blur')
      }}
    >
      {children}
    </div>,
    document.body,
  )
}
