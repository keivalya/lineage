import Link from 'next/link'
import { formatDate } from '@/lib/format'
import { getSite } from '@/lib/site-data'
import styles from './home.module.css'
import { LineageTree } from '@/components/field/LineageTree'
import { buildTreeGraph } from '@/lib/tree/graph'

export default function Home() {
  const site = getSite()
  const orgName = (id: string) => site.orgs.find((o) => o.id === id)?.name ?? id
  const models = [...site.models].sort((a, b) => (b.date.value ?? '').localeCompare(a.date.value ?? ''))
  return (
    <div className={styles.page}>
      <h1 className={styles.h1}>Where robot models come from.</h1>
      <LineageTree graph={buildTreeGraph(site.models, site.sources, site.foundations)} />
      <section aria-label="All models, newest first" className={styles.index}>
        <ol className={styles.list}>
          {models.map((m) => (
            <li key={m.id} className={styles.row}>
              <Link href={`/m/${m.id}/`} className={styles.name}>
                {m.name}
              </Link>
              <span className={styles.org}>{m.org.map(orgName).join(', ')}</span>
              <time className={styles.date} dateTime={m.date.value}>
                {formatDate(m.date.value)}
              </time>
            </li>
          ))}
        </ol>
        <p className={styles.caption}>
          {models.length} models so far, newest first.
        </p>
      </section>
    </div>
  )
}
