import Link from 'next/link'
import type { ReactNode } from 'react'

/**
 * Placeholder: links a term to its concept page. Replaced by the popover version
 * (hover or focus opens the compact explainer; Esc closes) in the explainers work.
 */
export function ConceptTerm({ concept, children }: { concept: string; children: ReactNode }) {
  return <Link href={`/c/${concept}/`}>{children}</Link>
}
