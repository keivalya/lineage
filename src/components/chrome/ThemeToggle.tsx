'use client'

import { useSyncExternalStore } from 'react'
import styles from './Header.module.css'

export const THEME_KEY = 'lineage-theme'
type Theme = 'light' | 'dark'

/** The theme in effect: the stored override, else the system preference. */
export function currentTheme(): Theme {
  const set = document.documentElement.dataset.theme
  if (set === 'light' || set === 'dark') return set
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function setTheme(theme: Theme | null) {
  const root = document.documentElement
  if (theme) root.dataset.theme = theme
  else delete root.dataset.theme
  try {
    if (theme) localStorage.setItem(THEME_KEY, theme)
    else localStorage.removeItem(THEME_KEY)
  } catch {
    // storage blocked: the choice lasts for this page only
  }
  window.dispatchEvent(new Event('lineage:theme'))
}

function subscribe(onChange: () => void) {
  const mq = window.matchMedia('(prefers-color-scheme: dark)')
  mq.addEventListener('change', onChange)
  window.addEventListener('lineage:theme', onChange)
  return () => {
    mq.removeEventListener('change', onChange)
    window.removeEventListener('lineage:theme', onChange)
  }
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => 'light' as Theme)
  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" className={styles.icon} onClick={() => setTheme(next)} aria-label={`Switch to ${next} theme`}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <circle cx="9" cy="9" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M9 2a7 7 0 0 1 0 14z" fill="currentColor" />
      </svg>
    </button>
  )
}
