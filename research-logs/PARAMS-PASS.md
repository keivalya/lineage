# Parameters, chunk, control rate and weights pass (2026-11-28)

Goal: every model whose weights, code, model card or paper states it shows **parameters**, **chunk length**, **control rate** and a **weights link**. This pass adds those four facts and the code and weights links; it does not reclassify models or rewrite summaries.

Read `research-logs/CONTRACT.md` first. Every rule there still holds: no value from memory, every reported fact has `src(id, locator, quote?)`, and quotes are 15 words or fewer.

## Where to look, in order

1. The paper (arXiv HTML gives section and table locators).
2. The official model card on Hugging Face. Its parameter count, in the safetensors metadata, is exact for the released checkpoint:
   `curl -s "https://huggingface.co/api/models/<org>/<repo>?expand[]=safetensors"` → `safetensors.total`.
   - Locator: `safetensors metadata: total`.
   - The source is a `model-card` source for that repository.
3. Official code and configs (`gh api repos/<o>/<r>/contents/<path>`, or raw.githubusercontent.com).
   - Chunk length: keys like `action_horizon`, `chunk_size`, `num_action_chunks`, `action_dim × horizon`.
   - Control rate: keys like `control_freq`, `fps`, `hz`, or the eval loop's sleep or step period.
   - Locator: `path/to/file: key`.
4. The official project page or blog.

If the paper and the released checkpoint disagree (for example, the paper says "7B" and the checkpoint holds 7.54B), store the paper's value with `asReported`. Put the checkpoint count in `note` and set `confidence: 'medium'`.

## Field rules

- **Parameters:** `architecture.totalParams`.
  - Tier C models have no component graph. Give them `architecture: { components: [], edges: [], systems: [], totalParams: … }`.
  - Leave every other field alone.
  - A system that has no trainable model of its own (an agent calling an external LLM, such as Code as Policies) gets `na({ note: '…' })`.
- **Chunk:** `inference.chunk` is the number of actions per prediction. Add `inference.executeSteps` when the code or paper gives it.
- **Control rate:**
  - `inference.controlHz` is the rate at which actions reach the robot in the reported setup.
  - A dataset's fps or a sim step rate counts only when the code or paper ties it to execution. Otherwise record it with `confidence: 'medium'` and a note saying what the number is.
  - When rates differ by robot, use the main setup and note the others.
- **Weights:**
  - `links.weights` is the official Hugging Face repository URL of the checkpoint this entry describes. If several sizes exist, use the one that matches the entry and list the others in your log.
  - `links.code` is the official repository.
  - `links.license` is `reported('<SPDX or name>', src(…, 'LICENSE' or 'model card: license'))`.
- **Closed models** (Gemini Robotics, Helix and similar): add only what the paper or official post states, and leave weights empty. Don't mark anything as undisclosed just to fill a gap.
- Add the sources you cite (`data/sources/<bibtexkey>.ts`, with kinds `paper`, `model-card`, `code` or `blog`). Before creating one, check whether it exists (`ls data/sources | grep …`) and reuse it if so.

## Format for a tier C model

```ts
architecture: {
  components: [],
  edges: [],
  systems: [],
  totalParams: reported(2.25e9, src('smolvla2025card', 'safetensors metadata: total'), { asReported: '2.25B' }),
},
inference: {
  chunk: reported(50, src('cadene2025smolvla', 'configs/policy.yaml: chunk_size', 'chunk_size: 50')),
  controlHz: reported(30, src('cadene2025smolvla', '§4.1', 'running at 30 Hz')),
},
links: {
  paper: '…',
  code: 'https://github.com/…',
  weights: 'https://huggingface.co/…',
  license: reported('Apache-2.0', src('…', 'model card: license')),
},
```

## Ownership and done

- Edit only the model files in your list. You may also create new source files and `research-logs/params-<group>.md`. Never edit another model, `src/`, `tests/` or shared registries, and don't commit.
- If you find an existing fact that a source contradicts, report it; don't change it.
- **Done when:**
  - `pnpm validate --only <your model ids>,<your new source ids>` shows 0 errors;
  - `pnpm exec tsc --noEmit` passes;
  - your log has one row per model: model, params (value and source), chunk, control rate, weights URL, and anything not found.
