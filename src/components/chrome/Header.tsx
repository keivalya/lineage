import Link from 'next/link'
import styles from './Header.module.css'
import { SearchPill } from './SearchPill'

/** Minimal chrome: wordmark and search pill. No nav bar. */
export function Header() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.wordmark}>
        Lineage
      </Link>
      <div className={styles.tools}>
        <SearchPill />
      </div>
    </header>
  )
}
