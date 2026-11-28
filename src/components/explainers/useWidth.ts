'use client'

import { useEffect, useRef, useState } from 'react'

/** Width of an element in CSS pixels, tracked with ResizeObserver. Starts at `initial` for server render. */
export function useWidth<T extends HTMLElement>(initial: number) {
  const ref = useRef<T>(null)
  const [width, setWidth] = useState(initial)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.max(200, Math.round(entry.contentRect.width)))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

/** Live prefers-reduced-motion. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(mq.matches)
    mq.addEventListener('change', sync)
    const id = requestAnimationFrame(sync)
    return () => {
      cancelAnimationFrame(id)
      mq.removeEventListener('change', sync)
    }
  }, [])
  return reduced
}
