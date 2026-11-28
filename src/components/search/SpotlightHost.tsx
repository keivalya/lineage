'use client'

import { lazy, Suspense, useEffect, useState } from 'react'
import { prefetchSearch } from './prefetch'
import { OPEN_SEARCH } from './events'

const Spotlight = lazy(() => import('./Spotlight'))

export function SpotlightHost() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  useEffect(() => {
    prefetchSearch()
    const onOpen = (event: Event) => {
      setQuery((event as CustomEvent<{ query?: string }>).detail?.query ?? '')
      setOpen(true)
    }
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      const editing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)
      if ((event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) || (event.key === '/' && !editing)) {
        event.preventDefault()
        setQuery('')
        setOpen(true)
      }
    }
    window.addEventListener(OPEN_SEARCH, onOpen)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener(OPEN_SEARCH, onOpen)
      window.removeEventListener('keydown', onKey)
    }
  }, [])
  return open ? <Suspense fallback={null}><Spotlight initialQuery={query} onClose={() => setOpen(false)} /></Suspense> : null
}
