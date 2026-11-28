import { z } from 'zod'
import { Id, wordCount } from './primitives'

export const Status = z.enum(['reported', 'derived', 'estimated', 'undisclosed', 'not-applicable'])
export const Qualifier = z.enum(['exact', 'about', 'at-least', 'at-most'])
export const Confidence = z.enum(['high', 'medium', 'low'])

export type Status = z.infer<typeof Status>
export type Qualifier = z.infer<typeof Qualifier>
export type Confidence = z.infer<typeof Confidence>

export const SourceRef = z
  .object({
    /** → data/sources/<id>.ts */
    id: Id,
    /** Required: "§3.2", "Table 4", "Fig. 2", "README", "config.json: action_horizon". */
    locator: z.string().min(1),
    /** Verbatim, at most 15 words, for spot checks. */
    quote: z.string().min(1).optional(),
  })
  .strict()
  .refine((r) => r.quote === undefined || wordCount(r.quote) <= 15, {
    error: 'quotes are 15 words or fewer',
    path: ['quote'],
  })

export type SourceRef = z.infer<typeof SourceRef>

/** The shape every data field uses. See PLAN §3.2. */
export interface Fact<T> {
  status: Status
  value?: T
  asReported?: string
  qualifier?: Qualifier
  sources: SourceRef[]
  formula?: string
  inputs?: string[]
  note?: string
  confidence?: Confidence
}

const VALUED: ReadonlySet<Status> = new Set(['reported', 'derived', 'estimated'])

export const hasValue = <T>(f: Fact<T> | undefined): f is Fact<T> & { value: T } =>
  f !== undefined && VALUED.has(f.status) && f.value !== undefined

export function factOf<T extends z.ZodType>(value: T) {
  return z
    .object({
      status: Status,
      value: value.optional(),
      asReported: z.string().min(1).optional(),
      qualifier: Qualifier.optional(),
      sources: z.array(SourceRef),
      formula: z.string().min(1).optional(),
      inputs: z.array(z.string().min(1)).optional(),
      note: z.string().min(1).optional(),
      confidence: Confidence.optional(),
    })
    .strict()
    .superRefine((f, ctx) => {
      const valued = VALUED.has(f.status)
      if (valued && f.value === undefined) {
        ctx.addIssue({ code: 'custom', message: `a ${f.status} fact needs a value`, path: ['value'] })
      }
      if (!valued && f.value !== undefined) {
        ctx.addIssue({ code: 'custom', message: `an ${f.status} fact must not carry a value`, path: ['value'] })
      }
      if ((f.status === 'reported' || f.status === 'estimated') && f.sources.length === 0) {
        ctx.addIssue({ code: 'custom', message: `a ${f.status} fact needs at least one source`, path: ['sources'] })
      }
      if (f.status === 'derived') {
        if (!f.formula) ctx.addIssue({ code: 'custom', message: 'a derived fact needs a formula', path: ['formula'] })
        if (!f.inputs || f.inputs.length === 0) {
          ctx.addIssue({ code: 'custom', message: 'a derived fact needs its input paths', path: ['inputs'] })
        }
      }
      if (f.status !== 'derived' && (f.formula !== undefined || f.inputs !== undefined)) {
        ctx.addIssue({ code: 'custom', message: 'only derived facts carry a formula or inputs', path: ['formula'] })
      }
    })
}

/** A facet that straddles categories: colour uses primary, filters match any. */
export function multiOf<T extends z.ZodType>(t: T) {
  return z
    .object({ primary: t, also: z.array(t) })
    .strict()
    .superRefine((raw, ctx) => {
      const m = raw as { primary: unknown; also: unknown[] }
      const also = m.also
      if (also.includes(m.primary)) {
        ctx.addIssue({ code: 'custom', message: '`also` repeats the primary value', path: ['also'] })
      }
      if (new Set(also).size !== also.length) {
        ctx.addIssue({ code: 'custom', message: '`also` has duplicates', path: ['also'] })
      }
    })
}

export interface Multi<T> {
  primary: T
  also: T[]
}
