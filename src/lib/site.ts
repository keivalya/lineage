/** Shape of generated/site.json: everything pages need, computed once at build time. Safe to import anywhere (types only). */
import type {
  Annotation,
  Benchmark,
  Capability,
  ChangelogEntry,
  Concept,
  Dataset,
  Embodiment,
  Foundation,
  Lane,
  Lineage,
  Method,
  Org,
  Source,
} from '@/schema'
import type { ModelView } from './derive'
import type { ModelLayouts } from './layout/types'

export interface SiteData {
  generatedAt: string
  models: ModelView[]
  foundations: Foundation[]
  methods: Method[]
  sources: Source[]
  orgs: Org[]
  embodiments: Embodiment[]
  datasets: Dataset[]
  benchmarks: Benchmark[]
  concepts: Concept[]
  lineages: Lineage[]
  annotations: Annotation[]
  lanes: Lane[]
  capabilities: Capability[]
  changelog: ChangelogEntry[]
  /** model id → architecture layouts (absent for models without an architecture) */
  layouts: Record<string, ModelLayouts>
  /** Stable component positions shared by all models in each lineage. */
  lineageLayouts?: Record<string, ModelLayouts>
}
