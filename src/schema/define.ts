/**
 * The only module data files may import. Every helper returns a plain object,
 * so nothing in /data is computed: what you see in a data file is what ships.
 */
import type { z } from 'zod'
import type { Confidence, Fact, Qualifier, SourceRef } from './fact'
import type { Model } from './model'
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
} from './registries'

type In<S extends z.ZodType> = z.input<S>

// ── entity definers (identity functions that give autocomplete) ─────
export const defineModel = (m: In<typeof Model>) => m
export const defineFoundation = (f: In<typeof Foundation>) => f
export const defineMethod = (m: In<typeof Method>) => m
export const defineSource = (s: In<typeof Source>) => s
export const defineOrg = (o: In<typeof Org>) => o
export const defineEmbodiment = (e: In<typeof Embodiment>) => e
export const defineDataset = (d: In<typeof Dataset>) => d
export const defineBenchmark = (b: In<typeof Benchmark>) => b
export const defineConcept = (c: In<typeof Concept>) => c
export const defineLineage = (l: In<typeof Lineage>) => l
export const defineAnnotation = (a: In<typeof Annotation>) => a
export const defineLanes = (l: In<typeof Lane>[]) => l
export const defineCapabilities = (c: In<typeof Capability>[]) => c
export const defineChangelog = (c: In<typeof ChangelogEntry>[]) => c

// ── fact helpers ────────────────────────────────────────────────────
type Refs = SourceRef | SourceRef[]
const list = (r: Refs): SourceRef[] => (Array.isArray(r) ? r : [r])

interface ValueOpts {
  /** The source's own wording, e.g. "~3B". */
  asReported?: string
  qualifier?: Qualifier
  note?: string
  confidence?: Confidence
}

/** A source reference. The locator is required: "§3.2", "Table 4", "Fig. 2", "README". */
export const src = (id: string, locator: string, quote?: string): SourceRef =>
  quote === undefined ? { id, locator } : { id, locator, quote }

/** A value stated by at least one source. */
export function reported<T>(value: T, refs: Refs, opts: ValueOpts = {}): Fact<T> {
  return { status: 'reported', value, sources: list(refs), ...opts }
}

/** A value a source itself gives as an estimate. Never use for our own guesses. */
export function estimated<T>(value: T, refs: Refs, opts: ValueOpts = {}): Fact<T> {
  return { status: 'estimated', value, sources: list(refs), ...opts }
}

/** A value computed from other facts. `inputs` are fact paths, e.g. "architecture.components.vlm.params". */
export function derived<T>(
  value: T,
  formula: string,
  inputs: string[],
  opts: Omit<ValueOpts, 'asReported'> & { sources?: SourceRef[] } = {},
): Fact<T> {
  const { sources = [], ...rest } = opts
  return { status: 'derived', value, formula, inputs, sources, ...rest }
}

/** Not public. `checked` lists where we looked. */
export function undisclosed<T = never>(opts: { checked?: SourceRef[]; note?: string; confidence?: Confidence } = {}): Fact<T> {
  const { checked = [], ...rest } = opts
  return { status: 'undisclosed', sources: checked, ...rest }
}

/** Does not apply to this model (e.g. denoising steps for a token model). */
export function na<T = never>(opts: { sources?: SourceRef[]; note?: string } = {}): Fact<T> {
  const { sources = [], ...rest } = opts
  return { status: 'not-applicable', sources, ...rest }
}
