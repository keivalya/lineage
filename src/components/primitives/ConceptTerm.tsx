'use client'

import Link from 'next/link'
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { LAZY_EXPLAINERS } from '@/components/explainers/lazy'
import { EXPLAINERS, isExplainerId } from '@/components/explainers/registry'
import { Popover, type CloseReason } from './Popover'
import styles from './ConceptTerm.module.css'

const OPEN_DELAY = 180
const CLOSE_DELAY = 220

/**
 * A term that explains itself. Hover (after a short pause) or keyboard focus opens a preview of the
 * compact explainer; a click or Enter pins it and moves focus inside. Esc or clicking outside closes it
 * and returns focus. On touch, a tap toggles it. Explainer code loads on first open.
 */
export function ConceptTerm({ concept, children }: { concept: string; children: ReactNode }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const id = useId()
  const [open, setOpen] = useState(false)
  const [pinned, setPinned] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const focusInside = useRef(false)

  const clear = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => clear, [])

  const close = useCallback((reason: CloseReason) => {
    clear()
    setOpen(false)
    setPinned(false)
    if (reason === 'escape') trigger.current?.focus()
  }, [])

  useEffect(() => {
    if (open && focusInside.current) {
      focusInside.current = false
      requestAnimationFrame(() => panel.current?.focus())
    }
  }, [open])

  if (!isExplainerId(concept)) return <Link href={`/c/${concept}/`}>{children}</Link>
  const meta = EXPLAINERS[concept]
  const Body = LAZY_EXPLAINERS[concept]

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={styles.term}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return
          clear()
          if (!open) timer.current = setTimeout(() => setOpen(true), OPEN_DELAY)
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'mouse' || pinned) return
          clear()
          timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY)
        }}
        onFocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) setOpen(true)
        }}
        onBlur={(e) => {
          const next = e.relatedTarget as Node | null
          if (pinned || (next && panel.current?.contains(next))) return
          setOpen(false)
        }}
        onClick={(e) => {
          clear()
          if (pinned) {
            setPinned(false)
            setOpen(false)
            return
          }
          setPinned(true)
          setOpen(true)
          // Keyboard activation (detail 0) moves focus into the explainer's controls.
          if (e.detail === 0) focusInside.current = true
        }}
      >
        {children}
      </button>
      <Popover
        open={open}
        anchor={trigger}
        panelRef={panel}
        id={id}
        label={meta.name}
        onClose={close}
        onPointerEnter={clear}
        onPointerLeave={() => {
          if (pinned) return
          clear()
          timer.current = setTimeout(() => setOpen(false), CLOSE_DELAY)
        }}
      >
        <div className={styles.head}>
          <span className={styles.name}>{meta.name}</span>
          <Link href={`/c/${concept}/`} className={styles.more}>
            Full explainer
          </Link>
        </div>
        <Body compact />
      </Popover>
    </>
  )
}
