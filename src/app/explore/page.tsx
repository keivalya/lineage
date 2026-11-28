import { Suspense } from 'react'
import type { Metadata } from 'next'
import { ExploreView } from '@/components/field/ExploreView'
import { getSite } from '@/lib/site-data'

export const metadata: Metadata = { title: 'Design space' }
export default function ExplorePage() {
  const site = getSite()
  return <Suspense fallback={null}><ExploreView models={site.models} benchmarks={site.benchmarks} /></Suspense>
}
