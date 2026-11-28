import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { EvolveView } from '@/components/field/EvolveView'
import { diff } from '@/lib/diff'
import { buildPageData } from '@/lib/model-page'
import { getSite } from '@/lib/site-data'

export const dynamicParams = false
export function generateStaticParams() { return getSite().lineages.map((l) => ({ lineage: l.id })) }
export async function generateMetadata({ params }: { params: Promise<{ lineage: string }> }): Promise<Metadata> {
  const { lineage } = await params
  const l = getSite().lineages.find((x) => x.id === lineage)
  return { title: l?.label ?? 'Lineage' }
}
export default async function EvolvePage({ params }: { params: Promise<{ lineage: string }> }) {
  const { lineage } = await params
  const site = getSite()
  const l = site.lineages.find((x) => x.id === lineage)
  if (!l) notFound()
  const pages = l.spine.map((id) => buildPageData(site, id)).filter((x): x is NonNullable<typeof x> => !!x)
  const deltas = pages.map((p, i) => i ? diff(pages[i - 1]!.model, p.model).summary.map((x) => x.text).slice(0, 6) : [])
  return <Suspense fallback={null}><EvolveView label={l.label} pages={pages} deltas={deltas} unionLayout={site.lineageLayouts?.[l.id] ?? null} /></Suspense>
}
