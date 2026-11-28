'use client'

import { useEffect, useState } from 'react'
import styles from './primitives.module.css'

/** Scroll position as dots in the right margin; the label appears on hover or focus. */
export function DotRail() {
  const [figures, setFigures] = useState<{ id: string; label: string }[]>([])
  const [current, setCurrent] = useState<string | null>(null)
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>('section[data-figure]')]
    // Reading the DOM once after mount is the point of this effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFigures(els.map((el) => ({ id: el.id, label: el.dataset.figure ?? el.id })))
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (visible[0]) setCurrent(visible[0].target.id)
      },
      { rootMargin: '-35% 0px -55% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
  if (figures.length < 2) return null
  return (
    <nav aria-label="Figures on this page" className={styles.rail}>
      {figures.map((f) => (
        <button
          key={f.id}
          type="button"
          className={styles.dot}
          aria-current={current === f.id}
          aria-label={f.label}
          onClick={() => document.getElementById(f.id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })}
        >
          <span className={styles.dotLabel} aria-hidden="true">
            {f.label}
          </span>
        </button>
      ))}
    </nav>
  )
}
