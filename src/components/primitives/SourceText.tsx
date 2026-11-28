'use client'

import type { ReactNode } from 'react'

/** Keep precise locators in the catalog while sending readers to the source itself. */
export function SourceText({ text, url }: { text: string; url?: string }): ReactNode {
  const parts = text.split(/(§[A-Za-z0-9.-]+(?:,\s*(?:Table|Fig\.?|Figure)\s*[A-Za-z0-9.-]+)?)/g)
  return parts.map((part, i) => part.startsWith('§') ? url ? <a key={i} href={url}>source</a> : 'source' : part)
}
