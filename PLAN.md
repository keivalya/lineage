# Lineage: plan

Phase 0 deliverable. Written 2026-11-28. No app code exists yet.
Companion files: `BRIEF.md` (the brief, verbatim), `DECISIONS.md` (one line per judgment call), `CLAUDE.md` (working rules), `research-logs/00-landscape-scan.md` (Nov 2025 to Nov 2026 scan that shaped the taxonomy).

Contents

1. Decisions in brief
2. Taxonomy
3. Data model
4. Derivation, validation, diff engine, review
5. Site structure, routes and URL state
6. Graphics inventory
7. Spotlight search
8. Visual design: pass 1, review, pass 2
9. Wireframes
10. Stack, build pipeline, budgets, testing
11. Repo layout and commands
12. Phase plan
13. Risks
14. Open questions

---

## 1. Decisions in brief

- **Taxonomy extended, not replaced.** The scan of the last 12 months found patterns the brief's facets could not express. Added: actionRep `discrete-diffusion`; new facets `wamPattern`, `memory`, `planning`, `inputs`, `adjacentRole`; reasoning `visual-subgoal`; control `multi-system` (replaces `dual-system` so three-rate stacks such as S2/S1/S0 fit; "dual-system" stays as a display label and search alias).
- **Facets that straddle categories are stored as `{ primary, also[] }`.** Colour and lanes use `primary`; filters and search match any.
- **Every fact carries a status and sources, and every source ref has a locator.** `asReported` keeps the source's own precision ("~3B" stays "~3B"), and `qualifier` renders ≈, ≥ or ≤.
- **Methods are entities.** Recap, FAST, real-time chunking, knowledge insulation, SimpleVLA-RL and similar get `data/methods/` files, are linked from model components and stages, and have pages at `/c/[id]` next to concept explainers.
- **Data files are TypeScript** (`defineModel({...})`) using four helpers (`reported`, `derived`, `undisclosed`, `na`), validated by Zod at build. You get autocomplete while writing, and the build gives a hard guarantee.
- **Stack:** Next.js 16.4 static export, React 19.3, **TypeScript 6.0.3 rather than 7.0** (typescript-eslint supports only `<6.1`), CSS Modules plus custom-property tokens (no Tailwind), Motion 14, elkjs at build time only, Satori plus resvg for OG images, pnpm 12, Node 24 LTS in CI.
- **Type: Roboto Flex**, self-hosted and subset. Among Google Fonts families it is the only one with both a wide width range (25–151) and Greek glyphs. Model names need π and τ, so this rules out Archivo, Mona Sans and Hubot Sans. Its default figures are tabular lining.
- **Colour, measured:** seven Okabe–Ito hues, one per action family. The rarer variants use a donut mark instead of a new hue. The added, removed and changed palette (teal, raspberry, ochre) is never drawn on the same marks as category fills. Dataset types use an ink lightness ramp. Hatching means "not disclosed" and nothing else. Numbers are in §8.
- **Figures are static SVG first.** The build renders every figure to HTML. Interactivity hydrates per figure when it scrolls into view. elkjs, KaTeX and the search index never load on first paint.
- **Mobile river transposes:** time runs down the page, lanes run across.
- **Branch per phase** (`phase-0-plan`, `phase-1-data`, …). You merge at each go-ahead.

---

## 2. Taxonomy

### 2.1 Definitions

Each definition becomes an explainer at `/c/<id>` and a hover popover. The text is at most two sentences; the interactive does the rest.

| id | Definition | Explainer interaction |
|---|---|---|
| `lbm` | Large, multi-task, often multi-embodiment behaviour models; the umbrella for every policy class below. TRI also uses "Large Behavior Model" as the name of its own diffusion-policy family. | Toggle "umbrella" / "TRI family": the first lights every policy lane in a mini river; the second lights only the TRI lineage |
| `vla` | A policy that maps images, language and usually proprioception to actions, built on or co-trained with a pretrained vision-language model. | Drag a VLM block into a policy diagram; the action head snaps on |
| `wam` | A model that predicts future world states (frames or latents) together with, or aligned to, actions; usually initialized from a video generator. | Four-way switch across the WAM patterns (below), each a small animated diagram; cross-referenced to the render-and-decode / latent-only / video-generation-free split used by the 2026 NUS survey |
| `generalist-policy` | A multi-task, often cross-embodiment policy trained without a VLM backbone (Octo, RDT-1B, HPT, CrossFormer). | Same diagram as VLA with the VLM block replaced by a scratch transformer |
| `latent-action` | A model pretrained to predict actions inferred from unlabelled video (latent actions), later mapped to real robot actions. | Frame pair → quantizer → latent code; small robot dataset maps codes to joint motion |
| `hierarchical-system` | Separately trained models composed at runtime, for example a reasoning model that plans and a VLA that acts. | Two boxes exchanging subtask text at different rates |
| `world-model-adjacent` | A world model used to evaluate policies, generate training data or simulate, but not itself deployed as the policy. | Policy ↔ world-model closed loop vs policy ↔ robot |

WAM patterns (`wamPattern`):

| Value | Meaning | Examples (from scan, to verify) |
|---|---|---|
| `aux-video-objective` | Future prediction is a training loss only; actions come from a separate head | GR-1, Light-WAM, GigaWorld-Policy |
| `predictive-features` | Features from a video predictor feed an action head | VPP |
| `joint-generation` | Video and action are generated together by one model | UVA, DreamZero, GR00T 2 |
| `video-plan-idm` | A video (or latent) plan is generated, then an inverse dynamics model extracts actions | UniPi, 1X world model, mimic-video |

Pattern detail fields: `actionEncoding: separate-head | in-video-space` (Action Images and Cosmos Policy put actions inside the video model's output space) and `planSpace: pixels | latents`.

### 2.2 Facets (final values)

| Facet | Values | Cardinality | Stored or derived | Sourced |
|---|---|---|---|---|
| class | vla, wam, generalist-policy, latent-action, hierarchical-system, world-model-adjacent | primary + also | stored | editorial, by the rules in 2.3 |
| actionRep | discrete-bins, discrete-diffusion\*, compressed-tokens, vq-tokens, continuous-regression, diffusion, flow-matching, joint-video-action, video-then-idm, latent-actions | primary + also | stored | yes |
| wamPattern\* | aux-video-objective, predictive-features, joint-generation, video-plan-idm (+ actionEncoding, planSpace) | many | stored iff class includes wam | yes |
| backbone | family: vlm, unified-multimodal\*, llm, video-generation, vision-encoder, scratch; plus `name` and optional `ref` to a catalogued model | one | stored | yes |
| control | single-system, multi-system\*, hierarchical-language | one | stored; system count and Hz come from `architecture.systems`; shown as "dual-system" when there are two | yes |
| reasoning | none, subtask-prediction, embodied-cot, think-then-act, visual-subgoal\* | many | stored | yes |
| memory\* | none, frame-history, video-memory, language-memory, retrieval | many | stored | yes |
| planning\* | none, sample-and-rank, model-predictive | one | derived from `inference.planning` | via inference |
| stages | pretrain, mid-train, post-train, fine-tune, rl, distill | many | derived from `training[]` | via stages |
| openness | weights, code, data, paper-only, blog-only, closed | many | derived from `links` and dataset access; an ordinal level 0–5 is derived for colour | via links |
| embodiment | single-arm, bimanual, mobile-manipulator, humanoid, multi-embodiment | many | derived from the embodiments registry; multi-embodiment when more than one robot is listed | via embodiments |
| inputs\* | rgb, depth, proprio, language, history, tactile, force\*, audio, metadata\* | many | derived from `io.inputs` | via io |
| adjacentRole\* | evaluator, data-generator, interactive-simulator | many | stored iff class includes world-model-adjacent | yes |

\* added in Phase 0; each addition is logged in DECISIONS.md.

Openness level for colour, lowest to highest: closed (0), blog-only (1), paper-only (2), code (3), weights (4), weights + code + data (5).

### 2.3 Classification rules

These rules are deterministic, so two researchers classify the same model the same way.

1. `class.primary` is chosen by the first rule that matches:
   1. **world-model-adjacent** if the primary release is not deployed as a robot policy.
   2. **hierarchical-system** if two or more separately trained models are composed at runtime.
   3. **wam** if the backbone family is video-generation, or `wamPattern` includes joint-generation or video-plan-idm.
   4. **latent-action** if latent actions are the pretraining target.
   5. **vla** if the backbone family is vlm, unified-multimodal or llm.
   6. **generalist-policy** otherwise.

   Every other class that applies goes in `also` (WorldVLA: vla, also wam; GR-1: generalist-policy, also wam).
2. `actionRep.primary` is the representation the released checkpoint uses at deployment. Representations used only in training go in `also` and on the stage (`stage.actionRep`), for example FAST tokens during π0.5 pretraining.
3. Create one model entry per released variant whenever the action representation or size class differs (RDT2-VQ and RDT2-FM, for example), linked by relation `variant`.
4. LBM is never stored. It is the union of every class except world-model-adjacent.
5. A single network running two clocks is `vla` with `control: multi-system`. Two separately trained networks are `hierarchical-system`.

### 2.4 Coverage check on the Phase 1 eight (provisional, not data)

These are planning guesses that confirm every Phase 1 model is expressible. Phase 1 research replaces each one with sourced facts.

| Model | class | actionRep primary (also) | backbone family | control |
|---|---|---|---|---|
| RT-2 | vla | discrete-bins | vlm | single-system |
| Octo | generalist-policy | diffusion | scratch | single-system |
| OpenVLA | vla | discrete-bins | vlm | single-system |
| π0 | vla | flow-matching | vlm | single-system |
| π0-FAST | vla | compressed-tokens | vlm | single-system |
| π0.5 | vla | flow-matching (compressed-tokens) | vlm | single-system, reasoning subtask-prediction |
| GR00T N1 | vla | flow-matching | vlm | multi-system (2) |
| DreamZero | wam | joint-video-action | video-generation | single-system |

Together these exercise bins, compressed tokens, diffusion, flow matching, `also`, multi-system, reasoning and a WAM.

---

## 3. Data model

### 3.1 Conventions

- **One file per entity**, at `data/<kind>/<id>.ts`, default-exporting `defineX({...})`. The file name equals the id. Data files contain only literals and the helpers in `@/schema/define`; a lint rule enforces this.
- **ids** are lowercase kebab-case ASCII (`pi05`, `gr00t-n1`, `rt-2`) and unique across all entity kinds. Display names keep Unicode (`π0.5`).
- **Component and stage ids are stable across a lineage**: `vision-encoder`, `language-model`, `vlm`, `action-expert`, `pretrain`, `post-train`. The diff engine and the morphs depend on this.
- **Numbers are raw**: params as an integer count, shares as 0–1, benchmark values in the protocol's unit. Formatting lives only in `src/lib/format.ts`.
- **Dates** are `YYYY-MM-DD`, or `YYYY-MM` at month precision. A model's `date` is its earliest public artifact (arXiv v1, blog post or release), with a source.
- **Source ids are BibTeX keys**, for example `black2024pi0`.
- **Text limits:** `summary` ≤ 30 words, annotation ≤ 12 words, quote ≤ 15 words. Strings contain no markdown and no headings.

### 3.2 Types

Zod schemas in `src/schema/` are the source of truth; the TypeScript types are inferred from them.

```ts
// ── facts and sources ────────────────────────────────────────────────
type Status = 'reported' | 'derived' | 'estimated' | 'undisclosed' | 'not-applicable'

type SourceRef = {
  id: string            // → data/sources/<id>.ts
  locator: string       // required: "§3.2", "Table 4", "Fig. 2", "README", "config.json: action_horizon"
  quote?: string        // ≤ 15 words, verbatim, for spot checks
}

type Fact<T> = {
  status: Status
  value?: T                  // required for reported | derived | estimated, absent otherwise
  asReported?: string        // the source's own wording: "~3B", "3.3B", "50Hz"
  qualifier?: 'exact' | 'about' | 'at-least' | 'at-most'   // renders ≈ ≥ ≤
  sources: SourceRef[]       // reported/estimated: ≥ 1. undisclosed: where we looked
  formula?: string           // derived: shown on hover
  inputs?: string[]          // derived: fact paths it was computed from
  note?: string              // conflicts, caveats
  confidence?: 'high' | 'medium' | 'low'   // researcher judgement, feeds REVIEW.md
}

type Multi<T> = { primary: T; also: T[] }

type Source = {
  id: string
  kind: 'paper' | 'tech-report' | 'blog' | 'model-card' | 'code' | 'docs' | 'talk' | 'third-party' | 'social'
  title: string
  authors: string[]          // full list; no "et al." in data
  orgs?: string[]            // required for kind 'social' (org-posted only)
  date: string
  venue?: string             // "arXiv", "CoRL 2024"
  url: string
  arxiv?: string; doi?: string
  archive?: string           // web.archive.org snapshot for blogs and model cards
  accessed: string
  bibtex: string
}

// ── registries ───────────────────────────────────────────────────────
type Org = { id: string; name: string; short?: string; kind: 'industry' | 'startup' | 'academic' | 'consortium'; url: string; aliases: string[] }

type Embodiment = {
  id: string; name: string; aliases: string[]
  category: 'single-arm' | 'bimanual' | 'mobile-manipulator' | 'humanoid' | 'quadruped' | 'other'
  maker?: string; dof?: Fact<number>
}

type DatasetType = 'robot-teleop' | 'robot-autonomous' | 'sim' | 'generated'
  | 'human-video-egocentric' | 'human-video-other' | 'web-video' | 'web-vl' | 'web-text'

type Dataset = {
  id: string; name: string; aliases: string[]; org?: string[]; date?: Fact<string>
  types: DatasetType[]
  access: 'public' | 'private' | 'partial'      // org-internal data gets an entry with access 'private'
  summary: string
  embodiments?: Fact<string[]>
  size: Partial<Record<'episodes' | 'hours' | 'trajectories' | 'frames' | 'samples' | 'tokens' | 'tasks' | 'scenes', Fact<number>>>
  includes?: string[]                            // constituents, e.g. OXE → bridge-v2
  license?: Fact<string>
  links: { paper?: string; project?: string; data?: string }
  tier: 'A' | 'B' | 'C'; lastVerified: string
}

type Benchmark = {
  id: string; name: string; aliases: string[]
  kind: 'sim' | 'real' | 'world-model'
  summary: string
  protocols: Protocol[]
  links: { paper?: string; project?: string; code?: string }
  sources: SourceRef[]
}

type Protocol = {
  id: string                 // 'libero/avg-4-suites', 'simplerenv/google-vm', 'calvin/abc-d'
  label: string
  definition: string         // what must match for two results to be comparable
  metric: { id: string; label: string; unit: '%' | 'tasks' | 'score'; range: [number, number]; higherIsBetter: boolean }
  setting?: 'zero-shot' | 'fine-tuned' | 'in-distribution'   // fixed when the protocol implies one
  harness?: string           // evaluation code and version where known
  comparable: boolean        // false for 'real-world/author-reported'
  pitfalls: string[]
  sources: SourceRef[]
}

type Concept = {
  id: string; name: string; aliases: string[]
  definition: string         // one sentence, ≤ 30 words
  explainer?: ExplainerId
  related: string[]
  sources: SourceRef[]
}

type Method = {
  id: string; name: string; aliases: string[]; org: string[]; date: Fact<string>
  kind: 'action-tokenizer' | 'rl-post-training' | 'inference' | 'training-recipe'
      | 'architecture' | 'data-generation' | 'evaluation' | 'design-study'
  summary: string
  concept?: string           // explainer it reuses, parameterized by this method's data
  rl?: RLSpec
  appliedTo: { model: string; stage?: string; result?: string; sources: SourceRef[] }[]
  links: Links; tier: 'A' | 'B' | 'C'; lastVerified: string
}

type Lineage = { id: string; name: string; label: string; orgs: string[]; spine: string[] }   // spine: model/method ids, chronological
type Lane = { id: string; label: string; order: number; lineages?: string[]; orgs?: string[]; classes?: ModelClass[]; hiddenByDefault?: boolean }
type Annotation = { id: string; date: string; text: string; anchors: string[]; lane?: string; sources: SourceRef[] }
type Capability = { id: string; label: string }        // controlled vocabulary for milestones
type ChangelogEntry = { date: string; kind: 'added' | 'corrected' | 'removed' | 'reclassified'; ids: string[]; note: string; sources?: SourceRef[] }

// ── model ────────────────────────────────────────────────────────────
type ComponentKind = 'vision-encoder' | 'text-tokenizer' | 'language-model' | 'vlm' | 'proprio-encoder'
  | 'tactile-encoder' | 'action-tokenizer' | 'action-detokenizer' | 'action-expert' | 'action-head'
  | 'video-backbone' | 'video-decoder' | 'latent-dynamics' | 'inverse-dynamics'
  | 'planner' | 'memory' | 'value-function' | 'reward-model' | 'controller' | 'other'

type Component = {
  id: string
  kind: ComponentKind
  label: string                        // "PaliGemma 3B", "Flow-matching action expert"
  parent?: string                      // compound node, e.g. vision encoder inside "vlm"
  params?: Fact<number>
  initFrom?: Fact<{ name: string; ref?: string }>   // ref: catalogued model or method id; name 'scratch' allowed
  method?: string                      // e.g. 'fast' on an action tokenizer
  produces?: ActionRep                 // set on the component that emits actions
}

type System = { id: string; label: string; components: string[]; rateHz: Fact<number> }

type Carries = 'image-tokens' | 'text-tokens' | 'state' | 'kv-cache' | 'embedding' | 'latent'
  | 'action-tokens' | 'action-chunk' | 'video-latents' | 'subtask-text' | 'value' | 'subgoal-image' | 'memory'

type Edge = {
  from: string; to: string             // component id | 'in:<modality>' | 'out:<output kind>'
  carries: Carries
  shape?: Fact<string>                 // tensor shape where reported
  note?: string
}

type ObjectiveKind = 'next-token' | 'flow-matching' | 'diffusion' | 'masked-token' | 'regression'
  | 'video-pixel' | 'video-latent' | 'latent-action' | 'inverse-dynamics' | 'vl-cotraining'
  | 'value' | 'advantage-conditioned' | 'policy-gradient' | 'distillation' | 'other'

type RLSpec = { algorithm: Fact<string>; reward: Fact<string>; online: boolean; env: ('real' | 'sim' | 'world-model')[] }

type Stage = {
  id: string
  kind: 'pretrain' | 'mid-train' | 'post-train' | 'fine-tune' | 'rl' | 'distill'
  label?: string
  disclosure: 'disclosed' | 'undisclosed'      // known to exist but withheld → hatched block
  objective: Fact<string>
  objectiveKinds: ObjectiveKind[]
  actionRep?: ActionRep                        // when this stage trains a different representation
  startsFrom?: { stage?: string; model?: string }
  trainable: string[]; frozen: string[]        // component ids
  mixture: {
    dataset: string
    share?: Fact<number>                       // 0–1
    amount?: Fact<{ value: number; unit: 'episodes' | 'hours' | 'trajectories' | 'timesteps' | 'frames' | 'samples' | 'tokens' }>
    note?: string
  }[]
  compute?: { hardware?: Fact<string>; gpuHours?: Fact<number>; steps?: Fact<number>; batch?: Fact<number>; tokens?: Fact<number> }
  method?: string                              // e.g. 'recap'
  rl?: RLSpec
  sources: SourceRef[]
}

type Eval = {
  benchmark: string; protocol: string; metric: string
  value?: number                       // absent only for real-world claims without a number
  qualifier?: 'exact' | 'about'
  setting: 'zero-shot' | 'fine-tuned' | 'in-distribution'
  reportedBy: 'authors' | 'third-party'
  variant?: string                     // checkpoint or condition, e.g. "with RTC"
  trials?: number                      // enables a derived Wilson interval
  claim?: string                       // required when benchmark is 'real-world'
  sources: SourceRef[]
  note?: string
}

type Model = {
  id: string; name: string; aliases: string[]   // aliases: ASCII and spoken forms
  org: string[]
  date: Fact<string>
  tier: 'A' | 'B' | 'C'
  lane?: string                                 // override; otherwise derived
  facets: {
    class: Multi<ModelClass>
    actionRep: Fact<Multi<ActionRep>>
    wamPattern?: Fact<{ pattern: WamPattern; actionEncoding?: 'separate-head' | 'in-video-space'; planSpace?: 'pixels' | 'latents' }[]>
    backbone: Fact<{ family: BackboneFamily; name?: string; ref?: string }>
    control: Fact<Control>
    reasoning: Fact<Reasoning[]>
    memory: Fact<Memory[]>
    adjacentRole?: Fact<AdjacentRole[]>
  }
  summary: string
  delta?: string                                // vs the first lineage parent
  captions?: Partial<Record<FigureId, string>>  // overrides for generated captions
  architecture: { components: Component[]; edges: Edge[]; systems: System[]; totalParams: Fact<number> }
  io: {
    inputs: { modality: Modality; count?: Fact<number>; placement?: ('head' | 'wrist' | 'third-person' | 'chest' | 'palm')[]; resolution?: Fact<string>; detail?: string }[]
    outputs: { kind: 'action-chunk' | 'subtask-text' | 'reasoning-text' | 'video' | 'value' | 'latent-action' | 'subgoal-image'; dims?: Fact<number>; horizon?: Fact<number>; space?: Fact<string>; detail?: string }[]
  }
  inference: {
    controlHz: Fact<number>; chunk: Fact<number>; executeSteps: Fact<number>
    denoiseSteps: Fact<number>; latencyMs: Fact<number>; hardware: Fact<string>
    async: Fact<boolean>; temporalEnsembling: Fact<boolean>
    planning: Fact<{ kind: 'sample-and-rank' | 'model-predictive'; scorer: 'world-model' | 'value-function' | 'vlm' }>   // n/a = none
  }
  training: Stage[]
  embodiments: Fact<string[]>                   // embodiment ids
  evals: Eval[]
  milestones: { date: string; capability: string; claim: string; sources: SourceRef[] }[]
  lineage: { parent: string; relation: 'successor' | 'variant' | 'built-on' | 'distilled-from' | 'fork' | 'inspired-by'; delta?: string; sources?: SourceRef[] }[]
  links: { paper?: string; project?: string; code?: string; weights?: string; license?: Fact<string> }
  lastVerified: string
}
```

**Tier requirements** (enforced in Zod `superRefine`):

| Tier | Required |
|---|---|
| C | id, name, aliases, org, date, tier, `facets.class`, summary, links, lastVerified |
| B | C plus every facet, architecture with at least one component and edge, training, io |
| A | B plus every remaining field present: every inference fact, embodiments, evals, lineage. A field can hold `undisclosed` or `not-applicable`, but it can't be left out. |

**Helpers** (`src/schema/define.ts`). Each returns a plain object, so nothing in the data is computed:

```ts
reported(3.3e9, src('black2024pi0', '§3', '...'), { asReported: '3.3B' })
derived(value, 'vlm.params + action-expert.params', ['architecture.components.vlm.params', '…'])
undisclosed({ checked: [src('black2024pi0', '§3')], note: 'paper gives the VLM size only' })
na()
estimated(value, src('…', 'Table 2'), { note: 'third-party estimate' })   // only when a source itself estimates
```

### 3.3 Example (shape only; every value below is a placeholder)

```ts
export default defineModel({
  id: 'example-vla', name: 'Example VLA', aliases: ['example vla'],
  org: ['example-lab'], tier: 'A',
  date: reported('2025-01-01', src('doe2025example', 'arXiv v1')),
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, src('doe2025example', '§3.2')),
    backbone: reported({ family: 'vlm', name: 'Some VLM' }, src('doe2025example', '§3.1')),
    control: reported('single-system', src('doe2025example', '§3')),
    reasoning: reported([], src('doe2025example', '§3')),
    memory: reported([], src('doe2025example', '§3')),
  },
  architecture: {
    components: [
      { id: 'vlm', kind: 'vlm', label: 'Some VLM', params: reported(0, src('…', 'Table 1')) },
      { id: 'vision-encoder', kind: 'vision-encoder', parent: 'vlm', label: '…', params: undisclosed() },
      { id: 'action-expert', kind: 'action-expert', label: 'Flow-matching expert', produces: 'flow-matching', params: reported(0, src('…', '§3.2')) },
    ],
    edges: [
      { from: 'in:rgb', to: 'vision-encoder', carries: 'image-tokens' },
      { from: 'vlm', to: 'action-expert', carries: 'kv-cache' },
      { from: 'action-expert', to: 'out:action-chunk', carries: 'action-chunk' },
    ],
    systems: [],
    totalParams: derived(0, 'Σ leaf params', ['…']),
  },
  // io, inference, training, embodiments, evals, milestones, lineage, links, lastVerified …
})
```

---

## 4. Derivation, validation, diff engine, review

### 4.1 Derivation (`src/lib/derive.ts`, pure)

Turns a validated `Model` into a `ModelView`:

- `totalParams`: if not reported, sum the leaf components when every leaf is reported. The result is marked derived with formula "Σ leaf params". Otherwise the total is undisclosed.
- `horizonSec = chunk / controlHz`, marked derived.
- The derived facets: stages, openness and its level, embodiment categories, inputs, planning, system count.
- Lane, colour key (action family plus mark variant), parents, children, siblings, resolved datasets and embodiments.
- The page's numbered source list.
- Captions from per-figure templates, unless `captions` overrides them.
- A Wilson 95% interval for each eval where `trials` is known, marked derived, with the formula shown.

### 4.2 Validation (`pnpm validate`)

**Errors (fail the build):**

1. Zod parse of every file; file name matches id.
2. ids are unique across kinds and kebab-case; normalized aliases don't collide across entities.
3. Every reference resolves: orgs, datasets, embodiments, sources, benchmark + protocol + metric, methods, concepts, lineage parents, lanes, capabilities, component ids in edges, systems, stages and `parent`.
4. Fact integrity:
   - reported and estimated facts need a value and at least one source with a locator;
   - derived facts need a value, formula and inputs;
   - undisclosed and n/a facts have no value;
   - quotes are 15 words or fewer.
5. A social source must be posted by an org listed on it.
6. Dates:
   - valid ISO and not after the build date;
   - a successor isn't dated before its parent;
   - a source isn't accessed before its publication date.
7. Params: if the total and every leaf are reported, the sum of the leaves must match the total within tolerance. Tolerance is 5%, or the precision implied by `asReported` ("3B" means ±0.5B), whichever is larger. If they don't match, the total must be derived or undisclosed. A compound node equals the sum of its children within the same tolerance.
8. Stages:
   - trainable and frozen don't overlap, and both list existing components;
   - reported shares sum to 1 ± 0.02 when every share is reported;
   - an `rl` stage has an RL spec.
9. Facet consistency:
   - multi-system ⇔ two or more systems, each with a rate;
   - `actionRep.primary` matches some component's `produces` (Tiers A and B);
   - `wamPattern` is present iff the class includes wam; the same rule for `adjacentRole`;
   - a stage's actionRep is the primary or one of the `also` values.
10. Evals:
    - the protocol exists and the value lies in the metric's range;
    - the setting matches the protocol's fixed setting;
    - real-world entries carry a claim.
11. Tier completeness (table in 3.2).
12. The lineage graph is acyclic, and spines are chronological.
13. Text length limits.

**Warnings:**

- unused sources;
- low-confidence facts;
- `lastVerified` older than 180 days;
- a blog source with no archive URL;
- component id drift inside a lineage (same kind under a different id is likely a naming slip);
- a number backed only by a social post.

### 4.3 Diff engine (`src/lib/diff.ts`, pure, deterministic)

```ts
export function diff(a: ModelView, b: ModelView): ModelDiff

type Change = { path: string; before?: unknown; after?: unknown; kind: 'changed' | 'disclosed' | 'withdrawn' }

type ModelDiff = {
  from: string; to: string
  facets: Change[]
  components: { added: Component[]; removed: Component[]; changed: { id: string; changes: Change[] }[]; same: string[] }
  edges: { added: Edge[]; removed: Edge[] }          // identity: `${from}>${to}:${carries}`
  systems: { added: System[]; removed: System[]; changed: { id: string; changes: Change[] }[] }
  totalParams?: Change
  io: Change[]
  inference: Change[]
  stages: { added: Stage[]; removed: Stage[]
            changed: { id: string; changes: Change[]; mixture: { added: string[]; removed: string[]; changed: Change[] } }[] }
  evals: { benchmark: string; protocol: string; metric: string; before: number; after: number; delta: number }[]
  summary: DeltaItem[]                               // ranked, typed, human-readable
}

type DeltaItem = { kind: DeltaKind; text: string; weight: number; paths: string[] }
// DeltaKind: class-change, backbone-swap, action-rep-change, control-change, component-added,
// component-removed, component-resized, stage-added, stage-removed, objective-change, data-added,
// data-removed, chunk-change, rate-change, denoise-change, async-change, memory-added,
// reasoning-added, eval-delta
```

Rules:

- **Facts.** If both sides have values that differ beyond display precision, the change is `changed`. Undisclosed → reported is `disclosed`; it is listed but never animated as an architectural change. Reported → undisclosed is `withdrawn`.
- **Matching.** Components match by id only; the engine never guesses. Validation warns about likely id drift instead. Stages match by id, mixture entries by dataset id.
- **Evals.** Only pairs with the same benchmark, protocol, metric and setting count. The default variant is preferred. A pair where `reportedBy` differs is flagged.
- **Summary text** comes from templates, for example "Action head: compressed tokens → flow matching". It is ordered by a fixed weight table.

Planned tests (Vitest, about 25):

- identity gives an empty diff;
- add, remove and rename of a component;
- params change, and disclosure-only change;
- compound children;
- edges;
- system added (single → multi-system);
- stage added, removed, objective changed;
- mixture dataset added, share changed;
- chunk, Hz, denoise and async changes;
- evals on a shared protocol, a protocol mismatch, a setting mismatch and a reportedBy mismatch;
- summary ordering;
- symmetry (`diff(a,b).added == diff(b,a).removed`);
- the fixture chain π0 → π0-FAST → π0.5 once Phase 1 data exists.

### 4.4 Review generation (`pnpm review` → `REVIEW.md`)

Confidence score for each fact = source kind × locator precision × status × conflict × researcher confidence:

| Factor | Values |
|---|---|
| Source kind | paper 1.0; tech report or blog 0.85; model card or code 0.8; talk 0.6; third-party 0.5; social 0.4 |
| Locator | table, figure or section 1.0; page-level 0.8 |
| Status | reported 1.0; estimated 0.6; derived = the lowest score among its inputs |
| Conflict | a conflict noted 0.7 |
| Researcher confidence | high 1.0; medium 0.8; low 0.5 |

`REVIEW.md` lists the 30 lowest-scoring facts with path, value, source, locator and quote, so each one is a one-click check.

---

## 5. Site structure, routes and URL state

| Route | Page | The single visible h1 |
|---|---|---|
| `/` | sentence, river, frontier summary | the sentence (the wordmark is a link, not a heading) |
| `/m/[id]` | model page | model name |
| `/evolve/[lineage]` | generation stepper | lineage label, e.g. "π family" |
| `/explore` | frontier, stream graph, design matrix, free canvas: one vertical sequence with shared filter chips | "Design space" |
| `/compare?m=a,b` | 2–4 models aligned | "π0 and GR00T N1" (names from the URL) |
| `/c/[id]` | concept explainer or method page | concept or method name |
| `/d/[id]` | **added**: dataset page (size, types, which models train on it over time) | dataset name |
| `/sources` | bibliography with BibTeX copy and a legend for value marks | "Sources" |
| `/changelog` | additions and corrections | "Changelog" |
| `/404` | what happened, plus the search input | "Not found" |

Search results that have no page of their own resolve to URL state instead:

- a benchmark opens `/explore?p=<protocol>#frontier`;
- an org opens `/?org=<id>`;
- a lineage opens `/evolve/<id>`.

URL state (all views are shareable):

| View | Keys |
|---|---|
| Home | `c` colour facet (`rep` \| `class` \| `open`), `t` time window `2023-01..2025-06`, `wm=1` adjacent world models, `f` filter tokens, `org` |
| Model | figure hash `#architecture` … `#sources`, `stage`, `shapes=1`, `step` (denoise scrubber), `p` (eval protocol) |
| Evolve | `g` generation id, `stage` |
| Explore | `f` filters, `p` protocol, `x` (`date` \| `params`), `facet`, `sort` (`date` \| `cluster`), `cx` and `cy` (canvas axes) |
| Compare | `m` ids (2–4), `stage` |

Static export details:

- Pages that depend on search params prerender their default state, then read params in a client island wrapped in `Suspense`.
- `/compare` fetches per-model JSON (`/data/m/<id>.json`, emitted at build) for any combination.
- `trailingSlash: true`.
- If deploying to GitHub Pages without a custom domain, `basePath` is `/lineage`.

---

## 6. Graphics inventory

### 6.1 Rules shared by every figure

- **Static first.** Each figure is a server component that renders complete SVG at build time. A client island (`next/dynamic`, `ssr: false`) mounts over it when the figure enters the viewport or receives focus. It is drawn from the same layout, so nothing shifts.
- **Accessibility.**
  - Every figure is wrapped in `<Figure label caption>` → `<section aria-label>` + `<figure>` + `<figcaption>`.
  - The SVG gets `role="group"`.
  - A visually hidden data table carries the same facts for screen readers.
  - Each figure is one tab stop with roving focus inside, moved with the arrow keys.
- **Value marks** are the same everywhere:
  - reported: the plain value with a dotted underline; hover or focus shows the source and locator;
  - derived: the value followed by a small `◦`; hover shows the formula and inputs;
  - estimated: `≈` before the value plus the word "estimated" in the tooltip;
  - not disclosed: a hatched chip reading "not disclosed", whose tooltip lists the sources checked;
  - illustrative: the word "illustrative" in muted text at the top-right corner of the figure.
- **Undisclosed geometry.** When the encoded variable is unknown, the mark is drawn at a neutral size with a hatch overlay. Nothing is ever drawn at a guessed size.

### 6.2 Primitives

| Component | Props | Notes |
|---|---|---|
| `Figure` | `id, label, caption, children` | registers with `DotRail` |
| `FactValue` | `fact: Fact<T>, format: 'params' \| 'hz' \| 'steps' \| 'seconds' \| 'percent' \| 'date' \| 'text', compact?` | renders the value marks above |
| `SourceTip` | `refs: SourceRef[]` | numbered link into the page's source list |
| `HatchDefs` | `theme` | SVG `<pattern>` definitions, theme-aware |
| `Legend` | `items: { key, label, mark }[], interactive?` | direct labels; hovering an item highlights its marks |
| `ConceptTerm` | `concept: string, children` | text trigger for the popover explainer |
| `DotRail` | `figures: { id, label }[]` | dots only; tooltip on hover; hidden below 1024px |
| `FactStrip` | `model: ModelView` | params, action head, chunk, control, weights |
| `Pictogram` | `kind: 'camera' \| 'proprio' \| 'text' \| 'single-arm' \| 'bimanual' \| 'mobile-manipulator' \| 'humanoid' \| …` | drawn in-house, 1.5px strokes |

### 6.3 Figures

| Id | Component and props | Shows and does | Missing data |
|---|---|---|---|
| A | `ArchitectureFigure { model, layout: ArchLayout, mode: 'full' \| 'thumb' \| 'minimap', highlight?: { trainable, frozen }, diffState?: Record<id, 'added' \| 'removed' \| 'changed'>, scale?: number, showShapes?, onSelect? }` | Layered graph from the build-time elk layout. Compound nodes (VLM containing its encoder and LM). Node area ∝ (log10 params − 5), with a reference-size legend. Shape by kind. Only the component that produces actions takes the action-family colour; everything else is ink on ground. Edges are labelled with what they carry. **Play** steps a forward pass: packets travel the edges, the action expert loops `denoiseSteps` times with a counter, and multi-system models show one clock per system ticking at its own rate. With reduced motion, Play becomes a "next step" control. **Shapes** toggles tensor shapes. Clicking a node opens its concept popover. | hatched node at neutral size; an unknown rate shows the clock face hatched |
| B | `IOFigure { model }` → `InputRig { inputs }` + `OutputTrack { actionRep, inference, outputs }` with renderers `BinTokens`, `MaskedTokens`, `CompressedTokens`, `Denoise { kind: 'diffusion' \| 'flow' }`, `Regression`, `WorldAction`, `MultiSystem` | Cameras by placement, a proprio vector, instruction text and history on the left. On the right, a time axis in seconds from `controlHz` and `chunk`, with the executed part of the chunk marked from `executeSteps`. The denoise scrubber position is in the URL. Trajectories are deterministic seeded curves marked illustrative; for WAMs, frames are abstract tiles marked illustrative. | unknown Hz: the axis falls back to steps and the caption says so; unknown chunk: an open-ended track |
| C | `TrainingRail { stages, minimapLayout, selected?, onSelect }` | Stage blocks in order. Widths are proportional only when every stage shares one measured unit; otherwise they are equal and the caption says why. The architecture minimap above lights trainable components and dashes frozen ones. RL blocks show a loop glyph with algorithm, reward and environment. | undisclosed stage: hatched block; a stage that doesn't exist is absent |
| D | `MixtureFigure { stages, datasets }` | One 100% strip per stage. Segments are ordered and shaded by the data-type ramp (§8), with labels inside or on leaders. Hover gives amount and unit. Embodiment pictograms sit under each strip. | shares unknown: equal-width hatched segments that keep their dataset labels |
| E | `EvalFigure { modelId, parentId?, protocols: ProtocolResults[], realWorld: Eval[] }` | One dot plot per protocol this model reports. Every other result on the same protocol appears as small ink dots. This model is a large dot in its action colour; its parent is a ring. Wilson intervals are drawn where trials are known. Other protocols of the same benchmark sit in a dimmed row that can't be selected. Real-world results are sourced sentences, never on an axis. | no evals: the figure is omitted and the caption of the previous figure doesn't mention it |
| F | `LineageNeighbourhood { focusId, graph: { nodes, edges(with delta) }, layout }` | Parents to the left, children to the right, siblings stacked. Each edge carries a truncated one-line delta and opens `/evolve/<lineage>?g=<child>`. | no relatives: a single node with a caption saying the model has no catalogued relatives |
| G | `LineageRiver { nodes, edges, lanes, annotations, milestones, stream, colorBy, filters, window, showAdjacent, orientation: 'horizontal' \| 'vertical' }` | Described below the table. | undisclosed params: neutral radius plus hatch; unknown actionRep: hatch on wash |
| H | `EvolveView { lineage, steps: ModelView[], unionLayout, diffs: ModelDiff[], current }` | The architecture morph uses one elk layout of the union of all generations, so shared ids never move. Added nodes scale in, removed nodes scale out to a dashed outline, changed nodes pulse once. In this view categorical fills drop to neutral and only the diff palette plus glyphs (+ − ~) carry state. Training rail and mixture morph in sync. A delta list (from `summary`) sits beside the figure. Slope charts appear for shared protocols. | a generation with unknown architecture: hatched overlay and a sentence explaining |
| I | `FrontierChart { protocol, results, x: 'date' \| 'params', trails: lineageId[], playing?, compact? }` | Score against date or params. A state-of-the-art step line, lineage trails and a Gapminder play mode. The caption states n plainly ("Only 4 models report this protocol."). | undisclosed params when x = params: dots sit in a hatched band at the left edge rather than being dropped |
| J1 | `StreamGraph { facet, bins: 'quarter', mode: 'share' \| 'count' }` | Share of models per action family per quarter, labelled directly at the right edge | models with unknown values form their own hatched band |
| J2 | `DesignMatrix { models, columns, sort: 'date' \| 'cluster', onCellSelect }` | Rows are models and columns are backbone family, action representation, chunked, control, WAM pattern, RL stage, memory and openness. Cells are glyphs, and only the action column is coloured. The cluster order is precomputed (Gower distance, average linkage). Selecting a cell sets `f` and filters the river and frontier. | hatched cell |
| J3 | `ExploreCanvas { x, y, colorBy, size, filters }` | Free scatter over numeric facts (date, params, chunk, Hz, horizon seconds, denoise steps, latency) | undisclosed values go into hatched margin bands, never dropped silently |
| K | `CompareView { models: ModelView[], layouts, diffs }` | Facts table with differing cells marked, architecture figures at one shared scale, training rails aligned by stage id, mixtures side by side | per figure, as above |
| L | `Explainer { id, compact? }` + registry `{ id, Component, sentences: [string, string?], illustrative, params? }` | See 6.4 | n/a |

**River (G) in detail:**

- **Axes.** x is time and lanes come from `data/lanes.ts`.
  - Nodes are circles; area ∝ log params.
  - Methods are hollow ink diamonds.
  - Inside a lane, a precomputed beeswarm offset avoids collisions.
- **Edges and labels.**
  - Edges are ink hairlines, with the relation shown by dash pattern: successor solid, variant dotted, built-on dashed, distilled-from dash-dot, inspired-by faint and hidden by default.
  - Labels use greedy placement and are always shown for lineage heads.
- **Interaction.**
  - Hovering a node gives one floating preview with an architecture thumbnail.
  - Click opens the model; shift-click adds it to the compare tray.
  - Keyboard: ←/→ move along a lane, ↑/↓ move across lanes, Enter opens, Space previews.
  - d3-zoom handles zoom and pan, and a brush on the context strip sets `t`.
- **Below the canvas,** in order:
  - the sourced annotations;
  - the milestone track, marked "earliest in this catalog" so it doesn't assert a global first;
  - a 48px action-family stream strip that doubles as the legend;
  - play, scrubber and model counter.
- **Play** replays models in date order while the counter and the strip advance.
- **On first visit** in a session, the river draws itself once.

### 6.4 Concept explainers (at most two sentences each)

| id | Interaction | Illustrative? |
|---|---|---|
| `action-tokenization` | One trajectory and three tabs: bins (H×D tokens), FAST (DCT bars → quantize → BPE strip, slider for kept coefficients), VQ (chunk → codebook index). A live token count and reconstruction error are shown for each. | yes |
| `diffusion-vs-flow-matching` | 2-D toy: samples travel noise → data; diffusion paths curved and stochastic, flow paths near-straight; a step slider from 1 to 50 | yes |
| `action-chunking` | Control-step timeline: chunk length H and execution horizon sliders; a temporal ensembling toggle overlays weighted, overlapping chunks | yes |
| `real-time-chunking` | Latency slider: synchronous (pauses), naive async (jumps at seams), real-time chunking (frozen prefix, smooth seams) | yes |
| `multi-system-control` | Two or three clocks at adjustable rates; the slow system's latent or subtask feeds the fast one | yes |
| `knowledge-insulation` | VLM + action expert diagram; a stop-gradient toggle shows where gradients flow and which weights move | yes |
| `co-training` | Mixture slider (web vs robot share), with highlights on which components receive which data. No accuracy numbers. | yes |
| `cross-embodiment-actions` | Three robots with different DoF; tabs: pad + mask, embodiment token, per-embodiment heads | yes |
| `world-model-objectives` | Same predictor with the loss placed at pixels, at latents (JEPA-style) or at actions (inverse dynamics) | yes |
| `latent-action-pretraining` | Frame pair → latent quantizer → code; a small robot set maps codes to joints | yes |
| `rl-post-training` | Loop diagram parameterized by a method's `rl` spec: offline or advantage-conditioned, online in sim, online on robot, in a world model. Method pages reuse it with their own data. | partly; method-specific parts are sourced |
| `policy-eval-in-world-models` | Closed loop policy ↔ world model next to policy ↔ robot; a correlation scatter only from sourced numbers, otherwise omitted | partly |
| `lbm`, `vla`, `wam`, `generalist-policy` | Taxonomy explainers, as in 2.1 | yes |

Phase 2 builds `flow-matching`, `action-tokenization` (FAST), `action-chunking` and `multi-system-control`. The rest follow in Phase 3 and Phase 5.

---

## 7. Spotlight search

**Shell.**

- cmdk with `shouldFilter={false}`, fed by MiniSearch.
- Opened with ⌘K or Ctrl+K, `/` (when focus isn't in an input), or the pill. Esc closes and focus returns to where it was.
- Built as a native `<dialog>` with a focus trap.
- Combobox and listbox semantics: focus stays in the input, and `aria-activedescendant` drives the list.

**Index** (built at `pnpm gen`, written to `public/search/index.json` with a small `docs.json` for previews):

- Documents cover models, methods, concepts, datasets, benchmarks and their protocols, orgs, lineages, and static commands.
- Field boosts: name 6, aliases 5, compact name 5, org 2, facet tokens 1.5, summary 1.
- Prefix match on the last term. Fuzzy matching (0.2) only for terms of four or more characters. Terms are combined with AND, falling back to OR.
- Loading starts on pill hover or focus, or on the first ⌘ or `/` keydown, and always on first open.
- The query budget is under 50ms. With about 300 documents, queries should stay under 5ms.

**Normalization** is applied to both documents and queries:

1. NFKD, then strip diacritics.
2. Greek to Latin: π→pi, τ→tau, and so on. `*`, `∗` and the word "star" become `star`.
3. Number words: "zero"…"nine" to digits, "point" to ".".
4. Collapse separators: "pi 0.5", "pi-0.5" and "pi zero point five" all become `pi0.5` and `pi05`.
5. Letter-o/zero confusion is handled through aliases ("groot" for GR00T).
6. Both spaced and compact forms are indexed.

**Query language.** Typing `key:` opens value autocomplete; Tab, Enter or → accepts, and the token becomes a chip.

- Backspace on an empty input selects the last chip; a second Backspace removes it.
- Chip changes are announced in an `aria-live` region.
- Free text that matches a facet value shows a suggestion row: "flow" suggests `head:flow-matching`, "dual" suggests `control:dual-system`, "humanoid" suggests `embodiment:humanoid`.

Keys:

- `org:`, `class:`, `head:` (actionRep), `backbone:` (family or name), `year:`, `after:`, `before:`, `open:` (weights, code, data, paper, blog, closed)
- `bench:` (benchmark or protocol), `params:` (`<3b`, `>=1e9`, units k/m/b)
- `control:`, `reasoning:`, `memory:`, `stage:`, `embodiment:`, `input:`, `lineage:`, `tier:`

**Instant answers.** Deterministic intent parsers run in this order; the first match becomes the top hit, with sources:

1. **Compare:** `a vs b [vs c]` or `a versus b` offers compare and previews the top three diff items.
2. **Fact:** `params π0.5`, `π0.5 chunk`, `hz gr00t n1`, `backbone of octo`, `when was openvla released`. The answer shows the value with its status mark, and Enter opens the model at that figure.
3. **Superlative:** `latest|newest|first|earliest|largest|smallest <filters>`, e.g. "latest wam".
4. **Who uses:** `who uses|which models use <method | dataset | backbone | actionRep>`, e.g. "who uses FAST" (answered through component `method` and stage `actionRep` links).
5. **Facet phrase:** when two or more free tokens all map to facet values, the answer reads "N models: open weights, flow matching" and opens `/explore?f=…`.
6. **Count:** `how many <filters>`.
7. **Lineage:** `π lineage` or `groot evolution` opens evolve.
8. **Year:** a bare `2025` jumps the river to that year.

**Commands:** compare…, evolve lineage…, jump to year…, toggle theme, use system theme, copy link, copy BibTeX (current model or concept), jump to figure ("π0.5 training" opens `/m/pi05#training`).

**Keys:**

- ↑ ↓ move; ⏎ opens; ⌘⏎ adds to the compare tray (up to four); ⌘C copies the highlighted link when no text is selected.
- Tab and Shift+Tab move between groups. When autocomplete is open, Tab accepts the autocomplete instead.

**Recents.** The last 8 queries and 8 visited models, kept in localStorage. Every access is wrapped in try/catch; when storage is empty or blocked the palette renders correctly without recents.

**Ranking fixture.** `tests/search.fixture.ts` holds 30 queries with expected top hits, written in Phase 2 against the eight models:

- spellings: "pi zero", "π0", "pi0", "pi 0.5", "pi zero point five", "pi0 fast", "groot", "gr00t n1", "open vla", "rt2";
- facets and entities: "flow" (suggestion), "FAST" (method), "libero", "droid", "physical intelligence";
- instant answers: "params π0.5", "π0 vs gr00t n1", "latest wam", "who uses fast", "open weights flow matching";
- typos and odd cases: "octo" vs "octopus" typo tolerance, "dreamzero", "dream zero", "rt-2 x", and others.

---

## 8. Visual design: pass 1, review, pass 2

### 8.1 Pass 1 (first draft)

- **Colour and type.** White ground, `#111` ink and Inter for text. Archivo Expanded for the h1. Captions in italic serif.
- **Model page.** The org and date line read "Physical Intelligence · 2025". The fact strip was five bordered rounded boxes. Thin rules separated the figures.
- **River.** Org-coloured pill labels on the lanes. Edges coloured by the child's action representation. Every node labelled.
- **Search.** Always dark, with a blue selected row.
- **Home.** A count line above the river ("N models from M labs since 2021").
- **Smaller pieces.** Popovers as short paragraphs. Lucide icons.
- **Colour encodings.** Okabe–Ito with one hue per action representation (nine). Pastel tints for dataset types. Green and red for added and removed.

### 8.2 Review against the brief and the defaults

| Pass 1 choice | Problem | Pass 2 change |
|---|---|---|
| White + `#111` + Inter | the generic SaaS default; Inter has no width axis, so the brief's "one family with a width axis" fails | Fog ground, blue-black ink, Roboto Flex for everything except the search panel and BibTeX |
| Archivo Expanded for h1 | Google Fonts metadata shows no Greek subset, so "π0.5" would fall back to another face | Roboto Flex (width 25–151, Greek subset; checked by reading the font file: π, τ, ≈, ≤, ≥, − present) |
| "org · date" | middle-dot meta string, on the avoid list | org and date as two separate right-aligned values |
| Fact strip as bordered boxes | identical rounded cards | baseline-aligned label/value pairs, no borders, values in tabular figures |
| Coloured org pills on lanes | spends colour on non-data and collides with the action palette | plain text lane labels at a narrow width |
| Edges coloured by action rep | double encoding; turns the river into a rainbow metro map | ink hairlines; relation type by dash pattern |
| Every node labelled | unreadable at hundreds of nodes | greedy labelling, lineage heads first, full labels on zoom |
| Italic serif captions | a second family and a broadsheet feel | same family, width 100, muted ink |
| Rules between figures | broadsheet hairline layout | whitespace only (96px desktop, 64px mobile) |
| Always-dark search with blue selection | ignores the theme and spends colour on chrome | the vibrancy panel follows the theme; the selected row uses the wash fill plus a 2px ink bar |
| Count line on home | a big-number stat block in disguise | the counter lives only inside the play control, where it means something |
| Paragraph popovers | prose where a figure should be | at most two sentences plus the interactive |
| Lucide icons | generic and a dependency for six glyphs | six custom 1.5px-stroke glyphs matching the hairline weight |
| Nine action hues | measured: the two pale variants collapse under colour-vision deficiency (ΔE_OK 4.5 deuteranopia, 3.1 dark) | seven hues, one per family; rare variants use a donut mark |
| Pastel dataset tints | measured min ΔE_OK 0.4–3.0: indistinguishable | ink lightness ramp ordered by how close the data is to the target robot |
| Green and red diff | the classic colour-vision failure | teal, raspberry and ochre, with redundant glyphs and stroke styles |
| `←` back glyph (brief wireframe) | an arrow glyph doing link duty | the wordmark returns to the last river state, kept in sessionStorage |

Where pass 2 departs from the brief's direction, and why:

- **"One ink"** is kept, as a blue-black (`#18202C`) rather than black. It stays cool and quiet without becoming an accent.
- **Monospace** appears only in BibTeX blocks, where the content is code (system mono stack, no extra font).

### 8.3 Pass 2: final design

**Principles**

1. The data is the only colour on the page.
2. One axis of alignment: everything starts at the same left edge.
3. Order and whitespace replace headings.
4. Every mark answers "where is this from?" within one hover.
5. Motion only answers the user, except the river's one entrance.
6. Undisclosed is a designed state, never an empty one.

**Theme tokens** (contrast measured against the ground of the same theme):

| Token | Light | | Dark | |
|---|---|---|---|---|
| ground | Fog `#F4F5F7` | n/a | Night `#0E1218` | n/a |
| ink (text, lines, focus) | Blue-black `#18202C` | 15.0:1 | Chalk `#E3E7ED` | 15.1:1 |
| muted (captions, labels) | Slate `#586273` | 5.65:1 (5.15:1 on wash) | Mist `#98A2B1` | 7.28:1 (6.36:1 on wash) |
| rule (axes, grid) | Hairline `#D3D8DF` | decorative | Seam `#2A313C` | decorative |
| wash (hover, selection, hatch ground) | Wash `#E8EBEF` | n/a | Deep `#18202A` | n/a |
| hatch (not disclosed) | Hatch `#7C8696` | 3.37:1 | Hatch `#7A8596` | 5.03:1 |

**Action families.** Okabe–Ito, tuned per theme. Every mark gets a stroke in a shade of its fill that has at least 3:1 contrast against the ground. That satisfies WCAG non-text contrast even where the fill itself is light.

| Family | Values (mark) | Light fill / stroke | Dark fill / stroke |
|---|---|---|---|
| Tokens, discrete | discrete-bins (●), discrete-diffusion (◎) | Blue `#0072B2` / `#00326D` | `#3A93D3` / `#62B9FB` |
| Tokens, learned | compressed-tokens (●), vq-tokens (◎) | Sky `#56B4E9` / `#0070A1` | `#7CC6F0` / `#A3EDFF` |
| Regression | continuous-regression (●) | Bluish green `#009E73` / `#005C36` | `#2CB58A` / `#5DDCAF` |
| Diffusion | diffusion (●) | Orange `#E69F00` / `#9E5B00` | `#F0AE1E` / `#FFD556` |
| Flow matching | flow-matching (●) | Vermillion `#D55E00` / `#8A1000` | `#EE7A2A` / `#FFA056` |
| Video-coupled | joint-video-action (●), video-then-idm (◎) | Reddish purple `#CC79A7` / `#843865` | `#D98DB8` / `#FFB3DF` |
| Latent actions | latent-actions (●) | Yellow `#F0E442` / `#7A6E00` | `#EDE06A` / `#FFFF93` |

Smallest pairwise OKLab distance (×100) under simulated vision (Machado 2009, full severity):

| Theme | Normal | Protanopia | Deuteranopia | Tritanopia |
|---|---|---|---|---|
| Light | 15.6 | 9.6 | 7.6 | 8.5 |
| Dark | 11.9 | 6.5 | 6.1 | 5.7 |

The weakest pairs (bins/video, regression/video) never rely on colour alone. They also differ by legend position, by the hover-highlight from the legend, and by tooltip. A Vitest test reproduces these numbers and fails if a palette edit lowers them.

**Other encodings:**

- **Class colour mode** reuses the seven hues in a fixed order.
- **Openness colour mode** uses the ink ramp below, because openness is ordinal.
- **Diff palette** (evolve and compare only; category fills drop to neutral there):

  | State | Light | Dark | Glyph | Stroke |
  |---|---|---|---|---|
  | Added | Teal `#0F7B8A` (4.56:1) | `#3FB7C6` | + | solid 2px |
  | Removed | Raspberry `#B8336A` (5.18:1) | `#E2779F` | − | dashed |
  | Changed | Ochre `#9A6A00` (4.34:1) | `#D9A43A` | ~ | double, one pulse |

  The smallest deuteranopia distance is 6.8, which is why the glyph and stroke are required.
- **Dataset-type ramp** (mixture strips). Ordered from closest to the target robot to furthest:

  | Step | Data types | Light | Dark |
  |---|---|---|---|
  | 1 | robot teleop and autonomous | `#2B3646` | `#D5DBE3` |
  | 2 | sim | `#495362` | `#B1B8C1` |
  | 3 | generated | `#69727F` | `#8F96A1` |
  | 4 | human video | `#8A929E` | `#6E7681` |
  | 5 | web video | `#ADB4BD` | `#4F5763` |
  | 6 | web vision-language and text | `#D2D7DE` | `#323A46` |

  Segment labels switch between ink and white to keep at least 4.5:1. Hatching is reserved for undisclosed shares, so it never collides with a type.
- **Hatch:** 45° lines, 1px, 5px pitch, hatch colour over wash. Over a category fill (unknown size), the stripes are ground-coloured.
- **Focus:** a 2px ink outline with 2px offset. SVG nodes draw their own ring, because `outline` is unreliable on SVG.

**Type: Roboto Flex** (variable)

- **Subset:** Latin, Latin-1, Latin Extended-A, Greek and math punctuation.
- **Axes kept:** wght 300–750, wdth 62–151, GRAD −50–0, opsz 8–144.
- **Size.** Measured: 444KB as TTF with these axes; WOFF2 is expected to be well under half that. The target is ≤120KB WOFF2. If it misses, drop opsz first, then narrow wght.
- **Loading:** preloaded, `font-display: swap`, with a metric-matched fallback (`size-adjust`) to avoid layout shift.
- **Dark theme** uses GRAD −25, so light-on-dark text doesn't look heavier. Grade changes weight without reflow.
- **Search palette** uses the system UI stack (`-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui`). **BibTeX** uses `ui-monospace`.

| Role | Size / leading | wdth | wght | Notes |
|---|---|---|---|---|
| h1, model or view name | clamp(34px, 4.6vw, 56px) / 1.05 | 135 (118 under 600px) | 620 | −0.01em tracking |
| h1, home sentence | 26/34 (21/29 mobile) | 108 | 440 | max 40ch |
| Lede (summary, delta) | 18/28 | 100 | 400 | max 64ch |
| Body, captions | 15/23 | 100 | 400 | captions in muted |
| Fact value | 22/26 | 104 | 540 | tabular |
| Fact label | 12.5/16 | 88 | 450 | muted, sentence case |
| Diagram node label | 12/14 | 80 | 520 | |
| Edge labels, ticks, legends | 11/13 | 72 | 460 | |
| Wordmark | 15/20 | 125 | 650 | |
| Search input | 22/28 | system | 400 | |
| Search rows / group names | 14/20 and 12/16 | system | 400 | group names muted, sentence case |

Type scale tokens: `--t-2xs 11`, `--t-xs 12`, `--t-s 12.5`, `--t-body 15`, `--t-lede 18`, `--t-value 22`, `--t-home 26`, `--t-h1 clamp(34px, 4.6vw, 56px)`.
Spacing: 4, 8, 12, 16, 24, 32, 48, 72, 96. Radius: 2px for controls, 8px for popovers, 16px for the Spotlight panel. Shadows are used only on the Spotlight panel (large and soft) and popovers (small).

**Layout**

- **Desktop (≥1280px):**
  - 40px page padding;
  - text column max 64ch from the left edge x0;
  - figures run from x0 to at most 1200px;
  - the dot rail is fixed in the right margin.
- **Tablet (768–1279px):** figures span the content width; text keeps 64ch.
- **Mobile (375–767px):**
  - 16px gutters;
  - the architecture figure uses a top-to-bottom layout (a second elk run at build);
  - the fact strip is two columns, and the dot rail is hidden;
  - the river transposes;
  - no horizontal page scroll, though individual figures may pan inside themselves.
- **Vertical rhythm:**

  | Between | Space |
  |---|---|
  | h1 and lede | 24px |
  | lede and fact strip | 32px |
  | fact strip and first figure | 72px |
  | figure and caption | 12px |
  | caption and next figure | 96px (64px mobile) |

**Motion**

- **One orchestrated moment:** the river draws itself in date order on the first home visit of a session, about 2.4s. Any key or click skips it.
- **Everything else answers input:**
  - evolve morphs (spring stiffness 260, damping 30, at most 450ms);
  - the denoise scrubber (direct manipulation, no tween);
  - token flow on Play;
  - the Spotlight panel height (spring 520/38);
  - popover opacity (120ms, no slide).
- **No scroll-triggered reveals.**
- **With `prefers-reduced-motion`,** every view jumps to its end state and Play becomes stepping.

**Dark mode** follows the system. The toggle stores an override in localStorage, and an inline script sets `data-theme` before first paint. "Use system theme" is a Spotlight command.

---

## 9. Wireframes

All numbers below are placeholders.

**Home, desktop**

```
Lineage                                                                [⌘K Search]   ◐

Every vision-language-action, world-action and large behavior model,
drawn from its papers.                                                     ← h1 (sentence)

             2021      2022        2023         2024          2025          2026
Google       ●────────────●───────────────────────●──────●────────●─◎──●
DeepMind
Physical                                         ●──●──◇──●──◇──●────◇──●──●
Intelligence
NVIDIA                                                 ●──●───●────●──●────◉
Open and          ●       ●   ●──●──●──●───●──●──◎──●──●──●──●──●──●
academic
Industry                     ●────────●──────────●───●──●───●──●──●
World action        ●    ●──●──────────●──────◉───◉──◉──◉──◉───◉──◉
             ▏VLM backbones      ▏flow-matching experts  ▏RL post-training     ← sourced notes
             ┄┄┄┄┄○┄┄┄┄┄┄┄┄○┄┄┄┄┄○┄┄┄┄┄┄┄○┄┄┄┄○┄┄┄┄┄┄○┄┄┄  earliest in this catalog
             ▁▁▂▂▃▃▄▄▅▅▆▆▇▇██  share by action family, labelled at right edge
▶  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━●━━━━━━━━   2026-11   N models
Colour shows how actions are produced ▾    ▨ not disclosed    size: log params
☐ Show adjacent world models

LIBERO, 4-suite average ▾                                        x: date ▾
100 ┤                                       ●━━━●━━━━━━━●
 90 ┤                       ●━━━━━━━━━━━━━━┛
 80 ┤            ●━━━━━━━━━━┛
    └──────────────────────────────────────────────────────
N models report this protocol; the line steps up each time a result beats every earlier one.
```

**River, mobile (transposed)**

```
Lineage            ⌘K  ◐
Every vision-language-…
        GDM  π  NV Open Ind WAM
2022    ●            ●
         │           │
2023    ●       ●    ●─●
         │           │
2024    ●   ●   ●    ●  ●   ●
2025    ●   ●◇  ●●   ●● ●   ◉
2026    ◎   ●●  ●◉   ●  ●   ◉◉
▶ ━━━━━━━●━━━━  N models
```

**Model page, desktop**

```
Lineage                                                                [⌘K Search]   ◐
                                                                                         ·
π0.5                                                          Physical Intelligence      ·
                                                                         2025-04         ●  dot rail
One sentence: what it is.                                                                ·
One sentence: what changed from π0, which links to that model.                           ·
                                                                                         ·
params        action head          chunk           control          weights
x.x B ◦       ● flow matching      H = x.x s       x Hz             open, license

[architecture, x0 → 1200px]                                   illustrative?  ▶ Play  Shapes
  ⌷ cam ×N ─┐   ┌─ vlm ─────────────────────────┐
  ⌷ text  ──┼──▶│ [vision encoder] ─▶ [language model] │══ kv ══▶ (● action expert ↻ N) ─▶ chunk
  ⌷ state ──┘   └───────────────────────────────┘
Caption: one sentence generated from data.

[inputs ▸ outputs]   cameras by placement │ ┈┈ noise ━━━━ clean ┈┈  0 s ─────── x.x s
Caption.

[architecture minimap]
[ pretrain ▸▸▸▸▸ ][ post-train ▸▸ ][ ▨ rl undisclosed ]
Caption.

[mixture]  pretrain  ███▇▇▆▆▅▅▄▄▃▂  segment labels
           post-train ████▇▇▆
Caption.

[evaluation]  LIBERO 4-suite ·· ●(this) ◯(parent) ·  ·   ·
              dimmed: other protocols
Caption.

[lineage neighbourhood]   π0 ──delta──▶ π0.5 ──delta──▶ π0.5 KI
Caption.

[1] Author, Author, Author. Title. Venue, year. Used for N facts.       Copy BibTeX
[2] …
```

**Model page, mobile**

```
Lineage            ⌘K  ◐
π0.5
Physical Intelligence
2025-04
What it is.
What changed from π0.
params         action head
x.x B ◦        ● flow matching
chunk          control
H = x.x s      x Hz
weights
open
[architecture, top → bottom]
   cam  text  state
     ╲   │   ╱
     [ vlm ]
        │ kv
   (● action expert)
        │
      chunk
Caption.
…
```

**Evolve**

```
Lineage                                                                [⌘K Search]   ◐

π family
π0 ── π0-FAST ── Hi Robot ── π0.5 ── π0.5 KI ── π*0.6 ── …            ← generation scrubber (← →)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━●━━━━━━━━━━━━━━━━━━━━━━

[architecture morph, union layout]                       + action expert (flow matching)
   [vlm]══▶(+ action expert)                              ~ action head: tokens → flow
   [- action tokenizer ┄┄]                                + stage: post-train
                                                          ~ chunk: H → H′
[training rail morph]                                     LIBERO 4-suite   a ●──● b
[mixture morph]                                           SimplerEnv VM    a ●──● b
Caption.
```

**Explore**

```
Lineage                                                                [⌘K Search]   ◐

Design space
[ head:flow-matching × ] [ open:weights × ]  + add filter                 N of M models

[frontier]  protocol ▾  x: date ▾  ▶
Caption.

[stream graph]  facet: action family ▾   share ▾
Caption.

[design matrix]  sort: date ▾ / cluster
            backbone  action  chunk  control  WAM  RL  memory  open
π0          vlm       ●       ■      ·        ·    ·   ·       ▮▮▮▮
…
Caption.

[free canvas]  x: params ▾  y: control Hz ▾  colour: action family ▾
▨ band: not disclosed
Caption.
```

**Compare**

```
Lineage                                                                [⌘K Search]   ◐

π0 and GR00T N1
                  π0                   GR00T N1             + add (⌘⏎ from search)
params            x.x B                x.x B ◦
action head       ● flow matching      ● flow matching
control           x Hz                 ▲ S2 x Hz, S1 y Hz          ← differing cell marked
chunk             H                    H′
[architecture at one shared scale, side by side; stacked on mobile]
[training rails aligned by stage id]
[mixtures side by side]
Caption.
```

**Spotlight palette**

```
              ┌────────────────────────────────────────────────────────────────────┐
              │ ⌕  [org:physical-intelligence ×] flow▏                    ~680px    │
              │    Filter: head is flow matching   ⇥                                │
              ├──────────────────────────────────┬─────────────────────────────────┤
              │ Top hit                          │  [architecture thumbnail]        │
              │ ▌π0.5    Physical Intelligence   │  π0.5                            │
              │ Models                           │  Physical Intelligence           │
              │   π0                             │  2025-04        x.x B params     │
              │   π0-FAST                        │  ● flow matching   open weights  │
              │ Concepts                         │  ╭─╮_╭──╮_  lineage sparkline    │
              │   Flow matching                  │                                  │
              │ Commands                         │                                  │
              │   Compare π0.5 with…             │                                  │
              ├──────────────────────────────────┴─────────────────────────────────┤
              │ ↑↓ move   ⏎ open   ⌘⏎ add to compare   ⌘C copy link   ⇥ next group  │
              └────────────────────────────────────────────────────────────────────┘
```

The panel sits about 20vh from the top and is translucent (backdrop blur and saturate). Its height springs as results arrive. Under 720px the preview pane is hidden and the panel spans the viewport minus 16px gutters.

**Concept page or popover**

```
Flow matching                                   ← h1 on /c/, absent in popover
One or two sentences, at most.
[interactive: noise → data paths, step slider 1 ──●── 50]           illustrative
Models using it: ● π0  ● π0.5  ● GR00T N1 …  (from data)
```

---

## 10. Stack, build pipeline, budgets, testing

Versions checked with `npm view` on 2026-11-28; exact versions are pinned in `package.json`.

| Package | Version | Note |
|---|---|---|
| next | 16.4.6 | App Router, `output: 'export'` |
| react, react-dom | 19.3.1 | |
| typescript | 6.0.3 | 7.0.2 is out, but typescript-eslint 8.74 caps TypeScript below 6.1 |
| zod | 4.6.7 | JSON Schema is generated from it for editor hints |
| elkjs | 0.12.2 | build time only; never imported by client code (enforced by a lint rule plus a bundle check) |
| motion | 14.14.0 | `LazyMotion` + `m`, loaded only inside islands |
| cmdk | 1.1.1 | |
| minisearch | 7.2.0 | |
| d3-scale, d3-shape, d3-array, d3-zoom, d3-brush, d3-selection | 4.0.3, 3.2.1, 3.2.5, 3.0.1, 3.0.1, 3.0.1 | d3-selection only as the zoom and brush dependency; React owns the DOM |
| katex | 0.19.1 | concept routes only |
| satori + @resvg/resvg-js | 0.63.2 + 2.6.2 | OG images by script. Satori can't use variable fonts, so a static Roboto Flex instance is generated with fontTools |
| vitest | 5.1.2 | |
| @playwright/test + @axe-core/playwright | 1.65.1 + 4.14.1 | |
| tsx | 4.23.15 | runs build scripts |
| pnpm | 12.23.0 | not installed locally; Node 25 doesn't ship corepack |
| Node | 24 LTS in CI (`.nvmrc`), local 25.8 works | Node 26 is also LTS; 24 chosen for wider tool support. Revisit in Phase 5 |

**Build pipeline**

```
pnpm validate   → zod + integrity + tiers + tolerances        (fails on error)
pnpm gen        → derive → layouts (elk: per model RIGHT and DOWN, per-lineage union,
                  neighbourhoods, river beeswarm) → search index → per-model JSON
                  → OG images → generated/ (gitignored)
pnpm build      → gen + next build (static export to out/)
```

**Budgets and how they are kept**

- **Home JS under 200KB gzipped.**
  - React and Next are about 100KB.
  - The river is server-rendered SVG plus a small island: d3-zoom, d3-brush and scales, about 30KB.
  - Spotlight, Motion and the frontier load on demand.
  - Measured with `next build` output plus a size-limit check in CI.
- **LCP under 1.5s.** The LCP element is the h1 or the river SVG, both static HTML. The font is preloaded and subset.
- **60fps.** No React re-render per animation frame: Motion values and CSS transforms do the moving. The river switches to canvas only if profiling shows dropped frames above a few hundred nodes.
- **Lighthouse 95+** is checked in Phase 5 CI on desktop presets.

**Testing**

| Tool | Covers |
|---|---|
| Vitest | Schemas on good and bad fixtures, every validation rule, derive, the diff engine (4.3), search normalization and the 30-query ranking fixture, palette contrast and CVD distances, format (precision and qualifiers) |
| Playwright | Keyboard flows (open search with ⌘K and `/`, chips, ⌘⏎ compare tray, river keyboard navigation, evolve with arrow keys), URL-state round trips, no console errors. Screenshots for every phase at 1440×900 and 375×812, light and dark. |
| axe | Every route in both themes |

**CI** (GitHub Actions) on every push: install with a frozen lockfile, then validate, test, build, Playwright (chromium) and a bundle-size check. Deploying from `main` is added in Phase 5, once the deploy target is decided.

---

## 11. Repo layout and commands

```
/data
  models/ methods/ datasets/ benchmarks/ orgs/ concepts/ sources/ embodiments/
  lineages/ annotations/ changelog/
  lanes.ts capabilities.ts
/src
  app/                 routes (§5)
  schema/              zod schemas, inferred types, define helpers
  lib/                 derive, diff, validate rules, format, search (normalize, parse, intents), layout
  components/
    chrome/            Wordmark, SearchPill, ThemeToggle, DotRail, SkipLink
    search/            Spotlight, QueryInput, Chips, Results, Preview
    figures/           Architecture, IO, TrainingRail, Mixture, Eval, Neighbourhood, River,
                       Evolve, Frontier, StreamGraph, DesignMatrix, ExploreCanvas, Compare
    explainers/        one folder per concept
    primitives/        Figure, FactValue, SourceTip, HatchDefs, Legend, Pictogram, ConceptTerm
  styles/              tokens.css, fonts.css, global.css
/scripts               validate.ts gen.ts layouts.ts search-index.ts og.ts review.ts fonts.py
/tests                 vitest (unit and fixtures)
/e2e                   playwright specs and screenshot suite
/research-logs         one log per lineage plus 00-landscape-scan.md
/generated             build output of gen (gitignored)
PLAN.md BRIEF.md DECISIONS.md CLAUDE.md VERIFY.md DISCOVERY.md REVIEW.md
```

Commands: `pnpm dev`, `pnpm validate`, `pnpm test`, `pnpm gen`, `pnpm build`, `pnpm e2e`, `pnpm shots` (screenshots), `pnpm review` (REVIEW.md), `pnpm lint`.

---

## 12. Phase plan

**Phase 1: data foundation**

1. Scaffold: pnpm, Next 16 (empty app shell only), TypeScript 6 strict, ESLint, Vitest, `.nvmrc`, CI running validate, test and build.
2. Schemas, define helpers, JSON Schema export, and validation with good and bad fixtures.
3. Registries:
   - orgs and embodiments;
   - datasets used by the eight models (OXE, DROID, BridgeData V2, LIBERO data, and the org-private robot sets as `access: private`);
   - benchmarks with protocols: LIBERO (suites, 4-suite average, LIBERO-Plus, LIBERO-PRO), SimplerEnv (Google robot visual matching, Google robot variant aggregation, WidowX visual matching), CALVIN (ABC→D, ABCD→D, D→D), RoboTwin 2.0 (clean, randomized), RLBench, RoboCasa, and real-world author-reported.
4. Derive and diff with their tests.
5. Research subagents, one per lineage, running in parallel. Each writes data files, `research-logs/<lineage>.md` and VERIFY.md entries, following BRIEF §6:

   | Lineage | Models |
   |---|---|
   | Google DeepMind | RT-2, plus RT-1 as its Tier C parent |
   | open generalists | Octo, OpenVLA |
   | Physical Intelligence | π0, π0-FAST, π0.5 |
   | NVIDIA | GR00T N1, DreamZero |

   Each agent also adds the methods its models need (FAST, knowledge insulation where cited).
6. I review every fact marked low or medium confidence against its source, merge, and run validate.
7. Phase 1 has no UI to screenshot. The stop report shows validation output, the test summary and one rendered diff (π0 → π0.5) as text.

**Phase 2: shell, search, model page.**

- Tokens, fonts (`scripts/fonts.py`), theme and chrome.
- Spotlight with index, chips, intents and the ranking fixture.
- Figures A–F for the eight models, plus the four popovers.
- Screenshots at 4 viewports and themes for every model page.

**Phase 3: field views.** River with play, annotations, milestones and stream strip; evolve for π and GR00T (N1 → N1.5 → N1.6 → N1.7 → GR00T 2 per the scan, which crosses from VLA to WAM inside one lineage); explore (frontier, stream, matrix, canvas); compare.

**Phase 4: scale the catalog.**

- DISCOVERY.md first (seeded by the scan log).
- Subagents per lineage: Google DeepMind, PI, NVIDIA, open and academic, industry, WAMs, RL methods, adjacent world models, and datasets with benchmarks.
- Tier targets: 25+ A, 50+ B, the rest C. Then REVIEW.md.

**Phase 5: polish and ship.** Motion pass, accessibility audit, budgets, OG images, sitemap, `/sources`, `/changelog`, deploy, and the README section "Add a model in 5 minutes".

---

## 13. Risks

| Risk | Mitigation |
|---|---|
| Facts after the knowledge cutoff (mid-2026) are unknown | scan log as leads only; research protocol; VERIFY.md; nothing goes into data without a locator |
| Research agents fill gaps from memory | locator required; optional quote; confidence field; my review of every low or medium fact; REVIEW.md |
| Closed models leave pages mostly hatched | undisclosed is a designed state; Tier C keeps them on the river without empty pages |
| Benchmark protocols drift (per-suite fine-tuning, SimplerEnv versions, harness settings that move scores by tens of points per the scan) | protocol registry with `definition`, `harness` and `pitfalls`; comparisons only within protocol, setting and metric; Wilson intervals where trials are known |
| Parameter counting is ambiguous (embeddings, frozen encoders, "~3B") | leaf and compound components, `asReported`, a tolerance tied to the reported precision, notes |
| Morph layouts jump between generations | union layout per lineage; component-id drift warnings |
| Bundle budget | elkjs, KaTeX and the search index excluded from first load; islands per figure; size check in CI |
| Font weight (Greek plus four axes) | subset and measure in Phase 2; drop opsz first; metric-matched fallback |
| River density, and mobile at 375px | greedy labels, zoom, a transposed mobile layout, canvas fallback for that one view |
| Accessibility of chips and the combobox | APG combobox pattern, live-region announcements, Playwright plus a manual VoiceOver pass in Phase 5 |
| Static export limits (no middleware or redirects; search-param pages render on the client; basePath on GitHub Pages) | designed in §5; decided with the deploy target |
| Satori lacks variable fonts | static instances generated by the font script |
| Toolchain churn (TypeScript 7, Next 16 minors) | exact pins; upgrades only through DECISIONS.md |
| Legal (figures, logos) | everything redrawn from data; org names as text, no logos; quotes ≤ 15 words |
| "No sub-headings" hurts findability | dot rail tooltips, `aria-label` landmarks, and Spotlight "jump to figure" commands |

---

## 14. Open questions

Items from BRIEF §12's "ask me first" list are marked ★.

1. ★ **Final name and domain.** "Lineage" works as a wordmark but is a common word, so a matching domain may be hard to get. The name lives in one token and one file, so renaming later is cheap.
2. ★ **Adjacent world models on the river.** Plan: hidden by default, with a toggle (`wm=1`).
3. ★ **Analytics.** Plan: none.
4. ★ **No sub-headings.** No deviation planned. On the home page the h1 is the sentence; the wordmark is a link, not a heading.
5. **Deploy target.** GitHub Pages from `keivalya/lineage` (free, but needs `basePath` unless you use a custom domain) or Vercel?
6. **New routes.** OK to add `/d/[id]` dataset pages, and to host method pages at `/c/[id]`?
7. **pnpm.** It isn't installed. May I run `npm i -g pnpm@12.23.0` at the start of Phase 1?
8. **Git workflow.** One branch per phase; I commit locally and don't push. Should I push each phase branch and open a PR for you to merge?
