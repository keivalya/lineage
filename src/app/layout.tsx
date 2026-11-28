import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { TopBar } from '@/components/chrome/TopBar'
import { SpotlightHost } from '@/components/search/SpotlightHost'
import '@/styles/global.css'

export const metadata: Metadata = {
  title: { default: 'Lineage', template: '%s | Lineage' },
  description: 'A sourced map of robot models, their foundations and their evolution.',
}

export const viewport: Viewport = {
  themeColor: '#0e1218',
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        <main id="content">
          <TopBar />
          {children}
        </main>
        <SpotlightHost />
      </body>
    </html>
  )
}
