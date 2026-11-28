# Brief: Lineage, an interactive atlas of robot foundation models

> Saved verbatim on 2026-11-28 as the source of truth for every phase. PLAN.md refines it; DECISIONS.md records every deviation.

Working title "Lineage". Rename freely.

You are the lead engineer and design lead for Lineage, a static website that is the definitive interactive reference for robot foundation models: Vision-Language-Action models (VLAs), World Action Models (WAMs), and the wider family of Large Behavior Models (LBMs). It should replace the 40-page survey PDF. A visitor should be able to do two things:

1. Understand any single model (architecture, inputs and outputs, data, pre-training, mid-training, post-training, RL, inference) in about a minute, mostly by playing with graphics rather than reading.
2. See how the field evolved, generation by generation inside a lineage and paradigm by paradigm across the field, in both architecture and measured performance.

The audience is robotics researchers, ML engineers and grad students. They know what a transformer and a diffusion model are. Don't explain basics in body copy; put explainers one hover away.

The site should feel like a precise instrument, not a blog. It is minimal, keyboard-first, and every number on it is sourced.

---

## 1. Non-negotiables

1. **No sub-headings anywhere on the site.** Exactly one visible heading per page (the `h1`: model, family or view name). No visible `h2`–`h6`, no eyebrow labels, no section titles like "Architecture" or "Training". Structure comes from the order of figures, whitespace, and one plain-sentence caption under each figure. For accessibility, wrap each figure in `<section aria-label="Architecture of π0.5">` so screen readers get structure that sighted users never see as headings. Axis labels, legends, node labels and annotations *inside* graphics are fine; they are part of the figure.
2. **Data-driven graphics only.** Every model page is rendered by shared, generic components from one typed data file per model. Never hand-draw a per-model SVG. This is what makes models comparable and what makes evolution animations possible (components keep stable ids across generations).
3. **No invented facts.** Every quantitative or architectural claim has a source reference. If a fact isn't public, the graphic shows an explicit "not disclosed" state (hatched fill plus tooltip), never a plausible guess. Derived numbers (for example total params summed from components) are marked derived and show the formula on hover. Illustrative content (for example the shape of a trajectory used to explain flow matching) carries a visible "illustrative" marker.
4. **Originals only.** Do not copy figures, images or logos from papers or company sites. Redraw everything from data. Quote sparingly (under 15 words) and link out.
5. **Spotlight-style search** on every page, opened with ⌘K / Ctrl+K and `/`.
6. **Static export.** No server, no runtime LLM calls, no analytics unless I ask.
7. **Quality floor.** Responsive down to 375px, fully keyboard operable, visible focus, `prefers-reduced-motion` respected, WCAG AA contrast, color never the only encoding.

---

## 2. How to work

- Start in plan mode. Phase 0 produces documents, not app code.
- Stop at the end of every phase. Summarize what's done, attach Playwright screenshots (desktop and mobile, light and dark), list open questions, and wait for my go-ahead.
- Create and maintain a short `CLAUDE.md` at the repo root: stack, folder layout, schema conventions, design tokens, commands, and a "never do" list. Update it as decisions are made.
- Record judgment calls in `DECISIONS.md` (one line each: decision, reason, date). If something is ambiguous, choose the option that keeps the data model general, log it, and continue, unless it's on the "ask me first" list in §12.
- Use subagents for research in Phases 1 and 4: one per lineage. Each subagent writes data files plus a research log and follows the protocol in §6. You review and merge.
- Keep `pnpm validate` (schema, references, sources) and `pnpm test` green at all times. Commit at each meaningful step.
- Run `date` first. Treat anything after your training cutoff as unknown until you have searched for it.

---

## 3. Taxonomy: facets, not boxes

Models carry several facets at once. Never force a model into a single category.

**Definitions** (render these as interactive concept explainers, not prose blocks):

- **LBM** is the umbrella: large, multi-task, often multi-embodiment behavior models. Note that TRI also uses "Large Behavior Model" for its specific family of large diffusion-policy models; the explainer should show both meanings.
- **VLA**: a policy that maps images plus language (plus proprioception) to robot actions and is built on, or co-trained with, a pretrained vision-language model.
- **WAM**: a model that predicts future world states (frames or visual latents) and actions jointly or in an aligned way, usually initialized from a video generation backbone. Sub-patterns to distinguish: video prediction as an auxiliary objective; predictive video features feeding an action head; joint video-action generation; video plan followed by an inverse dynamics model.
- **Generalist policies without a VLM backbone** (Octo, RDT, HPT, CrossFormer and similar) belong under LBM.
- **Adjacent world models** used for policy evaluation or data generation (not policies themselves) are included but hidden by default in field views.

**Facets** (each becomes a filter, a search token and a possible color encoding):

| Facet | Values |
|---|---|
| class | vla, wam, generalist-policy, latent-action, hierarchical-system, world-model-adjacent |
| actionRep | discrete-bins, compressed-tokens (e.g. FAST DCT+BPE), vq-tokens, continuous-regression, diffusion, flow-matching, joint-video-action, video-then-idm, latent-actions |
| backbone | VLM (name it), video generation model (name it), LLM, from scratch |
| control | single-system, dual-system (slow planner + fast policy, with Hz each), hierarchical-language |
| reasoning | none, subtask-prediction, embodied-cot, think-then-act |
| stages | pretrain, mid-train, post-train, fine-tune, rl, distill |
| openness | weights, code, data, paper-only, blog-only, closed |
| embodiment | single-arm, bimanual, mobile-manipulator, humanoid, multi-embodiment |

**Concept explainers** to build, each a small interactive with at most two sentences of text:

action tokenization (binning vs FAST vs VQ), diffusion vs flow matching, action chunking and temporal ensembling, real-time / asynchronous chunking, dual-system control at two frequencies, knowledge insulation (gradient stopping between VLM and action expert), co-training with web data and forgetting, cross-embodiment action spaces (padding, masking, embodiment tokens), world-model objectives (pixel vs latent prediction, inverse dynamics), latent action pretraining from human video, RL post-training (advantage-conditioned or offline RL, online RL, PPO/GRPO-style fine-tuning of VLAs), and evaluating policies inside world models.

---

## 4. Seed catalog

These chains are a starting point, not ground truth. Verify every name, date and relation against primary sources, type each relation properly (successor, variant, built-on, inspired-by), and discover what's missing.

- **Precursors**: Gato, BC-Z, RT-1, PaLM-E, VIMA, ACT (ALOHA), Diffusion Policy, RoboCat, Open X-Embodiment (RT-1-X, RT-2-X).
- **Google DeepMind**: RT-1 → RT-2 → RT-H, RT-Trajectory, AutoRT → Gemini Robotics and Gemini Robotics-ER → Gemini Robotics On-Device → Gemini Robotics 1.5 and ER 1.5 → any later releases.
- **Physical Intelligence**: π0 → π0-FAST → Hi Robot → π0.5 → π0.5 with knowledge insulation → real-time chunking → π\*0.6 (Recap) → multi-scale embodied memory (MEM) → online RL work → π0.7 → models behind the Pi API.
- **NVIDIA**: GR00T N1 → N1.5 → N1.6 → later; Cosmos world foundation models → Cosmos Policy → Cosmos 3 Policy; DreamGen.
- **Open and academic VLAs**: Octo; OpenVLA → OpenVLA-OFT; CogACT; SpatialVLA; TinyVLA; DexVLA; RDT-1B → RDT2; HPT; CrossFormer; LAPA → UniVLA; SmolVLA; FLOWER; Magma; X-VLA; InternVLA-M1; WALL-OSS.
- **Industry**: Figure Helix and successors; ByteDance GR-1 → GR-2 → GR-3 and successors; AgiBot GO-1 and Genie Envisioner; TRI Large Behavior Models; Xiaomi-Robotics-0; Green-VLA; DM0.
- **WAMs**: UniPi, SuSIE, GR-1/GR-2 (video pretraining), VPP → VPP 2, UVA, UWM, WorldVLA, V-JEPA 2-AC, DreamZero, GigaWorld-Policy, LingBot-VA, mimic-video, Motus, Action Images, τ0-WM, Light-WAM, Cosmos Policy.
- **2026 recipe and design-space studies**: VLANeXt, "A Pragmatic VLA Foundation Model", NEO-VLA (encoder-free), TwinBrainVLA.
- **RL post-training methods** (attach to models as training stages, and also give them their own entries): Recap, SimpleVLA-RL, VLA-RL, RIPT-VLA, ConRFT, Green-VLA's RL alignment, Physical Intelligence's online RL.
- **Adjacent world models**: Ctrl-World, GigaWorld-1 / WMBench, 1X world model, Genie 3, Cosmos.
- **Datasets**: Open X-Embodiment, DROID, BridgeData V2, AgiBot World, RoboCasa, LIBERO data, Ego4D and other egocentric human video corpora, plus web vision-language and web video corpora as typed categories.
- **Benchmarks**: LIBERO and its variants, SimplerEnv (track its protocols separately), CALVIN, RoboTwin 2.0, RLBench, and a "real-world, author-reported" bucket.

**Tiers.** Tier A (target 25+): every field filled or explicitly marked undisclosed, full graphics. Tier B (target 50+): core fields plus architecture graph and training rail. Tier C (unlimited): name, org, date, class, links, so the river is complete. Closed models with little disclosure still get Tier C entries.

**Discovery pass.** Before scaling the catalog, scan arXiv cs.RO listings, recent VLA and WAM surveys, the Hugging Face Hub and lab blogs for the last 12 months. Propose additions in `DISCOVERY.md` with a one-line justification each.

---

## 5. Data model

TypeScript types with Zod schemas. One file per entity under `/data` (`models/`, `datasets/`, `benchmarks/`, `orgs/`, `concepts/`, `sources/`). Sketch, to refine in Phase 0:

```ts
type SourceRef = { id: string; locator?: string } // id → sources/*.json; locator: "§3.2", "Table 4", "Fig. 2", "README"
type Status = 'reported' | 'derived' | 'estimated' | 'undisclosed' | 'not-applicable'
type Fact<T> = { value?: T; status: Status; sources: SourceRef[]; note?: string; formula?: string }

type ComponentKind =
  | 'vision-encoder' | 'text-tokenizer' | 'language-model' | 'vlm' | 'proprio-encoder'
  | 'action-tokenizer' | 'action-detokenizer' | 'action-expert' | 'action-head'
  | 'video-backbone' | 'video-decoder' | 'latent-dynamics' | 'inverse-dynamics'
  | 'planner' | 'memory' | 'value-function' | 'reward-model' | 'other'

type Component = {
  id: string                 // stable across a lineage: "vlm", "action-expert", "vision-encoder"
  kind: ComponentKind
  label: string              // "PaliGemma 3B", "Flow-matching action expert"
  params?: Fact<number>
  initFrom?: Fact<string>    // "SigLIP So400m", a video model, "scratch"
  rateHz?: Fact<number>      // dual-system timing
}

type Edge = {
  from: string; to: string
  carries: 'image-tokens' | 'text-tokens' | 'state' | 'kv-cache' | 'embedding' | 'latent'
         | 'action-tokens' | 'action-chunk' | 'video-latents' | 'subtask-text' | 'value'
  shape?: Fact<string>       // tensor shape where reported
}

type Stage = {
  id: string
  kind: 'pretrain' | 'mid-train' | 'post-train' | 'fine-tune' | 'rl' | 'distill'
  objective: Fact<string>
  trainable: string[]        // component ids
  frozen: string[]
  mixture: {
    dataset: string
    share?: Fact<number>
    amount?: Fact<{ value: number; unit: 'episodes' | 'hours' | 'trajectories' | 'timesteps' | 'frames' | 'samples' | 'tokens' }>
  }[]
  compute?: Fact<{ hardware?: string; gpuHours?: number; steps?: number; batch?: number }>
  rl?: { algorithm: Fact<string>; reward: Fact<string>; online: boolean; env: 'real' | 'sim' | 'world-model' }
}

type Model = {
  id: string; name: string
  aliases: string[]          // include ASCII and spoken forms: "pi0", "pi zero", "pi-0"
  org: string[]
  date: Fact<string>         // ISO date of first public release
  tier: 'A' | 'B' | 'C'
  facets: Facets             // from §3
  summary: string            // one sentence, ≤ 30 words: what it is
  delta?: string             // one sentence: what changed vs its main parent
  architecture: { components: Component[]; edges: Edge[]; totalParams: Fact<number> }
  io: {
    inputs: { modality: 'rgb' | 'depth' | 'proprio' | 'language' | 'history' | 'tactile' | 'audio'; count?: Fact<number>; detail?: string }[]
    outputs: { kind: 'action-chunk' | 'subtask-text' | 'reasoning-text' | 'video' | 'value'; dims?: Fact<number>; horizon?: Fact<number>; space?: Fact<string> }[]
  }
  inference: { controlHz?: Fact<number>; chunk?: Fact<number>; denoiseSteps?: Fact<number>; latencyMs?: Fact<number>; hardware?: Fact<string>; async?: Fact<boolean> }
  training: Stage[]
  embodiments: Fact<string[]>
  evals: { benchmark: string; protocol: string; metric: string; value: number; setting: 'zero-shot' | 'fine-tuned' | 'in-distribution'; reportedBy: 'authors' | 'third-party'; sources: SourceRef[] }[]
  milestones: { date: string; claim: string; sources: SourceRef[] }[]   // first sourced demonstrations of capabilities
  lineage: { parent: string; relation: 'successor' | 'variant' | 'built-on' | 'distilled-from' | 'fork' | 'inspired-by'; delta?: string }[]
  links: { paper?: string; project?: string; code?: string; weights?: string; license?: Fact<string> }
  lastVerified: string
}
```

Also define `Dataset` (type: robot-teleop, sim, human-egocentric-video, web-vl, web-video, synthetic/world-model-generated; embodiments; size), `Benchmark` (with a list of protocols and the rule for which results are comparable), `Org`, `Concept` (id, one-sentence definition, explainer component id) and `Source` (bibliographic entry with BibTeX).

**Diff engine.** Write `diff(a: Model, b: Model)` returning added, removed and changed components (by id), stage changes, mixture changes, inference changes and eval deltas on shared protocols. It powers the evolution view, lineage edge labels and compare mode. Unit-test it thoroughly.

**Validation** (`pnpm validate`): Zod parse; referential integrity; every `reported` fact has at least one source; dates sane; component params sum to total within a stated tolerance or the total is marked derived; every Tier A model has every field present (even if undisclosed). Fail the build on errors.

---

## 6. Research protocol

- Source priority: paper (arXiv or venue) > official tech report or blog > official code, config or model card > official talk > reputable third-party analysis. A social post counts only if the org itself posted it, and never as the sole source for a number if a better one exists.
- Always record a locator (section, table, figure, file).
- When sources conflict, store the primary value, put the other in `note`, and log it.
- Never fill a field from memory. If you believe something but can't find a source, mark it undisclosed and add it to `VERIFY.md`.
- Benchmarks: record the exact protocol (LIBERO suite and whether fine-tuned per suite; SimplerEnv visual matching vs variant aggregation; CALVIN split). Protocol is the comparability key.
- Each subagent writes `research-logs/<lineage>.md`: sources checked, decisions made, open questions.
- At the end of Phase 4, produce `REVIEW.md` listing the 30 lowest-confidence facts for me to check by hand.

---

## 7. Site structure

Chrome is almost nothing: a small wordmark top-left (links home), a ⌘K pill and a theme toggle top-right. No nav bar. Everything else is reached through search, links inside graphics, and the views below.

| Route | What it is |
|---|---|
| `/` | Home: one sentence, then the lineage river as the hero, then the progress frontier below it |
| `/m/[id]` | Model page: a vertical sequence of figures |
| `/evolve/[lineage]` | Generation stepper with architecture morph |
| `/explore` | Free exploration canvas, design-space views |
| `/compare?m=a,b,c` | 2–4 models aligned side by side |
| `/c/[concept]` | Concept explainers (also available as popovers anywhere) |
| `/sources` | Bibliography with BibTeX copy |
| `/changelog` | What was added or corrected, and when |

Home wireframe (refine in Phase 0):

```
Lineage                                                        ⌘K   ◐
Every vision-language-action, world-action and large behavior model, drawn from its papers.

        2022        2023          2024             2025              2026
Google   ●──────────●──────────────────────────●────────●──────── …
π                                   ●───●──────●────────●──────●
NVIDIA                                         ●───●────●──────●
Open           ●            ●───●──────●─────────●──────●
WAM            ●       ●────●──────────●─────────────●────●───●
…
▶  ━━━━━━━━━━━━━━━━━━━━━━━━━━●━━━━━━━   colour shows how actions are produced

[progress frontier: score over time per benchmark, protocol selector]
```

Model page wireframe. The order itself is the structure; there are no section titles:

```
←                                                              ⌘K   ◐
π0.5                                        Physical Intelligence   2025
One sentence: what it is. One sentence: what changed from its parent.
[fact strip: params   action head   chunk   control Hz   weights]

[architecture figure, full width, interactive]
caption sentence

[input/output figure]
caption sentence

[training pipeline rail, linked to an architecture minimap]
caption sentence

[data mixture figure]
[evaluation figure]
[lineage neighbourhood figure]
[sources list]
```

A thin dot rail in the right margin shows scroll position (dots only; tooltip on hover).

Every view's state lives in the URL (selected model, stage, slider position, filters) so any view can be shared as a link. Generate a static Open Graph image per model at build time (name plus architecture thumbnail) for link previews.

---

## 8. Graphics: the core of the site

All graphics are React SVG components fed by the schema. Each spec below covers what it shows, interaction, data binding and the missing-data state.

**A. Architecture figure.** Layered left-to-right graph laid out with elkjs (precompute layouts at build time). Nodes are components, area scaled by log(params), styled by `kind`; edges labelled with what they carry. Hover a node for params, init source and which training stages update it. A "play" control animates one forward pass: tokens flow from cameras and language through the backbone; for diffusion or flow heads, the action expert visibly loops for its denoising or integration steps; for dual-system models, two clocks tick at their different rates. A toggle reveals tensor shapes where reported. Clicking a node opens the matching concept explainer. Undisclosed params show as hatched nodes of neutral size.

**B. Input/output figure.** Left: the input rig (camera count and placement as simple pictograms, proprio vector, instruction text, history). Right: output rendered according to `actionRep`:
- discrete bins: tokens emitted one at a time into a strip, each decoding to a bin on a per-DoF track;
- compressed tokens: a DCT coefficient bar chart compressing into a short token strip, then decoding to a smooth chunk;
- diffusion or flow matching: a scrubber from noise to a clean chunk across steps, per-DoF lines;
- regression: the chunk appears in one step;
- WAM: a strip of predicted future frames (abstract, clearly illustrative) aligned on a shared time axis with the action chunk;
- dual-system: subtask text from the slow system feeding the fast policy.
The time axis is in real seconds using `controlHz` and `chunk` so chunk horizon and execution rate are visible. Synthetic trajectory shapes carry the "illustrative" marker.

**C. Training pipeline rail.** Horizontal sequence of the stages this model actually has (pretrain → mid-train → post-train → RL, plus distill). Stage width is proportional to compute or data amount when known, otherwise equal width with a note. A small architecture minimap sits above the rail: hovering or selecting a stage lights the trainable components and outlines the frozen ones. RL stages show algorithm, reward source and environment (real, sim or world model). A stage known to exist but undisclosed is hatched; a stage that doesn't exist is simply absent.

**D. Data mixture.** One proportional strip or treemap per stage, segments coloured by dataset type (teleop, sim, egocentric human video, web vision-language, web video, generated). Hover for amounts and units. Embodiments shown as small pictograms. If shares are undisclosed but datasets are known, show equal-width hatched segments.

**E. Evaluation.** One dot plot per benchmark protocol: this model highlighted against every other model reporting the same protocol, with its parent marked. Results under a different protocol are shown dimmed and cannot be selected as comparable. Author-reported real-world results appear as small sourced statements, never on a shared axis.

**F. Lineage neighbourhood.** Parents, siblings and children as a small graph. Each edge carries the one-line `delta` and opens the evolve view at that step.

**G. Lineage river (home hero).** x is time, lanes are orgs or lineages, nodes are models, edges are lineage relations. Colour encodes `actionRep` by default (switchable to class or openness), node size encodes params (log). Zoom and pan with d3-zoom, brush to select a time window, hover for a preview card, click to open the model. A play control replays the field's history: models appear in chronological order while a counter and the stream graph (see J) advance. Paradigm-shift annotations (for example the arrival of VLM-based policies, flow-matching action experts, video backbones as policies, RL post-training at scale) are short inline notes on the canvas, each sourced. A toggle reveals adjacent world models. A capability-milestone track along the bottom shows sourced "first demonstrated" claims, so progress is visible even where benchmarks don't line up.

**H. Evolve view (`/evolve/[lineage]`).** The canonical "each iteration gets better" story. Step through generations with arrow keys or a scrubber. The architecture figure morphs between generations using shared component ids: added components grow in, removed ones shrink out, changed ones pulse, using a semantic added/removed/changed palette separate from the categorical one. The training rail and data mixture morph in sync. A delta list generated by the diff engine sits beside it (new stage, chunk length change, backbone swap, new data source). Benchmark deltas on shared protocols appear as small slope charts.

**I. Progress frontier (in `/explore`, summarized on home).** Score vs date per benchmark protocol, with a state-of-the-art step line and each lineage as a connected trail. Switch x to params. A play mode animates bubbles through time, Gapminder-style. When the selected protocol has few entries, say so plainly in the caption.

**J. Design-space views (in `/explore`).** A stream graph of the share of models by `actionRep` (and other facets) per quarter, which shows convergence and shifts over time. A model × design-choice matrix (backbone family, action representation, chunking, dual-system, world-model objective, RL stage, openness) that can be sorted by date or clustered by similarity. Selecting any cell filters the river and frontier.

**K. Compare (`/compare`).** 2–4 models aligned: architecture figures normalized to the same scale, training rails aligned stage by stage, mixtures side by side, and a compact facts table. Highlight what differs using the diff engine.

**L. Concept explainers.** The interactives listed in §3, each a self-contained component usable as a popover (hovering a term anywhere) or a full page at `/c/[concept]`.

Performance: graphics are lazy-loaded per figure. If the river exceeds a few hundred nodes and SVG drops frames, move that one view to canvas and keep the rest in SVG.

---

## 9. Spotlight search

The main way around the site. It should feel like macOS Spotlight.

- **Open and close**: ⌘K / Ctrl+K, `/`, or the corner pill. Esc closes. Focus returns to where it was.
- **Look**: a floating panel centered horizontally, about a fifth of the way down, roughly 680px wide. Translucent with backdrop blur and saturation (vibrancy), soft large shadow, generous radius. A large input (around 22px) with a magnifier glyph. The panel grows smoothly as results arrive. Uses the system UI font stack so it feels native on a Mac. Respect reduced motion.
- **Results**: a top hit, then groups (models, lineages, concepts, datasets, benchmarks, orgs, commands) with small sentence-case group names. A preview pane on the right (on wide screens) for the highlighted result: architecture thumbnail, org, date, params, action representation, openness, and a sparkline of its lineage over time. Hover and arrow keys both drive the preview.
- **Query language**: free text plus facet tokens that turn into inline chips as you type, like Finder tokens, with autocomplete: `org:`, `class:`, `head:`, `backbone:`, `year:`, `after:`, `before:`, `open:weights`, `bench:`, `params:<3b`. Free text that matches a facet value suggests the chip ("flow" → `head:flow-matching`).
- **Normalization**: Greek letters and spellings (π ↔ pi, τ ↔ tau, "pi zero point five" ↔ π0.5), hyphens and spaces, version numbers, aliases.
- **Instant answers** computed deterministically from data, shown as the top hit: "params π0.5", "π0 vs GR00T N1" (offers compare), "latest wam", "who uses FAST", "open weights flow matching".
- **Commands**: compare…, evolve lineage…, jump to year…, toggle theme, copy link, copy BibTeX.
- **Keys**: ↑ ↓ move, ⏎ open, ⌘⏎ add to compare tray, ⌘C copy link of the highlighted item, Tab next group.
- **Recents**: last searches and visited models (local storage is fine on our own site).
- **Index**: MiniSearch (or similar) built and serialized at build time, loaded lazily on first open. Queries return in under 50ms. Test ranking with a fixture of 30 queries and expected top hits.

---

## 10. Visual design

Follow a two-pass design process. First write a compact design plan in `PLAN.md` (4–6 named hex colours per theme, typefaces and roles, type scale, ASCII wireframes, alignment, principles). Then review it against this brief and against the generic defaults listed below, revise anything that reads like a template, and say what you changed and why. Only then build.

My starting direction, which you may refine or challenge with reasons:

- **Mood**: a precision instrument or lab notebook for robot learning. Calm, cool, quiet chrome. The data is the only loud thing on the page.
- **Colour**: a neutral ground and one ink. Colour is reserved for data encoding, mainly the action-representation facet, using a colourblind-safe categorical palette (Okabe–Ito is a good base) tuned for both light and dark themes. A separate semantic palette for added, removed and changed in evolution views. Hatching, not colour, signals "not disclosed".
- **Type**: one variable family with a width axis, used semantically (narrow widths in dense diagram labels, wide for the `h1` model name). Tabular lining figures for every number. System UI stack inside the search palette only. KaTeX for the few equations.
- **Layout**: text column under 72 characters; figures break out wider (up to about 1200px); left-aligned; generous vertical rhythm that does the work headings would normally do.
- **Motion**: one orchestrated moment, the river drawing itself in chronological order on the first home visit of a session. All other motion responds to the user: morphs in evolve, the denoising scrubber, token flow on play, the search panel growing. Short spring transitions. With reduced motion, jump straight to end states.
- **Hero**: the river itself. Not a big-number stat block, not a gradient.
- **Dark mode**: follows system preference, with a toggle.

Avoid these defaults unless you can justify them for this subject: cream background with serif display and terracotta accent; near-black with a single acid-green or vermilion accent; broadsheet hairline layouts; grids of identical rounded cards with the same soft shadow; ALL-CAPS tracked eyebrow labels; meta strings joined with middle dots; arrows appended to link text; monospace for small data labels; gradient washes; emoji; fade-and-slide-up on every block.

Copy: plain, specific, sentence case, active voice. Captions are one sentence that says what the figure shows for this model. Empty and error states say what happened and what to do.

---

## 11. Tech stack

Proposed; change anything with a reason in `DECISIONS.md`.

- Next.js App Router with static export, TypeScript strict, pnpm. Pin dependencies to current stable releases.
- Styling with CSS custom properties as design tokens, plus CSS modules or Tailwind (your call).
- React SVG for graphics. d3 modules for scales, shapes, zoom and brushing only, never DOM manipulation. elkjs for graph layout, precomputed at build time into JSON. Motion (Framer Motion) for layout morphs and springs.
- cmdk for the palette shell; MiniSearch for the index.
- Zod for schemas; KaTeX for equations.
- Static OG images per model generated at build time.
- Vitest for schema, diff engine and search ranking; Playwright for end-to-end flows and screenshot comparison; axe for accessibility checks.
- Budgets: initial JS on home under 200KB gzipped with graphics lazy-loaded; LCP under 1.5s on desktop broadband; 60fps interactions on an M1 MacBook Air; Lighthouse 95+ for performance and accessibility on desktop.
- Deploy to Vercel or GitHub Pages with a CI workflow that runs validate, tests and build on every push.

---

## 12. Phases and acceptance criteria

**Phase 0: Plan (no app code).** Deliver `PLAN.md`: final taxonomy and facet values; refined schema; design plan with tokens, type scale and ASCII wireframes for home, model page, evolve, explore, compare and the search palette, plus the self-review against defaults; inventory of graphic components with their props; risks and open questions. Stop.

**Phase 1: Data foundation.** Schemas, validation, sources registry, datasets and benchmarks with protocols, the diff engine with tests, and eight Tier A models filled completely: RT-2, Octo, OpenVLA, π0, π0-FAST, π0.5, GR00T N1, DreamZero (this set covers bin tokens, diffusion, flow matching, compressed tokens, dual-system and a WAM). Stop.

**Phase 2: Shell, search and model page.** Layout chrome, theming, Spotlight search, and every model-page figure (A–F) working for the eight models, plus concept popovers for flow matching, FAST, action chunking and dual-system control. Stop with screenshots.

**Phase 3: Field views.** Home river with play and milestones, evolve view (start with the π lineage and the GR00T lineage), explore (frontier, stream graph, design-space matrix), compare. Stop.

**Phase 4: Scale the catalog.** Discovery pass, then subagents fill the remaining seed list to the tier targets. Produce `REVIEW.md`. Stop.

**Phase 5: Polish and ship.** Motion pass, accessibility audit, performance budgets, OG images, sitemap, `/sources` and `/changelog`, deploy, and a README section "Add a model in 5 minutes" (one data file, `pnpm validate`, done).

Done for every phase means: validate and tests green, no console errors, screenshots attached, `CLAUDE.md` updated.

**Ask me first about**: the final name and domain; whether adjacent world models appear in the river by default (default: hidden); any analytics (default: none); any deviation from "no sub-headings".

---

## 13. Anti-goals

- A grid of model cards.
- Paragraphs where a graphic would do. If a sentence can be a figure, make it a figure.
- A leaderboard that ranks results across incompatible protocols.
- False precision: numbers without sources, or rounding that hides uncertainty.
- A chatbot.
- Any page that needs a sub-heading to make sense. If it does, the figure order or the figure itself needs redesigning.
