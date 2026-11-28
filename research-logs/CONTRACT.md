# Research contract

Every research agent follows this. It sits on top of BRIEF.md §6 (research protocol) and PLAN.md §2–3 (taxonomy and schema).

## Read first

1. `BRIEF.md` §3 (taxonomy) and §6 (research protocol)
2. `PLAN.md` §2 (taxonomy and classification rules) and §3 (data model)
3. `src/schema/model.ts`, `src/schema/registries.ts`, `src/schema/define.ts`. These define the schema; TypeScript and Zod enforce it.
4. `tests/fixtures/example-catalog.ts`: a complete Tier A model. Copy its shape. Every value in it is fake.
5. `CLAUDE.md` data conventions.

## Hard rules

- **Never fill a field from memory.** Every value must come from a source you opened in this session. If you believe something but can't find it, mark the field `undisclosed({ checked: [...] })` and add it to the Verify section of your log.
- **Every reported fact needs `src(id, locator)`.** Locators: `§3.2`, `Table 4`, `Fig. 2`, `App. B`, `README`, `config.json: action_horizon`. Add a verbatim quote of 15 words or fewer for every number when you can: `src('black2024pi0', '§IV-A', '…')`.
- **Source priority:** paper (arXiv or venue) > official tech report or blog > official code, config or model card > official talk > reputable third-party analysis. Social posts count only if the org posted them, and never as the only source for a number.
- **Conflicts:** store the primary-source value, put the other in `note`, set `confidence: 'medium'`, and record it in your log.
- **`asReported`** keeps the source's wording for numbers ("3.3B", "~300M").
- **`derived`** is only for values you compute from other facts in the same file (with formula and input paths). **`estimated`** is only for estimates a source itself makes.
- **`confidence`:** omit when a number is read directly from a table or sentence. Use `'medium'` when you had to interpret, add up or reconcile; use `'low'` when it's shaky.
- **Don't write captions.** They're generated.

## Files you may create

| Owner | Files |
|---|---|
| Model agents | `data/models/<id>.ts`, `data/sources/<id>.ts`, `data/methods/<id>.ts` for methods named in your brief. Also new `data/datasets/<id>.ts` for datasets that are **not** on the reserved list below (typically org-internal data with `access: 'private'`), new `data/embodiments/<id>.ts`, new `data/orgs/<id>.ts`, and `research-logs/<lineage>.md`. |
| Registry agent | Every reserved dataset and benchmark below, their sources, and `research-logs/registries.md`. |

**Before creating any file, check whether it exists** (`ls data/<kind>/`). Never edit or overwrite a file you didn't create, and don't touch `src/`, `scripts/`, `tests/`, `data/lanes.ts`, `data/capabilities.ts` or other agents' files. Don't commit.

## Reserved ids (registry agent creates these; everyone may reference them)

Datasets: `open-x-embodiment`, `droid`, `bridge-v2`, `rt-1-robot-data`, `libero-demos`, `agibot-world`, `ego4d`, `web-vl-unspecified`, `web-video-unspecified`, `human-video-unspecified`.

The three `-unspecified` entries stand for web or human-video data a paper describes without naming the corpus.

Benchmarks and protocols:

| Benchmark | Protocol ids | Metric id | Notes for model agents |
|---|---|---|---|
| `libero` | `libero/spatial`, `libero/object`, `libero/goal`, `libero/long`, `libero/avg-4-suites`, `libero/90` | `success-rate` (%) | setting `fine-tuned`; condition `training`: `per-suite` \| `multi-suite` \| `not-stated` |
| `calvin` | `calvin/abc-d`, `calvin/abcd-d`, `calvin/d-d` | `avg-len` (tasks, 0–5) | |
| `simplerenv` | `simplerenv/google-vm`, `simplerenv/google-va`, `simplerenv/widowx-vm` | `success-rate` | conditions defined by the registry agent; **model agents put SimplerEnv numbers in their log only** |
| `robotwin-2` | `robotwin-2/clean`, `robotwin-2/randomized` | `success-rate` | conditions defined by the registry agent; model agents put numbers in their log only |
| `robocasa` | defined by the registry agent | `success-rate` | model agents put numbers in their log only |
| `rlbench` | defined by the registry agent | `success-rate` | model agents put numbers in their log only |
| `real-world` | `real-world/author-reported` | `reported` (%, 0–100) | `comparable: false`. Set `claim` to one plain sentence; set `value` only when it's a percentage |

## Model ids and owners

| Agent | Model ids |
|---|---|
| Google | `rt-1` (Tier C), `rt-2` (Tier A: the RT-2-PaLI-X 55B flagship), `rt-2-palm-e` (Tier C variant) |
| Open generalists | `octo` (Tier A: Octo-Base), `octo-small` (Tier C variant), `openvla` (Tier A) |
| Physical Intelligence | `pi0`, `pi0-fast`, `pi05` (all Tier A); method `fast` |
| NVIDIA | `gr00t-n1` (Tier A), `dreamzero` (Tier A) |

You may reference any of these ids in `lineage`, even if another agent is still writing that file.

## Conventions

- **Source ids are stable reference identifiers:** `<firstauthorlastname><year><firstword>`, lowercase ASCII, e.g. `brohan2023rt2`, `kim2024openvla`, `black2024pi0`. Org-authored pages use `<orgshort><year><slug>`, e.g. `pi2024pi0blog`. Do not store BibTeX entries or citation/popularity counts. Verify paper metadata against the primary paper page. List every author; no "et al.". Set `accessed` to today's date (run `date`). Give blogs an `archive` link (`https://web.archive.org/web/2026/<url>`) when one exists.
- **Component ids are stable across a lineage:**

  | Id | Use for |
  |---|---|
  | `vlm` | Compound parent for the pretrained VLM |
  | `vision-encoder`, `language-model`, `text-tokenizer` | Children of `vlm` when the paper splits them |
  | `action-expert` | Separate transformer weights that produce actions |
  | `action-head` | A small head on a backbone |
  | `action-tokenizer`, `action-detokenizer` | Tokenizing or decoding actions |
  | `proprio-encoder` | Proprioception input |
  | `video-backbone`, `video-decoder` | Video models |

  - Put `produces: '<actionRep>'` on the component that emits actions; for token VLAs that's the language model.
  - Params go on leaves. A compound node's params must equal the sum of its children, or be derived from them.
- **Stage kinds:**
  - `pretrain`: the first and largest phase that produces this model's general policy, even when it starts from a pretrained VLM. Keep the paper's own name in `label`, e.g. "co-fine-tuning".
  - `mid-train`: an intermediate phase the paper names or that changes data or objective.
  - `post-train`: a further phase on higher-quality or task data that's part of the released model.
  - `fine-tune`: downstream adaptation used for reported evals.
  - `rl`, `distill`.

  Stage ids repeat the kind (`pretrain`, `post-train`, …), so lineages line up.
- **Mixtures:** `share` is a 0–1 fraction. Say in `note` whether it's a sampling weight or a data fraction. `amount` carries the unit as reported.
- **Inference fields:**

  | Field | Meaning |
  |---|---|
  | `controlHz` | Rate at which actions reach the robot |
  | `chunk` | Actions per prediction |
  | `executeSteps` | Actions executed before the next prediction |
  | `denoiseSteps` | Use `na()` for models that don't denoise |
  | `latencyMs`, `hardware` | Measured inference time and the GPU used for it |
  | `async` | Whether prediction overlaps execution |
  | `temporalEnsembling` | Whether overlapping chunks are averaged |
  | `planning` | `na()` if the model doesn't plan at test time |

  All of these are per the released model's reported setup. When it differs per robot, use the main setup and note the rest.
- **Evals:** enter LIBERO, CALVIN and real-world results directly. Enter only the headline real-world results, at most 6 per model, each with a `claim`. Put SimplerEnv, RoboTwin, RoboCasa, RLBench and other sim numbers in your log as a table (protocol details, value, source, locator) for later entry.
- **Milestones:** use only ids in `data/capabilities.ts`, at most 3 per model, phrased as what was demonstrated, never "first". Put other candidate capabilities in your log.
- **Lineage:** relation `successor`, `variant`, `built-on`, `distilled-from`, `fork` or `inspired-by`, with a one-sentence `delta`. Give a source when the relation comes from the paper. Set the model's own `delta` to match its main parent.
- **Text:** `summary` and `delta` are one plain sentence of 30 words or fewer: specific, active voice, no hype.

## Done means

1. `pnpm validate --only <your ids, comma-separated>` shows 0 errors for your files. Warnings are fine but read them.
2. `pnpm exec tsc --noEmit` passes.
3. `research-logs/<lineage>.md` has these sections: Sources checked, Decisions, Conflicts, Verify, Candidate milestones, Evals not entered, Open questions.
4. Your final message lists the files you created, every fact you marked `confidence: 'low'` or `'medium'`, and anything you couldn't find.
