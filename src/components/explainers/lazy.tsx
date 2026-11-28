'use client'

import dynamic from 'next/dynamic'
import type { ExplainerId } from './registry'

const Loading = () => <div style={{ minHeight: 180 }} aria-busy="true" />

/** Explainers loaded on first use, so pages that only mention a concept don't ship its code. */
export const LAZY_EXPLAINERS: Record<ExplainerId, React.ComponentType<{ compact?: boolean }>> = {
  'flow-matching': dynamic(() => import('./flow-matching/FlowMatching'), { ssr: false, loading: Loading }),
  'action-tokenization': dynamic(() => import('./action-tokenization/ActionTokenization'), { ssr: false, loading: Loading }),
  'action-chunking': dynamic(() => import('./action-chunking/ActionChunking'), { ssr: false, loading: Loading }),
  'multi-system-control': dynamic(() => import('./multi-system-control/MultiSystem'), { ssr: false, loading: Loading }),
}
