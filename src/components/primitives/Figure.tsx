import type { ReactNode } from 'react'
import styles from './primitives.module.css'

/**
 * Every figure: an accessible section (screen readers get structure; sighted users see no heading),
 * the figure itself, and one plain-sentence caption.
 */
export function Figure({ id, label, caption, children }: { id: string; label: string; caption?: string; children: ReactNode }) {
  return (
    <section id={id} aria-label={label} data-figure={label} className={styles.section}>
      <figure className={styles.figure}>
        {children}
        {caption && <figcaption className={styles.caption}>{caption}</figcaption>}
      </figure>
    </section>
  )
}
