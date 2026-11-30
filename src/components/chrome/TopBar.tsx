'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ReelsLink } from './ReelsLink'
import { SearchPill } from './SearchPill'
import styles from './TopBar.module.css'

/**
 * The only chrome, inside <main>: the reels link and search pill at the top right, and on every
 * page except home, the wordmark at the top left. Home lets the tree fill the screen; the reels
 * feed floats the bar over its own full-screen scroller.
 */
export function TopBar() {
  const path = usePathname()
  const reels = path.startsWith('/reels')
  const actions = (
    <div className={styles.actions}>
      <ReelsLink current={reels} />
      <SearchPill />
    </div>
  )
  if (path === '/') return <div className={styles.floating}>{actions}</div>
  return (
    <div className={reels ? styles.over : styles.bar}>
      <Link href="/" className={styles.wordmark}>
        Lineage
      </Link>
      {actions}
    </div>
  )
}
