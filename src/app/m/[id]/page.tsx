import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ModelFigures } from '@/components/figures/ModelFigures'
import { formatDate } from '@/lib/format'
import { buildPageData } from '@/lib/model-page'
import { getSite } from '@/lib/site-data'
import styles from './page.module.css'

export const dynamicParams = false

export function generateStaticParams() {
  return getSite().models.map((m) => ({ id: m.id }))
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const m = getSite().models.find((x) => x.id === id)
  return m ? { title: m.name, description: m.summary } : {}
}

export default async function ModelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = buildPageData(getSite(), id)
  if (!data) notFound()
  const m = data.model
  const parent = m.derived.parents[0]
  const parentName = parent ? getSite().models.find((x) => x.id === parent.id)?.name : undefined
  return (
    <article className={styles.page}>
      <header className={styles.head}>
        <h1 className={styles.h1}>{m.name}</h1>
        <div className={styles.meta}>
          <span>{data.orgs.map((o) => o.name).join(', ')}</span>
          <time dateTime={m.date.value}>{formatDate(m.date.value)}</time>
        </div>
      </header>
      <p className={styles.lede}>{m.summary}</p>
      {m.delta && parent && (
        <p className={styles.lede2}>
          {m.delta}{' '}
          <span className={styles.relation}>
            Compared with <Link href={`/m/${parent.id}/`}>{parentName ?? parent.id}</Link>.
          </span>
        </p>
      )}
      <nav className={styles.shortcuts} aria-label="Model sections">
        {data.layouts && <a href="#architecture">Architecture</a>}
        <a href="#lineage">Lineage</a>
        <a href="#sources">Sources ({data.sources.length})</a>
        {(m.links.paper ?? m.links.project) && <a href={m.links.paper ?? m.links.project} target="_blank" rel="noreferrer">{m.links.paper ? 'Read paper' : 'Project website'} ↗</a>}
      </nav>
      <ModelFigures data={data} />
    </article>
  )
}
