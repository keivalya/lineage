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
  Model,
  Org,
  Source,
} from '@/schema'

/** Per-entity folders under /data. One file per entity, file name = id. */
export const ENTITY_DIRS = [
  'models',
  'foundations',
  'methods',
  'sources',
  'orgs',
  'embodiments',
  'datasets',
  'benchmarks',
  'concepts',
  'lineages',
  'annotations',
] as const
export type EntityKind = (typeof ENTITY_DIRS)[number]

export interface RawEntry {
  /** Path relative to the repo root, e.g. data/models/pi0.ts */
  file: string
  data: unknown
}

export interface RawCatalog {
  entities: Record<EntityKind, RawEntry[]>
  /** data/lanes.ts, data/capabilities.ts: default-export arrays. */
  lanes: RawEntry | null
  capabilities: RawEntry | null
  /** data/changelog/*.ts: default-export arrays. */
  changelog: RawEntry[]
}

export interface Catalog {
  models: Model[]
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
  /** entity id → file it came from */
  files: Map<string, string>
}

export const emptyRaw = (): RawCatalog => ({
  entities: Object.fromEntries(ENTITY_DIRS.map((k) => [k, []])) as unknown as Record<EntityKind, RawEntry[]>,
  lanes: null,
  capabilities: null,
  changelog: [],
})

export const byId = <T extends { id: string }>(xs: T[]): Map<string, T> => new Map(xs.map((x) => [x.id, x]))
