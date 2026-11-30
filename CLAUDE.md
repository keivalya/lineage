# Lineage: working rules

Static, interactive atlas of robot foundation models (VLAs, WAMs, LBMs). The spec is `BRIEF.md`; the plan is `PLAN.md`; every judgment call goes in `DECISIONS.md`.

## Status

- Phase 0 (plan) approved. Phase 1 (data foundation) done on branch `phase-1-data`, awaiting go-ahead.
- Deploy: `.github/workflows/deploy.yml` publishes `main` to GitHub Pages, live at https://www.keivalya.com/lineage/. The base path comes from the Pages settings. To move to lineage.keivalya.com: add DNS CNAME `lineage` → `keivalya.github.io`, then `gh api -X PUT repos/keivalya/lineage/pages -f cname=lineage.keivalya.com` and re-run the deploy workflow.
- Merges to `main` go through pull requests.
- Git: commit as "Keivalya Pandya" (repo-local config) and push after every commit. Never mention AI tools anywhere.
- Stop at the end of every phase. Report what was done, screenshots (desktop 1440×900 and mobile 375×812, light and dark), and open questions. Then wait.

## Stack (pinned, see PLAN §10)

- Next.js 16.4 static export, React 19.3, TypeScript 6.0.3 strict (not 7: typescript-eslint caps at <6.1)
- Zod 4.6, CSS Modules + custom-property tokens, Roboto Flex subset
- d3 modules (scale, shape, array, zoom, brush), elkjs 0.12 at build time only, Motion 14
- cmdk 1.1 + MiniSearch 7.2, KaTeX 0.19, Satori + resvg for OG images
- Vitest 5, Playwright 1.65 + axe, pnpm 12.23, Node 24 LTS in CI

## Layout

```
data/        one file per entity: models/ methods/ datasets/ benchmarks/ orgs/ concepts/ sources/
             embodiments/ lineages/ annotations/ changelog/ + lanes.ts capabilities.ts
src/schema/  zod schemas (source of truth), inferred types, define helpers
src/lib/     derive, diff, validation rules, format, search, layout
src/components/ chrome/ search/ figures/ explainers/ primitives/ reels/ (feed)
scripts/     validate, gen (layouts, search index, per-model JSON, OG), review, fonts
reels/       explainer videos: lineage_reels/ (Manim pipeline), <id>/ (storyboard, ledger, scene), CONTRACT.md
tests/ e2e/ research-logs/ generated/ (gitignored)
```

## Commands

`pnpm validate` (add `--only id,id` to filter), `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build`, `pnpm dev`, `pnpm diff <from> <to>`. Reels: `pnpm reels check|render|final|validate|manifest|register <id>` and `cd reels && uv run pytest` (standard in `reels/CONTRACT.md`). `pnpm review [--top N] [--write]` lists the least-confident facts (REVIEW.md with --write). Planned: `pnpm gen`, `pnpm e2e`, `pnpm shots`.
pnpm 12 refuses unreviewed build scripts (`allowBuilds` in pnpm-workspace.yaml) and releases younger than its minimum age; pin versions that are a few days old.
Keep `validate` and `test` green at every commit.

## Data conventions

- `data/<kind>/<id>.ts` default-exports `defineX({...})`; file name = id; literals and helpers only.
- ids: kebab-case ASCII, unique across kinds (`pi05`, `gr00t-n1`). Display names keep Unicode (`π0.5`).
- Component and stage ids are stable across a lineage (`vlm`, `action-expert`, `pretrain`, `post-train`). Diff and morphs depend on it.
- Every fact is `Fact<T>`: use `reported(v, src(id, locator, quote?))`, `derived(v, formula, inputs)`, `undisclosed({ checked })`, `na()`, `estimated(...)` (only when a source itself estimates).
- Every source ref has a locator. Quotes ≤ 15 words. Keep `asReported` for the source's own precision.
- Numbers raw (params as a count, shares 0–1, benchmark values in protocol units). Dates `YYYY-MM-DD` or `YYYY-MM`.
- Facets `class` and `actionRep` are `{ primary, also[] }`. Derived facets (stages, openness, embodiment, inputs, planning) are never stored.
- Protocol is the comparability key for evals, together with the protocol's `conditions` (e.g. LIBERO `training`). Real-world results use `real-world/author-reported`.
- Research agents follow `research-logs/CONTRACT.md` (reserved ids, file ownership, stage kinds, component ids).
- Research: paper > tech report or blog > code, config or model card > talk > third-party. Social posts only if org-posted, never the only source for a number. Unsourced beliefs go to `VERIFY.md` and the field is `undisclosed`.

## Design tokens (PLAN §8.3)

| Token | Light | Dark |
|---|---|---|
| ground | `#F4F5F7` | `#0E1218` |
| ink | `#18202C` | `#E3E7ED` |
| muted | `#586273` | `#98A2B1` |
| rule | `#D3D8DF` | `#2A313C` |
| wash | `#E8EBEF` | `#18202A` |
| hatch | `#7C8696` | `#7A8596` |

- Action families (light fill): bins/discrete-diffusion `#0072B2`, FAST/VQ `#56B4E9`, regression `#009E73`, diffusion `#E69F00`, flow `#D55E00`, video `#CC79A7`, latent `#F0E442`. Donut mark for variants. Dark values in PLAN.
- Diff: added `#0F7B8A`, removed `#B8336A`, changed `#9A6A00`, always with + − ~ and stroke style.
- Type: Roboto Flex (self-hosted subset). h1 wdth 135 wght 620; diagram labels wdth 72–80. System UI stack only in Spotlight. Source lists show bibliographic facts and direct links, without citation counts or BibTeX.

## Never do

- A visible h2–h6, eyebrow label or section title. One h1 per page; structure comes from figure order, whitespace and one-sentence captions. Use `<section aria-label>` for screen readers.
- A hand-drawn per-model SVG. Every graphic is a shared component fed by data.
- A fact from memory, a guessed number, or a plausible fill for an undisclosed value. Undisclosed shows hatched.
- A figure, image or logo copied from a paper or company site.
- Ranking or plotting results across different protocols.
- Colour as the only encoding, colour on chrome, or the diff palette and category fills on the same mark.
- Importing elkjs, KaTeX or the search index into first-load client code.
- Runtime network calls, analytics or LLM calls.
- Middle-dot meta strings, arrows appended to links, ALL-CAPS labels, monospace data labels, card grids, gradient washes, emoji, or scroll-triggered fade-ins.
- Pushing, or changing git identity. Commit messages describe the change only.
