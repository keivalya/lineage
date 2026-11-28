import type { ReactNode } from 'react'

/** Templates remount on navigation, so the arrival animation runs for client routes too. */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-transition">{children}</div>
}
