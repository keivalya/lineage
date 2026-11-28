import { z } from 'zod'
import {
  ActionRep,
  AdjacentRole,
  AmountUnit,
  BackboneFamily,
  CameraPlacement,
  Carries,
  ComponentKind,
  Control,
  FigureId,
  Memory,
  Modality,
  ModelClass,
  ObjectiveKind,
  OutputKind,
  PlanningKind,
  PlanningScorer,
  Reasoning,
  Relation,
  Setting,
  StageKind,
  Tier,
  WamPattern,
} from './enums'
import { SourceRef, factOf, multiOf } from './fact'
import { Endpoint, FullDate, Id, IsoDate, ProtocolId, plainText } from './primitives'
import { Links, RLSpec } from './registries'

const Params = factOf(z.number().positive())
const PositiveNumber = factOf(z.number().positive())
const Count = factOf(z.number().int().positive())

// ── architecture ────────────────────────────────────────────────────
export const Component = z
  .object({
    /** Stable across a lineage: 'vlm', 'vision-encoder', 'action-expert'. */
    id: Id,
    kind: ComponentKind,
    label: z.string().min(1),
    /** Compound node: e.g. the vision encoder inside 'vlm'. */
    parent: Id.optional(),
    params: Params.optional(),
    /** ref: a catalogued model or method id. Use name 'scratch' for random init. */
    initFrom: factOf(z.object({ name: z.string().min(1), ref: Id.optional() }).strict()).optional(),
    /** Method used by this component, e.g. 'fast' on an action tokenizer. */
    method: Id.optional(),
    /** Set on the component that emits actions. */
    produces: ActionRep.optional(),
    note: z.string().min(1).optional(),
  })
  .strict()

export const System = z
  .object({ id: Id, label: z.string().min(1), components: z.array(Id).min(1), rateHz: PositiveNumber })
  .strict()

export const Edge = z
  .object({
    from: Endpoint,
    to: Endpoint,
    carries: Carries,
    shape: factOf(z.string().min(1)).optional(),
    note: z.string().min(1).optional(),
  })
  .strict()

/** Tier C may carry only totalParams (empty components and edges); tiers A and B need the full graph. */
export const Architecture = z
  .object({
    components: z.array(Component),
    edges: z.array(Edge),
    systems: z.array(System),
    totalParams: Params,
  })
  .strict()

// ── io and inference ────────────────────────────────────────────────
export const Input = z
  .object({
    modality: Modality,
    count: Count.optional(),
    placement: z.array(CameraPlacement).optional(),
    resolution: factOf(z.string().min(1)).optional(),
    detail: z.string().min(1).optional(),
  })
  .strict()

export const Output = z
  .object({
    kind: OutputKind,
    dims: Count.optional(),
    horizon: Count.optional(),
    space: factOf(z.string().min(1)).optional(),
    detail: z.string().min(1).optional(),
  })
  .strict()

const INFERENCE_KEYS = [
  'controlHz',
  'chunk',
  'executeSteps',
  'denoiseSteps',
  'latencyMs',
  'hardware',
  'async',
  'temporalEnsembling',
  'planning',
] as const

export const Inference = z
  .object({
    /** Rate at which actions are sent to the robot. */
    controlHz: PositiveNumber.optional(),
    /** Actions per predicted chunk. */
    chunk: Count.optional(),
    /** Actions executed before the next prediction. */
    executeSteps: Count.optional(),
    denoiseSteps: Count.optional(),
    latencyMs: PositiveNumber.optional(),
    hardware: factOf(z.string().min(1)).optional(),
    async: factOf(z.boolean()).optional(),
    temporalEnsembling: factOf(z.boolean()).optional(),
    /** not-applicable means the model doesn't plan at test time. */
    planning: factOf(z.object({ kind: PlanningKind, scorer: PlanningScorer }).strict()).optional(),
  })
  .strict()

// ── training ────────────────────────────────────────────────────────
export const MixtureItem = z
  .object({
    dataset: Id,
    /** 0–1 */
    share: factOf(z.number().min(0).max(1)).optional(),
    amount: factOf(z.object({ value: z.number().positive(), unit: AmountUnit }).strict()).optional(),
    note: z.string().min(1).optional(),
  })
  .strict()

export const Compute = z
  .object({
    hardware: factOf(z.string().min(1)).optional(),
    gpuHours: PositiveNumber.optional(),
    steps: Count.optional(),
    batch: Count.optional(),
    tokens: PositiveNumber.optional(),
  })
  .strict()

export const Stage = z
  .object({
    /** Stable across a lineage: 'pretrain', 'post-train', 'rl'. */
    id: Id,
    kind: StageKind,
    label: z.string().min(1).optional(),
    /** 'undisclosed': known to exist, details withheld. */
    disclosure: z.enum(['disclosed', 'undisclosed']),
    objective: factOf(z.string().min(1)),
    objectiveKinds: z.array(ObjectiveKind),
    /** Set when this stage trains a different action representation than the deployed one. */
    actionRep: ActionRep.optional(),
    startsFrom: z.object({ stage: Id.optional(), model: Id.optional() }).strict().optional(),
    trainable: z.array(Id),
    frozen: z.array(Id),
    mixture: z.array(MixtureItem),
    compute: Compute.optional(),
    method: Id.optional(),
    rl: RLSpec.optional(),
    sources: z.array(SourceRef),
  })
  .strict()

// ── evaluation, milestones, lineage ─────────────────────────────────
export const Eval = z
  .object({
    benchmark: Id,
    protocol: ProtocolId,
    metric: Id,
    /** Absent only for real-world claims that carry no number. */
    value: z.number().optional(),
    qualifier: z.enum(['exact', 'about']).optional(),
    setting: Setting,
    reportedBy: z.enum(['authors', 'third-party']),
    /** Checkpoint or condition, e.g. "with RTC". */
    variant: z.string().min(1).optional(),
    /** Number of trials; enables a derived Wilson interval. */
    trials: z.number().int().positive().optional(),
    /** Values for the protocol's comparability conditions. */
    conditions: z.record(Id, z.string().min(1)).optional(),
    /** Required for benchmark 'real-world'. */
    claim: plainText().optional(),
    sources: z.array(SourceRef).min(1),
    note: z.string().min(1).optional(),
  })
  .strict()

export const Milestone = z
  .object({ date: IsoDate, capability: Id, claim: plainText(30), sources: z.array(SourceRef).min(1) })
  .strict()

export const LineageEdge = z
  .object({
    parent: Id,
    relation: Relation,
    delta: plainText(30).optional(),
    sources: z.array(SourceRef).optional(),
  })
  .strict()

// ── facets ──────────────────────────────────────────────────────────
export const WamPatternSpec = z
  .object({
    pattern: WamPattern,
    actionEncoding: z.enum(['separate-head', 'in-video-space']).optional(),
    planSpace: z.enum(['pixels', 'latents']).optional(),
  })
  .strict()

export const Facets = z
  .object({
    class: multiOf(ModelClass),
    actionRep: factOf(multiOf(ActionRep)).optional(),
    wamPattern: factOf(z.array(WamPatternSpec).min(1)).optional(),
    backbone: factOf(
      z.object({ family: BackboneFamily, name: z.string().min(1).optional(), ref: Id.optional() }).strict(),
    ).optional(),
    control: factOf(Control).optional(),
    reasoning: factOf(z.array(Reasoning)).optional(),
    memory: factOf(z.array(Memory)).optional(),
    adjacentRole: factOf(z.array(AdjacentRole).min(1)).optional(),
  })
  .strict()

// ── model ───────────────────────────────────────────────────────────
export const ModelShape = z
  .object({
    id: Id,
    name: z.string().min(1),
    /** ASCII and spoken forms: "pi0", "pi zero", "pi-0". */
    aliases: z.array(z.string().min(1)),
    org: z.array(Id).min(1),
    /** First public artifact: arXiv v1, blog post or release. */
    date: factOf(IsoDate),
    tier: Tier,
    lane: Id.optional(),
    facets: Facets,
    summary: plainText(30),
    /** One sentence: what changed vs the first lineage parent. */
    delta: plainText(30).optional(),
    captions: z.partialRecord(FigureId, plainText(40)).optional(),
    architecture: Architecture.optional(),
    io: z.object({ inputs: z.array(Input).min(1), outputs: z.array(Output).min(1) }).strict().optional(),
    inference: Inference.optional(),
    training: z.array(Stage).optional(),
    embodiments: factOf(z.array(Id)).optional(),
    evals: z.array(Eval).optional(),
    milestones: z.array(Milestone).optional(),
    lineage: z.array(LineageEdge).optional(),
    links: Links,
    lastVerified: FullDate,
  })
  .strict()

type ModelShape = z.infer<typeof ModelShape>

const classes = (m: ModelShape) => [m.facets.class.primary, ...m.facets.class.also]

/** Tier completeness (PLAN §3.2). Tier A: every field present, possibly as undisclosed. */
function checkTier(m: ModelShape, ctx: z.RefinementCtx<ModelShape>) {
  const need = (cond: unknown, path: (string | number)[], what: string) => {
    if (cond === undefined) ctx.addIssue({ code: 'custom', message: `tier ${m.tier} needs ${what}`, path })
  }
  const cls = classes(m)

  if (m.facets.wamPattern && !cls.includes('wam')) {
    ctx.addIssue({ code: 'custom', message: 'wamPattern is only for models whose class includes wam', path: ['facets', 'wamPattern'] })
  }
  if (m.facets.adjacentRole && !cls.includes('world-model-adjacent')) {
    ctx.addIssue({
      code: 'custom',
      message: 'adjacentRole is only for models whose class includes world-model-adjacent',
      path: ['facets', 'adjacentRole'],
    })
  }

  if (m.tier === 'C') return

  // Tier B and A
  need(m.facets.actionRep, ['facets', 'actionRep'], 'facets.actionRep')
  need(m.facets.backbone, ['facets', 'backbone'], 'facets.backbone')
  need(m.facets.control, ['facets', 'control'], 'facets.control')
  need(m.facets.reasoning, ['facets', 'reasoning'], 'facets.reasoning')
  need(m.facets.memory, ['facets', 'memory'], 'facets.memory')
  if (cls.includes('wam')) need(m.facets.wamPattern, ['facets', 'wamPattern'], 'facets.wamPattern (class includes wam)')
  if (cls.includes('world-model-adjacent')) {
    need(m.facets.adjacentRole, ['facets', 'adjacentRole'], 'facets.adjacentRole')
  }
  need(m.architecture, ['architecture'], 'architecture')
  if (m.architecture && (m.architecture.components.length === 0 || m.architecture.edges.length === 0)) {
    ctx.addIssue({ code: 'custom', message: `tier ${m.tier} needs at least one component and one edge`, path: ['architecture'] })
  }
  need(m.io, ['io'], 'io')
  need(m.training, ['training'], 'training')
  if (m.training && m.training.length === 0) {
    ctx.addIssue({ code: 'custom', message: `tier ${m.tier} needs at least one training stage`, path: ['training'] })
  }

  if (m.tier !== 'A') return

  // Tier A: nothing may be left out.
  need(m.inference, ['inference'], 'inference')
  if (m.inference) {
    for (const k of INFERENCE_KEYS) need(m.inference[k], ['inference', k], `inference.${k}`)
  }
  need(m.embodiments, ['embodiments'], 'embodiments')
  need(m.evals, ['evals'], 'evals (an empty list is allowed)')
  need(m.milestones, ['milestones'], 'milestones (an empty list is allowed)')
  need(m.lineage, ['lineage'], 'lineage (an empty list is allowed)')
  need(m.links.license, ['links', 'license'], 'links.license')
  m.architecture?.components.forEach((c, i) => {
    need(c.params, ['architecture', 'components', i, 'params'], `params on component "${c.id}"`)
    need(c.initFrom, ['architecture', 'components', i, 'initFrom'], `initFrom on component "${c.id}"`)
  })
  m.io?.outputs.forEach((o, i) => {
    if (o.kind === 'action-chunk') {
      need(o.dims, ['io', 'outputs', i, 'dims'], 'dims on the action output')
      need(o.horizon, ['io', 'outputs', i, 'horizon'], 'horizon on the action output')
      need(o.space, ['io', 'outputs', i, 'space'], 'space on the action output')
    }
  })
  m.training?.forEach((s, i) => {
    need(s.compute, ['training', i, 'compute'], `compute on stage "${s.id}"`)
    if (s.compute) {
      for (const k of ['hardware', 'gpuHours', 'steps', 'batch'] as const) {
        need(s.compute[k], ['training', i, 'compute', k], `compute.${k} on stage "${s.id}"`)
      }
    }
    s.mixture.forEach((x, j) => {
      need(x.share, ['training', i, 'mixture', j, 'share'], `share for "${x.dataset}" in stage "${s.id}"`)
      need(x.amount, ['training', i, 'mixture', j, 'amount'], `amount for "${x.dataset}" in stage "${s.id}"`)
    })
  })
}

export const Model = ModelShape.superRefine(checkTier)

export type Component = z.infer<typeof Component>
export type System = z.infer<typeof System>
export type Edge = z.infer<typeof Edge>
export type Architecture = z.infer<typeof Architecture>
export type Input = z.infer<typeof Input>
export type Output = z.infer<typeof Output>
export type Inference = z.infer<typeof Inference>
export type MixtureItem = z.infer<typeof MixtureItem>
export type Compute = z.infer<typeof Compute>
export type Stage = z.infer<typeof Stage>
export type Eval = z.infer<typeof Eval>
export type Milestone = z.infer<typeof Milestone>
export type LineageEdge = z.infer<typeof LineageEdge>
export type Facets = z.infer<typeof Facets>
export type Model = z.infer<typeof Model>
export { INFERENCE_KEYS }
