import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Header } from '@/components/chrome/Header'
import { SpotlightHost } from '@/components/search/SpotlightHost'
import '@/styles/global.css'

export const metadata: Metadata = {
  title: { default: 'Lineage', template: '%s | Lineage' },
  description: 'Every vision-language-action, world-action and large behavior model, drawn from its papers.',
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f5f7' },
    { media: '(prefers-color-scheme: dark)', color: '#0e1218' },
  ],
}

// Applies a stored theme override before first paint, so there is no flash.
const themeScript = `try{var t=localStorage.getItem('lineage-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        <Header />
        <main id="content">{children}</main>
        <SpotlightHost />
      </body>
    </html>
  )
}
