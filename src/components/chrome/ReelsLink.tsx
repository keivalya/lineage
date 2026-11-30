import Link from 'next/link'
import { ReelIcon } from '@/components/primitives/ReelIcon'
import styles from './TopBar.module.css'

/** Opens the reels feed; sits to the left of the search pill. */
export function ReelsLink({ current }: { current: boolean }) {
  return (
    <Link href="/reels/" className={styles.reels} aria-label="Reels" title="Reels" aria-current={current ? 'page' : undefined}>
      <ReelIcon size={18} />
    </Link>
  )
}
