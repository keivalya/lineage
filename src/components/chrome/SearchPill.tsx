'use client'

import { useSyncExternalStore } from 'react'
import { openSearch } from '@/components/search/events'
import { prefetchSearch } from '@/components/search/prefetch'
import styles from './TopBar.module.css'

const noop = () => () => {}
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)

export function SearchPill() {
  const mac = useSyncExternalStore(noop, isMac, () => true)
  return (
    <button type="button" className={styles.pill} onClick={() => openSearch()} onMouseEnter={prefetchSearch} onFocus={prefetchSearch} aria-keyshortcuts="Meta+K Control+K /" aria-label="Search">
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <circle cx="6" cy="6" r="4.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9.2 9.2 12.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
      <span className={styles.pillLabel}>Search</span>
      <kbd className={styles.kbd}>{mac ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
  )
}
