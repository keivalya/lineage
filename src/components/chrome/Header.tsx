import Link from 'next/link'
import styles from './Header.module.css'
import { SearchPill } from './SearchPill'
import { ThemeToggle } from './ThemeToggle'

/** The only chrome: wordmark, search pill, theme toggle. No nav bar. */
export function Header() {
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.wordmark}>
        Lineage
      </Link>
      <div className={styles.tools}>
        <SearchPill />
        <ThemeToggle />
      </div>
    </header>
  )
}
