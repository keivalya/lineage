import { emptyRaw, type RawCatalog } from '@/lib/catalog'
import { validateCatalog } from '@/lib/validate'
import * as ex from './fixtures/example-catalog'

export const TODAY = '2026-11-28'
export const clone = <T>(x: T): T => structuredClone(x)

/** Mutable copy of the example catalog, keyed like /data. */
export function exampleFixture() {
  return clone({
    models: [ex.exampleModel] as Record<string, any>[],
    foundations: [] as Record<string, any>[],
    methods: [] as Record<string, any>[],
    sources: [ex.exampleSource, ex.benchSource] as Record<string, any>[],
    orgs: [ex.exampleOrg] as Record<string, any>[],
    embodiments: [ex.exampleArm] as Record<string, any>[],
    datasets: [ex.exampleData, ex.exampleWeb] as Record<string, any>[],
    benchmarks: [ex.exampleBench] as Record<string, any>[],
    concepts: [] as Record<string, any>[],
    lineages: [] as Record<string, any>[],
    annotations: [] as Record<string, any>[],
    lanes: [
      { id: 'lane-example', label: 'Example', order: 1, orgs: ['example-lab'] },
      { id: 'lane-wam', label: 'World action models', order: 2, classes: ['wam'] },
      { id: 'lane-open', label: 'Open', order: 3 },
    ] as Record<string, any>[],
    capabilities: [{ id: 'example-capability', label: 'Does an example thing' }] as Record<string, any>[],
  })
}
export type Fixture = ReturnType<typeof exampleFixture>

export function toRaw(f: Fixture): RawCatalog {
  const raw = emptyRaw()
  for (const kind of Object.keys(raw.entities) as (keyof RawCatalog['entities'])[]) {
    raw.entities[kind] = (f[kind] as { id: string }[]).map((data) => ({ file: `data/${kind}/${data.id}.ts`, data }))
  }
  raw.lanes = { file: 'data/lanes.ts', data: f.lanes }
  raw.capabilities = { file: 'data/capabilities.ts', data: f.capabilities }
  return raw
}

export function run(mutate?: (f: Fixture) => void) {
  const f = exampleFixture()
  mutate?.(f)
  return validateCatalog(toRaw(f), { today: TODAY })
}

export const errors = (r: ReturnType<typeof run>) => r.issues.filter((i) => i.level === 'error')
export const warnings = (r: ReturnType<typeof run>) => r.issues.filter((i) => i.level === 'warning')
export const hasError = (r: ReturnType<typeof run>, re: RegExp) => errors(r).some((i) => re.test(i.message))
