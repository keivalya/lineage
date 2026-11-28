/** Search documents: the compact, client-side view of the catalog written to public/search/docs.json. */
import type { ActionRep, Control, ModelClass, StageKind, Status } from '@/schema'
import type { ActionFamily } from '../derive'

export type DocType = 'model' | 'foundation' | 'lineage' | 'concept' | 'method' | 'dataset' | 'benchmark' | 'protocol' | 'org'

export interface FactAnswer {
  /** Display text, e.g. "3.3B", "50 actions", "not disclosed". */
  text: string
  status: Status | 'absent'
  /** Compact author and year; absent for derived or undisclosed facts. */
  source?: string
  sourceUrl?: string
  /** Formula for derived values. */
  formula?: string
}

export type FactKey = 'params' | 'chunk' | 'controlHz' | 'backbone' | 'released' | 'denoiseSteps' | 'actionHead' | 'license'

export interface Thumb {
  w: number
  h: number
  /** [x, y, w, h, role (0 component, 1 input, 2 output), compound (0/1), produces actions (0/1)] */
  nodes: [number, number, number, number, number, number, number][]
  /** polylines, flattened [x0, y0, x1, y1, …] */
  edges: number[][]
}

export interface BaseDoc {
  key: string
  id: string
  type: DocType
  name: string
  url: string
  aliases: string[]
  /** Secondary line in results, e.g. org name or dataset type. */
  sub?: string
  /** One sentence for the preview pane. */
  summary?: string
}

export interface ModelDoc extends BaseDoc {
  type: 'model'
  orgIds: string[]
  orgNames: string[]
  date?: string
  tier: 'A' | 'B' | 'C'
  params?: number
  paramsText?: string
  paramsStatus: Status | 'absent'
  actionRep?: ActionRep
  /** Every representation the model trains or deploys (primary, also, stage-level). */
  reps: ActionRep[]
  family?: { family: ActionFamily; variant: 'solid' | 'donut' }
  cls: ModelClass
  clsAlso: ModelClass[]
  control?: Control
  systems: number
  backboneFamily?: string
  backboneName?: string
  openness: string[]
  opennessLevel: number
  embodiment: string[]
  stages: StageKind[]
  lineage?: string
  benchmarks: string[]
  protocols: string[]
  methods: string[]
  datasets: string[]
  facts: Record<FactKey, FactAnswer>
  thumb?: Thumb
  spark?: { ids: string[]; names: string[]; dates: string[]; index: number }
  bibtex?: string
}

export interface OtherDoc extends BaseDoc {
  type: Exclude<DocType, 'model'>
}

export type SearchDoc = ModelDoc | OtherDoc

export interface SearchData {
  generatedAt: string
  docs: SearchDoc[]
  /** "a|b" (a dated no later than b) → top diff summary items from a to b. */
  compare: Record<string, string[]>
  /** Facet values for autocomplete and the phrase lexicon. */
  facets: FacetCatalog
}

export interface FacetValue {
  value: string
  label: string
  /** Extra words that map to this value ("flow" → flow-matching). */
  aliases: string[]
}

export type FacetKey =
  | 'org'
  | 'class'
  | 'head'
  | 'backbone'
  | 'year'
  | 'after'
  | 'before'
  | 'open'
  | 'bench'
  | 'params'
  | 'control'
  | 'embodiment'
  | 'lineage'
  | 'tier'

export type FacetCatalog = Partial<Record<FacetKey, FacetValue[]>>
