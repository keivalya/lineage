# Physical Intelligence lineage: π0, π0-FAST, π0.5, FAST

Researched 2026-11-28. Every value in the data files was read from a source opened in this session. A script checked all 144 quotes against the downloaded source text. The only mismatches were the two "9.1% of the training mixture…" quotes, because the π0 HTML stores "9.1%" as math markup; the rendered paper text matches.

## Sources checked

| Source id | What | How it was read | Used for |
|---|---|---|---|
| `black2024pi0` | π0 paper, arXiv 2410.24164 (v1 2024-10-31; HTML is v4, 2026-01-08; arXiv comment: RSS 2025) | arXiv HTML, full text plus Fig. 4 and Fig. 13 images | Architecture, mixture, inference, Table I latency, evals, robots |
| `pi2024pi0blog` | π0 blog post | Wayback snapshot (the live pi.website returns a Vercel bot check, HTTP 429) | Date, out-of-box scores (exact numbers for Fig. 7) |
| `pertsch2025fast` | FAST paper, arXiv 2501.09747 | arXiv HTML, full text | Tokenizer, π0-FAST training, latency, evals |
| `pi2025fastblog` | FAST research page | Wayback snapshot | Date, "same backbone and training dataset", robot list |
| `pi2025pi05` | π0.5 paper, arXiv 2504.16054 | arXiv HTML, full text plus Fig. 4, 7 and 12 images | Everything for π0.5 |
| `pi2025pi05blog` | π0.5 blog post | Wayback snapshot | Date, 50-step chunk, 300M action expert, language-following percentages |
| `driess2025knowledge` | Knowledge Insulation paper, arXiv 2505.23705 | arXiv HTML, grep for timing and π0.5 | Second source for π0-FAST's ~750 ms on an RTX 4090 |
| `pi2025openpi` | github.com/Physical-Intelligence/openpi (main = 215abfb on 2026-11-28; LIBERO README history read via the GitHub API) | Raw files: README.md, examples/libero/README.md (main and c015073), convert_libero_data_to_lerobot.py, models/{gemma,pi0,pi0_config,pi0_fast,siglip,model,tokenizer}.py, training/config.py, LICENSE, LICENSE_GEMMA.txt | LIBERO numbers, image resolution, 32-dim padding, FAST+ default tokenizer, license |
| `pi2025fasthf` | huggingface.co/physical-intelligence/fast model card | Raw README plus HF API | FAST license (apache-2.0), creation date |
| `beyer2024paligemma` | PaliGemma paper, arXiv 2407.07726 | arXiv HTML | SigLIP So400m and Gemma-2B make up PaliGemma |
| `gemmateam2024gemma` | Gemma report, arXiv 2403.08295 | arXiv HTML, Table 2 | Gemma 2B parameter count |
| `alabdulmohsin2023getting` | SoViT paper, arXiv 2305.13035 | arXiv HTML, Table 1 | So400m/14 parameter count (428M) |

Also checked, not cited: openpi `examples/libero/README.md` at 7cf5f60 and 35106c9, to date when the π0 and π0-FAST LIBERO table was removed.

## Decisions

- **Source keys.** The π0.5 paper lists the org "Physical Intelligence" as its first author, so its key is `pi2025pi05` (org-short form) instead of arXiv's `intelligence2025…`. The Gemma report is `gemmateam2024gemma`, after its first author "Gemma Team". The openpi repo is `pi2025openpi`, dated to its initial commit (2025-02-04).
- **Splitting PaliGemma's parameters.** None of the PI papers gives separate counts for the vision encoder and the language model. I took them from the component papers: SigLIP So400m/14 = 428M (SoViT Table 1) and Gemma 2B = 524,550,144 + 1,981,884,416 = 2,506,434,560 (Gemma Table 2). Both are `medium` (one is taken from a related classifier, the other is a sum). `vlm` stays at the π0 paper's "3 billion", and the children (2.93B) are within tolerance.
- **Identical values across the lineage.** All three models use the same `vlm`, `vision-encoder`, `language-model` and `action-expert` values, so the diff engine shows no spurious "resized" changes. π0.5 gives no total, so its `totalParams` (3.3B) carries over π0's figure through π0.5 App. A-E ("dimensions … the same as π0") and is `medium`. π0-FAST's total is 3B (FAST App. -D, "3B parameter VLAs").
- **Component ids.** `vlm` > `vision-encoder` + `language-model`, plus `action-expert`, `action-tokenizer` and `action-detokenizer` (both `method: 'fast'`). π0-FAST has no action expert: openpi `Pi0FAST` builds only PaliGemma, and FAST §VI-E says it decodes with "the full 2B parameter language model backbone". π0.5 has an `action-tokenizer` used only in training and no detokenizer, because deployment uses the action expert.
- **`produces`.** π0: action-expert → flow-matching. π0-FAST: language-model → compressed-tokens. π0.5: action-expert → flow-matching, and language-model → compressed-tokens with a note that this happens only in training. facets.actionRep for π0.5 is flow-matching with `also: ['compressed-tokens']`, and the pretrain stage has `actionRep: 'compressed-tokens'`.
- **Tokenizer components.** `params: na()`, because DCT plus BPE has no network weights. The π0-FAST `initFrom` is FAST+ (`ref: 'fast'`), from the openpi default `physical-intelligence/fast` (`medium`; the paper does not say). For π0.5 it is undisclosed.
- **Edges.** The action expert's access to the VLM is modelled as `language-model → action-expert` carrying `kv-cache`, with notes on the attention masks: π0 uses blockwise causal attention, and the action tokens attend to image, language and state. In π0.5 the action expert attends to the prefix and the subtask but not to FAST tokens. π0's state goes to the action expert. In π0-FAST and π0.5 the state is discretized into text tokens that go to the language model.
- **π0 post-training is stored as `kind: 'post-train'`**, label "post-training". The paper names this phase and frames its recipe as pre-training plus post-training, and the brief asks for stable `post-train` ids. Strictly by the contract's definitions, per-task adaptation used for evals is `fine-tune`. See Open questions.
- **π0-FAST also gets a `post-train` stage**, because laundry folding was evaluated after task fine-tuning (FAST App. -E).
- **Mixtures.** π0 and π0-FAST each have one `open-x-embodiment` item (share 0.091) covering "OXE, Bridge v2 and DROID". The registry's `open-x-embodiment` already includes `bridge-v2` and `droid`, so listing them separately would count them twice. `pi-dataset` share = 0.909, the complement (`medium`). The π0.5 MM share = 0.024, the complement of "97.6%" (`medium`). Every other π0.5 share is undisclosed.
- **Private datasets.** `pi-dataset` takes the paper's own name ("the π dataset", Fig. 4 caption). The π0.5 sources are named after the paper's terms: `pi05-mobile-manipulator-data` (MM), `pi05-multi-environment-data` (ME), `pi05-cross-embodiment-lab-data` (CE), `pi05-high-level-subtask-data` (HL), `pi05-web-data` (WD) and `pi05-verbal-instructions` (VI). CE `includes` `pi-dataset` and `open-x-embodiment`, because the paper puts OXE inside CE and calls CE "an extended version of the dataset used by π0". So OXE is not a separate item in π0.5's mixture. HL `includes` MM, ME and CE (it annotates them). WD is `access: 'partial'` (public corpora plus an unreleased extension) and is not mapped to `web-vl-unspecified`, because the paper names the corpora. Types are `robot-teleop` for the robot sets: the papers say "demonstrations" or "data" and never say teleoperation outright. VI is `robot-autonomous`, because the learned policy executes while a person gives commands.
- **Embodiments.** I created `bimanual-ur5e`, `bimanual-arx`, `bimanual-agilex`, `mobile-trossen`, `mobile-arx`, `mobile-fibocom` and `pi05-mobile-manipulator`. "Franka" maps to the existing `franka-panda` and "Bimanual Trossen" (ViperX arms in an ALOHA layout) to `aloha`. π0.5 deploys only on two unnamed mobile platforms, so one embodiment file covers both, with the differences in its note. π0.5's embodiment list also includes the π0 robots through CE (`medium`).
- **Eval settings.** π0's out-of-box results are `in-distribution` (the tasks are in the pre-training mix). value = normalized rubric score × 100, from the blog chart, since the paper shows only bars. π0.5's unseen-home results are `zero-shot`. Real-world claims whose numbers appear only as figure bars carry no value; I did not read values off bars.
- **LIBERO.** Entered from the openpi `examples/libero/README.md`, which counts as an official PI README under the brief. π0 and π0-FAST come from commit c015073 (the table was replaced in 35106c9 on 2025-09-08); π0.5 comes from main. All are `training: 'multi-suite'`, because the openpi data comes from one combined dataset (`physical-intelligence/libero`; the conversion script "combine[s] multiple Libero datasets into one training dataset"). "Libero 10" maps to `libero/long`, a naming that FAST App. -E ("Libero-Long") confirms.
- **Lineage.** π0-FAST is a `variant` of π0: the FAST blog says "same model backbone and training dataset", and PLAN §2.3 rule 3 says a different action representation means a variant. π0.5 is the `successor` of π0, and its abstract calls it "a new model based on π0".
- **Trainable components.** None of the papers mentions freezing (FAST says "without weight freezing"), so every existing component is listed as trainable in each stage.

## Conflicts

| Fact | Stored (primary) | Other value | Where |
|---|---|---|---|
| π0 open-source share of the pre-training mix | 9.1% (text §V-A; repeated in FAST §VI-F) | Fig. 4 pie labels OXE Magic Soup 4 (weight, right pie) and 5 (size, left pie) | π0 §V-A vs Fig. 4. Medium on both shares. |
| π0 action dims | 18 (paper §V-A) | 32 in the openpi release (`pi0_config.py: action_dim`) | Medium |
| π0 robot count | 7 configurations, 9 named platforms (§V-C) | Blog: "8 distinct robots" | Embodiments are medium |
| Gemma 2B head count | not stored | Paper App. A-B: num_heads=18; openpi gemma.py: num_heads=8 | Not used |
| π0.5 control clock | single-system (§I: each inference step predicts the subtask, then the actions) | §II: "the high-level inference process still runs at a lower frequency than low-level action inference" | Medium; see Open questions |
| π0.5 horizon | 50 (App. A-E, blog "50-step (1-second)") | App. A-E also writes "H=49" | Noted |
| π0.5 VLM size | 3B (π0 paper's PaliGemma figure) | π0.5 App. A-E: "the 2B VLM", naming the Gemma part | Medium |
| π0.5 MM environments | about 100 homes (§IV-C) | 104 locations (§V-B scaling study) | Noted on the dataset |
| π0-FAST chunk length | 50 (1-second chunks at 50 Hz, §VI-A) | openpi `Pi0FASTConfig.action_horizon = 32` | Medium |
| π0.5 checkpoint | Paper model | openpi `pi05_base` is "trained with knowledge insulation" (README), so the openpi LIBERO numbers come from a later recipe | Noted on the evals and the license |
| π0 complex tasks | Not stored as a number | Text says the full recipe "perform[s] best across the board", but in Fig. 13 the scratch bar is higher than the fine-tuned one for Packing Eggs | The claim uses the caption's ">50% of the maximum score" |

## Verify

Fields marked undisclosed after checking the listed sections:

- π0: whether inference is asynchronous (App. A-D says only that chunks run open-loop). I believe PI's later real-time-chunking work describes π0 inference as synchronous, but I did not open it; check it. Also pre-training hardware, GPU-hours and batch size; all post-training compute; the amount of OXE data.
- π0-FAST: execute steps (only the DROID policy's 8 or 15 of 15 is given), async, temporal ensembling, action space, and absolute pre-training steps, GPU-hours, hardware and batch (only "5x fewer GPU hours than π0").
- π0.5: execute steps, latency, inference hardware, async, temporal ensembling, every mixture share except MM, every amount except MM's ~400 h, batch, hardware and GPU-hours for both stages, and which FAST tokenizer was used (FAST+ or one fitted to its own data).
- The 428M SigLIP count is the SoViT-400m/14 classifier (SoViT Table 1). PaliGemma's SigLIP image tower has the same shape (openpi siglip.py: width 1152, depth 27, mlp 4304), but no PI or Google paper prints its exact count. The PaliGemma vocabulary is 257,152 (openpi gemma.py) against Gemma's 256k, so the embedding is slightly larger than the Gemma report's figure.
- Whether the openpi `pi0_base` and `pi0_fast_base` checkpoints are exactly the paper models (the README says they are "pre-trained on 10k+ hours of robot data").

## Candidate milestones

Not entered, because of the cap of 3 or because they don't fit the vocabulary:

- π0: `long-horizon-multistage` (tasks of 5 to 20 minutes, §VI); `semantic-generalization` (VLM initialization improves language following, Fig. 9).
- π0-FAST: `laundry-folding` by an autoregressive VLA (Fig. 10). π0-FAST-DROID policies working zero-shot in unseen environments at three universities (FAST §VI-B, Fig. 7); there is no matching capability id, and it is a separate checkpoint.
- π0.5: `semantic-generalization` (removing web data hurts unseen-category following, Fig. 11); `cross-embodiment-control` (transfer from ME and CE data, Fig. 10).

## Evals not entered

No official PI source I checked reports SimplerEnv, RoboTwin, RoboCasa, RLBench or CALVIN numbers for these models.

| Model | Benchmark / setting | Value | Source, locator | Why not entered |
|---|---|---|---|---|
| π0 | Language following: flat, human and HL conditions vs π0-small | bars only | `black2024pi0` Fig. 9 | No numbers; cap of 6 |
| π0 | Fine-tuning on new tasks with 1 to 10 h of data vs OpenVLA, Octo, ACT, DP | bars only | `black2024pi0` Fig. 11 | No numbers |
| π0-small | Out-of-box: bussing easy 0.443, hard 0.333, shirt 0.500, grocery 0.271, toast 0 | as given | `pi2024pi0blog` chart | Baseline, not catalogued |
| π0 + FAST (single-task) | LIBERO average over 4 suites, combined dataset, 40k iterations | bars only | `pertsch2025fast` Fig. 6, Fig. 9, App. -E | No numbers; a per-task model, not π0-FAST |
| π0-FAST-DROID | Zero-shot DROID tabletop in unseen scenes | bars only | `pertsch2025fast` Fig. 9, §VI-B | Separate checkpoint |
| π0.5 | Language following, in-distribution follow rate | 86% | `pi2025pi05blog` chart; `pi2025pi05` Fig. 11 | Cap of 6 |
| π0.5 ablations | no WD: ID follow 86, ID success 82, OOD follow 80, OOD success 74. no CE: 74, 67, 67, 49. no ME: 66, 57, 33, 31 (%) | as given | `pi2025pi05blog` chart | Ablations |
| π0.5 | Real homes, per task and home (Fig. 7); scaling with locations (Fig. 8); high-level inference variants (Fig. 13, 17); recipe ablations (Fig. 10, 16) | bars only | `pi2025pi05` | No numbers |
| π0.5 + KI | LIBERO, DROID and real-world results | — | `driess2025knowledge` | Different model, outside this assignment |

## Open questions

1. **π0 stage kind.** The paper calls the phase "post-training", but it is per-task adaptation used for the evals. Should it be `fine-tune` under the contract? I chose `post-train` to match the brief and keep ids aligned with π0.5.
2. **π0.5 control.** Should π0.5 be `multi-system`? PLAN §2.3 rule 5 says one network on two clocks is multi-system, and §II says high-level inference "runs at a lower frequency". But §I says both predictions happen at each inference step, and no rate is given. I stored `single-system` at `medium`.
3. **Released checkpoints.** Should the openpi `pi05_base` (trained with knowledge insulation) and the fine-tuned π0-DROID, π0-FAST-DROID and π0.5-DROID checkpoints get their own entries? Right now the π0.5 LIBERO results hang on the paper model, with a note.
4. **Per-robot weights.** Fig. 4 gives per-robot weights (Bimanual ARX 34.2%, AgileX 16.3%, UR5e 13.7%, Bimanual Trossen 13.7%, Mobile Trossen 9.1%, Mobile Fibocom 4.4%, Bimanual UR5e 3.9%, OXE Magic Soup 4%, Franka unlabelled). They conflict with the 9.1% open-source figure in the text. Split `pi-dataset` by robot, or keep one entry?
5. **π0.5 embodiments.** Is listing the π0 robots through CE acceptable, or should π0.5 list only its deployment platform?
6. **Out-of-box values.** Is storing the π0 normalized rubric scores × 100 as `value` under metric `reported` acceptable? They are percentages of the maximum score, not success rates.
