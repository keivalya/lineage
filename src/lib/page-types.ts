/** Serializable data handed from the model page (server) to its figures (client). */
import type { ActionRep, DatasetType, EmbodimentCategory, FigureId, SourceKind } from '@/schema'
import type { ActionFamily, ModelView } from './derive'
import type { ModelLayouts } from './layout/types'

export interface SourceInfo {
  id: string
  n: number
  title: string
  /** "Black, Brown, Driess and 21 others, 2024" */
  byline: string
  venue?: string
  url: string
  kind: SourceKind
  bibtex: string
  /** facts on this page that cite it */
  uses: number
}

export interface Peer {
  id: string
  name: string
  value: number
  lo?: number
  hi?: number
  self: boolean
  parent: boolean
  color: { family: ActionFamily; variant: 'solid' | 'donut' } | null
  variant?: string
  reportedBy: 'authors' | 'third-party'
  conditions?: Record<string, string>
}

export interface ProtocolPanel {
  key: string
  benchmark: { id: string; name: string }
  protocol: { id: string; label: string; metric: { label: string; unit: string; range: [number, number]; higherIsBetter: boolean } }
  setting: string
  conditions?: Record<string, string>
  conditionLabels: Record<string, string>
  peers: Peer[]
  /** Same protocol, different conditions or setting: shown dimmed, never compared. */
  incomparable: Peer[]
}

export interface RelNode {
  id: string
  name: string
  date?: string
  relation: string
  delta?: string
  color: { family: ActionFamily; variant: 'solid' | 'donut' } | null
}

export interface DatasetInfo {
  id: string
  name: string
  types: DatasetType[]
  access: string
  /** 1 (closest to the target robot) … 6 (web) */
  ramp: number
}

export interface PageData {
  model: ModelView
  layouts: ModelLayouts | null
  orgs: { id: string; name: string }[]
  sources: SourceInfo[]
  datasets: Record<string, DatasetInfo>
  embodiments: Record<string, { id: string; name: string; category: EmbodimentCategory }>
  methods: Record<string, { id: string; name: string; concept?: string }>
  protocols: ProtocolPanel[]
  relatives: { parents: RelNode[]; children: RelNode[]; siblings: RelNode[] }
  captions: Partial<Record<FigureId | 'sources', string>>
  /** concept ids that exist, for linking terms */
  concepts: string[]
  /** action representation → concept id */
  conceptForRep: Partial<Record<ActionRep, string>>
}
