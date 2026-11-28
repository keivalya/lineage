import { Suspense } from 'react'
import type { Metadata } from 'next'
import { CompareView } from '@/components/field/CompareView'
import { buildPageData } from '@/lib/model-page'
import { getSite } from '@/lib/site-data'

export const metadata: Metadata = { title: 'Compare models' }
export default function ComparePage() {
  const site = getSite()
  const pages = site.models.map((m) => buildPageData(site, m.id)).filter((x): x is NonNullable<typeof x> => !!x)
  return <Suspense fallback={null}><CompareView pages={pages} /></Suspense>
}
