# Decisions

One line per judgment call. Newest at the bottom. Format: date | decision | reason.

| Date | Decision | Reason |
|---|---|---|
| 2026-11-28 | Save the brief verbatim as `BRIEF.md` | Later phases and fresh sessions need the full spec, not a summary |
| 2026-11-28 | One git branch per phase (`phase-0-plan`, …); commit locally, never push without asking | Each phase ends with a review gate; a branch per phase makes that gate a merge |
| 2026-11-28 | Taxonomy: add actionRep `discrete-diffusion` | Masked/discrete diffusion over action tokens appears in 2025–26 papers and is neither binned AR nor continuous diffusion |
| 2026-11-28 | Taxonomy: add `wamPattern` facet (aux-video-objective, predictive-features, joint-generation, video-plan-idm) with `actionEncoding` and `planSpace` details | The brief's four WAM sub-patterns need to be filterable; Action Images, Cosmos Policy, mimic-video and VPP 2 need the details |
| 2026-11-28 | Taxonomy: control `multi-system` replaces `dual-system`; rates live in `architecture.systems`; "dual-system" stays as a label and search alias | Helix 02 (per the scan) runs three systems at three rates |
| 2026-11-28 | Taxonomy: add facets `memory`, `planning`, `inputs`, `adjacentRole`; reasoning `visual-subgoal`; input modalities `force` and `metadata`; backbone family `unified-multimodal` | Each covers a pattern found in the scan (MEM, τ0-WM, Helix 02, π0.7, WorldVLA-style backbones, evaluator vs data-generator world models) |
| 2026-11-28 | `class` and `actionRep` stored as `{ primary, also[] }` | Models straddle categories (π0.5 trains FAST tokens then deploys flow matching); colour needs one value, filters need all |
| 2026-11-28 | Deterministic class rules (PLAN §2.3) | Two researchers should classify the same model the same way |
| 2026-11-28 | One model entry per released variant when action head or size class differs | RDT2 ships VQ, flow-matching and one-step variants |
| 2026-11-28 | Derive facets that can be computed (stages, openness, embodiment, inputs, planning) instead of storing them | Stored copies drift from the underlying data |
| 2026-11-28 | `SourceRef.locator` is required; optional `quote` ≤ 15 words | The research protocol requires locators; quotes make REVIEW.md checks fast |
| 2026-11-28 | Facts gain `asReported`, `qualifier`, `inputs`, `confidence` | Preserve the source's precision ("~3B"), render ≈/≥/≤, explain derived values, rank facts for REVIEW.md |
| 2026-11-28 | Methods (FAST, Recap, RTC, KI, SimpleVLA-RL, …) are their own entity; pages at `/c/[id]` | They attach to many models and need their own entries; they share the explainer machinery with concepts |
| 2026-11-28 | Add `/d/[id]` dataset pages; benchmarks, orgs and lineages resolve to explore, river and evolve URL states | Search groups need a destination for every result; this adds one route instead of three |
| 2026-11-28 | Real-world results stored as evals on benchmark `real-world`, protocol `author-reported`, `comparable: false` | Keeps one eval shape; the protocol flag keeps them off shared axes |
| 2026-11-28 | Milestone track shows the earliest sourced claim per capability "in this catalog" | Avoids asserting a global "first" that no single source can prove |
| 2026-11-28 | Captions generated from data with per-model overrides | Consistent, sourced captions across 80+ pages |
| 2026-11-28 | Data files in TypeScript (`defineModel`) with four helpers, validated by Zod | Autocomplete while writing, hard validation at build, far less boilerplate than JSON facts |
| 2026-11-28 | TypeScript 6.0.3, not 7.0.2 | typescript-eslint 8.74 peer range is `<6.1.0` |
| 2026-11-28 | CSS Modules plus custom-property tokens, no Tailwind | SVG-heavy, token-driven design; utilities add little to SVG and clutter markup |
| 2026-11-28 | Roboto Flex, self-hosted and subset (wght 300–750, wdth 62–151, GRAD −50–0, opsz 8–144) | Only Google Fonts family with a wide width range and Greek (π, τ); default figures are tabular lining; GRAD fixes dark-mode weight without reflow |
| 2026-11-28 | Seven Okabe–Ito hues for action families; donut marks for rare variants | Nine hues measured ΔE_OK 3–5 under simulated CVD; seven measure ≥ 5.7 |
| 2026-11-28 | Dataset types on an ink lightness ramp ordered by closeness to the target robot | Pastel tints measured ΔE_OK 0.4–3.0; a ramp is CVD-safe and keeps colour for action families |
| 2026-11-28 | Diff palette teal / raspberry / ochre with + − ~ glyphs and solid/dashed/double strokes; category fills go neutral in evolve and compare | Green/red fails CVD; separating the palettes avoids two meanings on one mark |
| 2026-11-28 | Figures render as static SVG at build and hydrate per figure on visibility | LCP and the 200KB home budget with a graphics-heavy site |
| 2026-11-28 | elkjs at build time only: RIGHT and DOWN layouts per model, a union layout per lineage | elkjs is large; union layouts keep shared ids fixed during morphs; DOWN layouts serve mobile |
| 2026-11-28 | OG images via Satori plus resvg in a build script, not Next metadata routes | Fewer static-export edge cases; Satori needs a static font instance, generated by the font script |
| 2026-11-28 | Mobile river transposes (time runs down) | Lanes fit across 375px; page scroll becomes time scroll; no horizontal page scroll |
| 2026-11-28 | Wordmark returns to the last river state; no separate ← glyph | Avoids arrow glyphs as links; keeps chrome to wordmark, search pill and theme toggle |
| 2026-11-28 | Home h1 is the one-line sentence; the wordmark is a link | Exactly one visible heading per page |
| 2026-11-28 | `/explore` is one vertical sequence of figures with shared filter chips | Matches the model page grammar; no tabs or section titles needed |
| 2026-11-28 | Node 24 LTS in CI via `.nvmrc`; pnpm 12.23.0 | Local Node 25.8 lacks corepack; 24 has the widest tool support |
| 2026-11-28 | Name stays "Lineage"; deploy to GitHub Pages at lineage.keivalya.com (root) with keivalya.com/lineage as the second address; `NEXT_PUBLIC_BASE_PATH` builds a sub-path copy if GitHub's redirect isn't enough | Owner's decision; one build serves the subdomain, the env var covers the sub-path case |
| 2026-11-28 | Commits authored as "Keivalya Pandya" (repo-local git config), pushed after every commit | Owner's instruction |
| 2026-11-28 | Dataset pages at `/d/[id]` confirmed | Owner approved |
| 2026-11-28 | ESLint 9.39.5, not 10 | eslint-config-next 16's React, import and a11y plugins declare peer eslint ≤ 9 |
| 2026-11-28 | pnpm 12: `allowBuilds: { esbuild: true }`; keep pnpm's default minimum release age (no exclusions) | pnpm 12 blocks unreviewed build scripts and day-old releases; pinning versions older than the cutoff (eslint 9.39.5) avoids exceptions |
| 2026-11-28 | Protocols declare comparability `conditions` (e.g. LIBERO `training`: per-suite \| multi-suite \| not-stated); evals must state each | Per-suite vs multi-suite training, demo budgets and task subsets change comparability without changing the benchmark |
| 2026-11-28 | Alias collisions: error within one entity kind, warning across kinds | "LIBERO" the benchmark and a LIBERO dataset can share a name; two models can't |
| 2026-11-28 | Lane resolution: explicit → lineage lane → hidden class lanes → lead org (first listed) → class lane → fallback lane | A co-author's org must not move a model; adjacent world models stay hidden even from big labs |
| 2026-11-28 | Empty `reasoning` or `memory` arrays mean "none" | Avoids a "none" value that could coexist with real values |
| 2026-11-28 | Reported numeric facts need a locator; quotes optional but requested from research agents | Locators are the brief's rule; quotes make REVIEW.md checks one click |
| 2026-11-28 | No JSON Schema export for now | Data files are TypeScript, so the editor already gets types and autocomplete; revisit if JSON data appears |
| 2026-11-28 | Stage kinds defined in research-logs/CONTRACT.md: the first and largest policy-training phase is `pretrain` even when it starts from a pretrained VLM, with the paper's own name in `label` | RT-2's "co-fine-tuning" and π0's "pre-training" must line up in the rail and the diff |
| 2026-11-28 | A component listed in neither `trainable` nor `frozen` means "not stated by the source"; the training rail draws it with a hatched outline | RT-2 does not say whether ViT-22B was frozen; three states (trained, frozen, unknown) avoid a guess |
| 2026-11-28 | Derived-value sum check runs only on plain sums (no spaced minus, /, *, ×, ÷ in the formula) | "1 − robot share" is a difference and must not be checked as a sum |
| 2026-11-28 | GitHub Pages via an Actions workflow from `main`; the base path comes from `actions/configure-pages`, so the same workflow builds for `/lineage` now and for the domain root once lineage.keivalya.com is the custom domain | Works today at www.keivalya.com/lineage; switching to the subdomain needs only DNS plus one settings change |
| 2026-11-28 | Custom domain lineage.keivalya.com is not set until its DNS CNAME exists | Setting it early would redirect the working URL to a host that doesn't resolve |
| 2026-11-28 | π0's second stage stays `post-train`, as the π0 paper names it | Matches the paper and lines up with π0.5's post-training stage in the evolve view |
| 2026-11-28 | π0.5 stays `single-system` for now (open question) | The paper's §I and §II disagree on whether subtask inference runs at a lower rate, and it gives no rates |
| 2026-11-28 | Evals measured on a released checkpoint that differs from the paper model carry `variant` naming the checkpoint (e.g. openpi `pi05_libero` from the knowledge-insulation `pi05_base`) | Keeps the numbers without attributing them to the wrong training recipe; a `pi05-ki` entry comes in Phase 4 |
| 2026-11-28 | Web data that reaches a model only through its VLM's own pretraining is a note on the `vlm` component, not a mixture item | GR00T N1 lists no web data in its mixture table |
| 2026-11-28 | One `dreamzero` entry covers both released checkpoints (AgiBot, DROID) as two pretrain stages | Same architecture and action head; the size class doesn't differ |
| 2026-11-28 | Known limitation: diff treats datasets folded into a parent dataset (`includes`) as dropped | Fix in Phase 3, when diff gains a catalog-aware mode |
| 2026-11-28 | Compute one union architecture layout for each lineage at build time | Shared component ids keep the same coordinates as the generation changes; added, changed and removed states use the diff palette |
| 2026-11-28 | Frontier results share protocol, metric, setting and condition values before they share an axis | A common benchmark name alone does not make two reported scores comparable |
| 2026-11-28 | Comparison diagrams use the largest selected layout as a shared view box | Component sizes stay comparable across models with different architecture widths |
| 2026-11-28 | Replace the home river with a rotatable 3D lineage graph and a chronological text index | The owner wants a denser view of robot model evolution and its documented LLM, VLM and video ancestors; multiple parents remain visible and every edge links to a source |
| 2026-11-28 | State the current catalog count rather than claiming complete coverage | The existing 11 robot-model entries are a starting set; a source-reviewed discovery pass will add documented variants and ancestors |
| 2026-11-28 | Promote upstream LLMs, VLMs, vision encoders and video models to first-class `data/foundations/` records | Replaces fragile string-synthesized foundation IDs, preserves release dates and orgs, and models foundation-to-foundation ancestry with primary sources |
| 2026-11-28 | Priority-ordered 2D screen-space label placement (`src/lib/tree/labels.ts`) with rAF-throttled camera drag in `LineageTree` | Prevents label pileups at catalog scale (44+ models, 35+ foundations) with zero visible overlaps and sub-millisecond per-frame layout |
| 2026-11-28 | Upgrade `LineageTree` to a living 3D luminous timeline tree with organic Bezier branches, 3D chronological rings, and full transitive ancestor/descendant tracing | Makes multi-parent and cross-paradigm (`inspired-by`, `backbone`, `successor`) correlations readable as a chronological 3D branching tree |
| 2026-11-28 | Keep the site dark-mode-only and remove `ThemeToggle` | Matches the luminous 3D tree aesthetic and eliminates light/dark chrome complexity |
| 2026-11-28 | Redraw the lineage tree as a 2D timeline of light: time runs left to right, foundation models braid into a trunk, each robot lineage peels off as a fibrous branch; canvas with additive blending and downsampled bloom for the light, an SVG overlay for labels, keyboard focus and hit targets | Owner's visual reference (branching filaments of light); hundreds of glowing strands need canvas, while text and interaction stay crisp and accessible in SVG |
| 2026-11-28 | Tree time axis blends linear time with the smoothed density of releases (42/58); year labels mark true positions | 2024–2026 hold most models; equal spacing crushed them into a vertical tangle |
| 2026-11-28 | Each model gets one bright parent fibre (its family parent, else its foundation backbone); other relations stay faint until a node is hovered or selected, which lights its full ancestry and descent | Keeps the picture a tree rather than a web while every sourced relation remains visible on demand |
| 2026-11-28 | Render the home tree as a WebGL scene (three.js, loaded after first paint): lineages radiate around the trunk at golden-ratio angles, fibres twist in a shader with light pulses moving toward the present, bloom plus vignette and grain, a slow opening dolly once per session; the 2D canvas renderer remains as the no-WebGL fallback | Owner asked for a more cinematic, three-dimensional and dynamic tree; the scene chunk (138 KB gzipped) stays out of first-load JS (186 KB on home) |
| 2026-11-28 | The camera holds still while a model is hovered, and drift settles quickly after any interaction | Pointer parallax and drift otherwise move the target under the cursor |
| 2026-11-28 | mini-VLA is classed as a generalist policy (all encoders trained from scratch), pico-WAM as a world action model built on it | Follows the class rules in PLAN §2.3; names stay as published |
