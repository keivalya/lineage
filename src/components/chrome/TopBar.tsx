'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SearchPill } from './SearchPill'
import styles from './TopBar.module.css'

/**
 * The only chrome, inside <main>: the search pill at the top right, and on every page
 * except home, the wordmark at the top left. Home lets the tree fill the screen.
 */
export function TopBar() {
  const home = usePathname() === '/'
  if (home) {
    return (
      <div className={styles.floating}>
        <SearchPill />
      </div>
    )
  }
  return (
    <div className={styles.bar}>
      <Link href="/" className={styles.wordmark}>
        Lineage
      </Link>
      <SearchPill />
    </div>
  )
}
