import { z } from 'zod'
import {
  BackboneFamily,
  BenchmarkKind,
  ChangeKind,
  DatasetAccess,
  DatasetSizeKey,
  DatasetType,
  EmbodimentCategory,
  MethodKind,
  MetricUnit,
  ModelClass,
  OrgKind,
  RLEnv,
  Setting,
  SourceKind,
  Tier,
  VideoKind,
} from './enums'
import { SourceRef, factOf } from './fact'
import { FullDate, Id, IsoDate, ProtocolId, Url, plainText } from './primitives'

// ── sources ─────────────────────────────────────────────────────────
export const Source = z
  .object({
    id: Id,
    kind: SourceKind,
    title: z.string().min(1),
    /** Full author list as printed. For org-authored posts, the org name. */
    authors: z.array(z.string().min(1)).min(1),
    /** Required for kind 'social': the org that posted it. */
    orgs: z.array(Id).optional(),
    date: IsoDate,
    venue: z.string().min(1).optional(),
    url: Url,
    arxiv: z.string().regex(/^\d{4}\.\d{4,5}$/).optional(),
    doi: z.string().min(1).optional(),
    /** web.archive.org snapshot for blogs and model cards. */
    archive: Url.optional(),
    accessed: FullDate,
  })
  .strict()
  .superRefine((s, ctx) => {
    if (s.authors.some((a) => /\bet al\.?/i.test(a))) {
      ctx.addIssue({ code: 'custom', message: 'list every author; no "et al." in data', path: ['authors'] })
    }
    if (s.kind === 'social' && (!s.orgs || s.orgs.length === 0)) {
      ctx.addIssue({ code: 'custom', message: 'social sources count only when an org posted them; set orgs', path: ['orgs'] })
    }
  })

// ── orgs and embodiments ────────────────────────────────────────────
export const Org = z
  .object({
    id: Id,
    name: z.string().min(1),
    short: z.string().min(1).optional(),
    kind: OrgKind,
    url: Url,
    aliases: z.array(z.string().min(1)),
  })
  .strict()

export const Embodiment = z
  .object({
    id: Id,
    name: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    category: EmbodimentCategory,
    maker: z.string().min(1).optional(),
    dof: factOf(z.number().int().positive()).optional(),
    note: z.string().min(1).optional(),
  })
  .strict()

// ── datasets ────────────────────────────────────────────────────────
export const Dataset = z
  .object({
    id: Id,
    name: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    org: z.array(Id).optional(),
    date: factOf(IsoDate).optional(),
    types: z.array(DatasetType).min(1),
    access: DatasetAccess,
    summary: plainText(30),
    embodiments: factOf(z.array(Id)).optional(),
    size: z.partialRecord(DatasetSizeKey, factOf(z.number().positive())),
    /** Constituent datasets, e.g. Open X-Embodiment → bridge-v2. */
    includes: z.array(Id).optional(),
    license: factOf(z.string().min(1)).optional(),
    links: z.object({ paper: Url.optional(), project: Url.optional(), data: Url.optional() }).strict(),
    tier: Tier,
    lastVerified: FullDate,
  })
  .strict()

// ── benchmarks ──────────────────────────────────────────────────────
export const Protocol = z
  .object({
    id: ProtocolId,
    label: z.string().min(1),
    /** What must match for two results to be comparable. */
    definition: plainText(),
    metric: z
      .object({
        id: Id,
        label: z.string().min(1),
        unit: MetricUnit,
        range: z.tuple([z.number(), z.number()]),
        higherIsBetter: z.boolean(),
      })
      .strict(),
    /** Fixed when the protocol implies a setting. */
    setting: Setting.optional(),
    /** Evaluation code and version where known. */
    harness: z.string().min(1).optional(),
    /**
     * Conditions that change comparability (per-suite vs multi-suite training, demo budget, task subset).
     * Every eval on this protocol must state a value for each key; only equal values are comparable.
     */
    conditions: z
      .array(z.object({ key: Id, label: z.string().min(1), values: z.array(z.string().min(1)).min(1) }).strict())
      .optional(),
    comparable: z.boolean(),
    pitfalls: z.array(plainText()),
    sources: z.array(SourceRef),
  })
  .strict()

export const Benchmark = z
  .object({
    id: Id,
    name: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    kind: BenchmarkKind,
    summary: plainText(30),
    protocols: z.array(Protocol).min(1),
    links: z.object({ paper: Url.optional(), project: Url.optional(), code: Url.optional() }).strict(),
    sources: z.array(SourceRef),
    lastVerified: FullDate,
  })
  .strict()
  .superRefine((b, ctx) => {
    b.protocols.forEach((p, i) => {
      if (!p.id.startsWith(`${b.id}/`)) {
        ctx.addIssue({ code: 'custom', message: `protocol ids start with "${b.id}/"`, path: ['protocols', i, 'id'] })
      }
    })
  })

// ── concepts and methods ────────────────────────────────────────────
export const Concept = z
  .object({
    id: Id,
    name: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    definition: plainText(30),
    explainer: Id.optional(),
    related: z.array(Id),
    sources: z.array(SourceRef),
  })
  .strict()

export const RLSpec = z
  .object({
    algorithm: factOf(z.string().min(1)),
    reward: factOf(z.string().min(1)),
    online: z.boolean(),
    env: z.array(RLEnv).min(1),
  })
  .strict()

const YOUTUBE_WATCH_RE = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}(?:&t=\d+s?)?$/

export const VideoLink = z
  .object({
    url: Url.refine((u) => YOUTUBE_WATCH_RE.test(u), {
      error: 'video url must be a canonical YouTube watch URL (https://www.youtube.com/watch?v=...)',
    }),
    title: z.string().min(1),
    channel: z.string().min(1),
    kind: VideoKind,
  })
  .strict()

export const Links = z
  .object({
    paper: Url.optional(),
    project: Url.optional(),
    code: Url.optional(),
    weights: Url.optional(),
    video: VideoLink.optional(),
    license: factOf(z.string().min(1)).optional(),
  })
  .strict()

export const Method = z
  .object({
    id: Id,
    name: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    org: z.array(Id).min(1),
    date: factOf(IsoDate),
    kind: MethodKind,
    summary: plainText(30),
    /** Explainer this method reuses, parameterized by its own data. */
    concept: Id.optional(),
    rl: RLSpec.optional(),
    appliedTo: z.array(
      z
        .object({ model: Id, stage: Id.optional(), result: Id.optional(), sources: z.array(SourceRef).min(1) })
        .strict(),
    ),
    links: Links,
    tier: Tier,
    lastVerified: FullDate,
  })
  .strict()

// ── foundations (upstream LLMs, VLMs, vision encoders, video models) ─
export const FoundationParent = z
  .object({
    parent: Id,
    relation: z.enum(['component', 'successor', 'variant', 'built-on', 'inspired-by']),
    sources: z.array(SourceRef).min(1),
  })
  .strict()

export const Foundation = z
  .object({
    id: Id,
    name: z.string().min(1),
    aliases: z.array(z.string().min(1)),
    org: z.array(Id).min(1),
    date: factOf(IsoDate),
    family: BackboneFamily.or(z.literal('architecture')),
    historical: z.boolean().optional(),
    params: factOf(z.number().positive()).optional(),
    summary: plainText(30),
    parents: z.array(FoundationParent).optional(),
    links: Links,
    lastVerified: FullDate,
  })
  .strict()

// ── field-level structure ───────────────────────────────────────────
export const Lineage = z
  .object({
    id: Id,
    name: z.string().min(1),
    /** Shown as the evolve page h1, e.g. "π family". */
    label: z.string().min(1),
    orgs: z.array(Id),
    /** Model or method ids, chronological. */
    spine: z.array(Id).min(1),
    lane: Id.optional(),
  })
  .strict()

export const Lane = z
  .object({
    id: Id,
    label: z.string().min(1),
    order: z.number().int(),
    lineages: z.array(Id).optional(),
    orgs: z.array(Id).optional(),
    classes: z.array(ModelClass).optional(),
    hiddenByDefault: z.boolean().optional(),
  })
  .strict()

export const Annotation = z
  .object({
    id: Id,
    date: IsoDate,
    text: plainText(12),
    anchors: z.array(Id).min(1),
    lane: Id.optional(),
    sources: z.array(SourceRef).min(1),
  })
  .strict()

export const Capability = z.object({ id: Id, label: z.string().min(1) }).strict()

export const ChangelogEntry = z
  .object({
    date: FullDate,
    kind: ChangeKind,
    ids: z.array(Id).min(1),
    note: plainText(),
    sources: z.array(SourceRef).optional(),
  })
  .strict()

export type Source = z.infer<typeof Source>
export type Org = z.infer<typeof Org>
export type Embodiment = z.infer<typeof Embodiment>
export type Dataset = z.infer<typeof Dataset>
export type Protocol = z.infer<typeof Protocol>
export type Benchmark = z.infer<typeof Benchmark>
export type Concept = z.infer<typeof Concept>
export type RLSpec = z.infer<typeof RLSpec>
export type VideoLink = z.infer<typeof VideoLink>
export type Links = z.infer<typeof Links>
export type Method = z.infer<typeof Method>
export type FoundationParent = z.infer<typeof FoundationParent>
export type Foundation = z.infer<typeof Foundation>
export type Lineage = z.infer<typeof Lineage>
export type Lane = z.infer<typeof Lane>
export type Annotation = z.infer<typeof Annotation>
export type Capability = z.infer<typeof Capability>
export type ChangelogEntry = z.infer<typeof ChangelogEntry>
