'use client'

import ActionChunking from './action-chunking/ActionChunking'
import ActionTokenization from './action-tokenization/ActionTokenization'
import FlowMatching from './flow-matching/FlowMatching'
import MultiSystem from './multi-system-control/MultiSystem'
import type { ExplainerId } from './registry'

const MAP: Record<ExplainerId, (p: { compact?: boolean }) => React.ReactNode> = {
  'flow-matching': FlowMatching,
  'action-tokenization': ActionTokenization,
  'action-chunking': ActionChunking,
  'multi-system-control': MultiSystem,
}

/** Full explainer, statically imported: for concept pages, where the explainer is the content. */
export function Explainer({ id, compact }: { id: ExplainerId; compact?: boolean }) {
  const C = MAP[id]
  return <C compact={compact} />
}
