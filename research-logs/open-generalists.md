# Open generalists: research log

Models: `octo` (Tier A, Octo-Base 93M), `octo-small` (Tier C variant), `openvla` (Tier A, `openvla/openvla-7b`).
Researched 2026-11-28. Every value in the data files was read in this session from the source named next to it.

## Sources checked

| Source id | What | Opened | Used for |
|---|---|---|---|
| `octomodelteam2024octo` | Octo paper, arXiv 2405.12213 v2 (HTML; PDF opened to check figure numbers) | yes | Architecture, params, objective, data mixture (Table III), training compute, real-world evals, embodiments |
| `octomodels2023octocode` | GitHub `octo-models/octo` at commit 241fb35: README, LICENSE, `scripts/configs/config.py`, `scripts/configs/octo_pretrain_config.py`, `scripts/train.py`, `octo/data/oxe/oxe_dataset_mixes.py`, `octo/model/components/action_heads.py`, `octo/utils/gym_wrappers.py`, `examples/03_eval_finetuned.py`, `examples/04_eval_finetuned_on_robot.py`; releases v0.1.0 and v1.5 | yes | Release date, chunk size, inference rate and hardware, eval-time ensembling and control rate, frozen T5, steps, license |
| `octomodels2024octoproject` | Project page octo-models.github.io | yes | Zero-shot success numbers (the paper only plots them), "two initial versions" |
| `octomodels2023octobasecard` | Hugging Face card `rail-berkeley/octo-base` | yes | 7-dim actions, 4-step chunk, camera spec, license |
| (not cited) | Hugging Face cards `rail-berkeley/octo-small` and `rail-berkeley/octo-base-1.5` | yes | Same text as the octo-base card apart from size; nothing new |
| `kim2024openvla` | OpenVLA paper, arXiv 2406.09246 v3 (HTML; PDF opened to check table and figure numbers, which match) | yes | Everything on `openvla` |
| `openvla2024openvlacode` | GitHub `openvla/openvla` at commit c8f03f4: README, LICENSE, `prismatic/conf/vla.py`, `prismatic/vla/datasets/rlds/oxe/mixtures.py`, `prismatic/vla/action_tokenizer.py`, `vla-scripts/finetune.py`, `experiments/robot/bridge/run_bridgev2_eval.py`, `experiments/robot/bridge/bridgev2_utils.py`, `experiments/robot/libero/run_libero_eval.py` | yes | No action chunking, step count, control frequency, global batch size, training mixture name, Llama 2 license note |
| `openvla2024openvla7bcard` | Hugging Face card and `config.json` for `openvla/openvla-7b` | yes | Encoder names, action space, image size, license |
| `openvla2024liberospatialcard`, `openvla2024liberoobjectcard`, `openvla2024liberogoalcard`, `openvla2024libero10card` | Hugging Face cards for the four LIBERO fine-tuned checkpoints | yes | LIBERO fine-tune hardware, batch, steps |
| (not opened) | openvla.github.io (linked only), SimplerEnv paper, Prismatic VLMs paper | no | — |

BibTeX for the two papers came from `https://arxiv.org/bibtex/<id>` with the key renamed. Author lists match the arXiv metadata. Archive links were checked against the Wayback availability API; every code, card and project page has a 2025–2026 snapshot.

## Decisions

- **Octo paper source id.** The first author is "Octo Model Team", so the key is `octomodelteam2024octo`: the arXiv BibTeX prefix plus the first title word.
- **Octo figure locators.** The arXiv HTML numbers Octo's figures one lower than the PDF from the architecture figure on: the HTML shows two "Fig. 1" captions. Locators use the HTML number with the PDF number in brackets, e.g. `Fig. 4 (HTML; PDF Fig. 5)`. Tables and sections match. OpenVLA's numbering is the same in both.
- **Octo date.** `2023-12-14`, from the v0.1.0 GitHub release note ("initial release version of Octo (12/14/23)"). That is the earliest public artifact. arXiv v1 (2024-05-20) is in the note. `octo-small` gets the same date at medium confidence: the release note doesn't name sizes, and the project page says both sizes were the initial versions.
- **Which Octo.** `octo` is the original Octo-Base (`rail-berkeley/octo-base`, 93M), the model the paper describes. The repo's `main` configs are the v1.5 ones (`repeat_task_tokens=True`, GPT-3.5 rephrasings). Every value I took from config (chunk 4, window 2, 300k steps, frozen T5, 20 diffusion steps) agrees with the paper or the v1.0 model card. I did not create a separate Octo 1.5 entry.
- **Octo components.**
  - `language-encoder` (kind `language-model`): T5-base, 111M, frozen. I didn't use the `language-model` id because this is a frozen text encoder feeding task tokens, not the backbone.
  - `vision-encoder`: the shallow CNN stem with 16×16 patches. One stem per camera in the config; params undisclosed.
  - `transformer` (kind `other`): the block-wise masked ViT-B-sized backbone. The stable id table has no id for a scratch backbone.
  - `action-head`: the diffusion head; `produces: 'diffusion'`.
  - Only T5-base (111M) and the whole-model totals (93M, 27M) are reported. `totalParams` is 93M, with a note that it can't include the 111M T5 encoder.
  - `initFrom: scratch` for the three trained parts comes from the pretraining config, which loads pretrained weights only for T5-base. Confidence medium.
- **Octo mixture.** One item, `open-x-embodiment` with share 1 and 800k trajectories. The Table III sampling weights are summarized in the item note and listed in full below. I didn't create the 22 constituent dataset ids: the task allows that only when necessary, and the reserved OXE id carries the mixture.
- **Octo fine-tune stage.** Not modelled. The per-domain fine-tuning sets (~100 demos each, 50k steps, §III-C) aren't catalogued datasets. The fine-tuned real-world results are entered as evals anyway.
- **Octo inference.** The paper gives only denoising steps (20). The rest comes from the official code and README:
  - Chunk 4 (README FAQ, `action_horizon=4`).
  - The official WidowX script ensembles chunks and executes one action per query, so `executeSteps` 1 and `temporalEnsembling` true, both medium.
  - Control rate 5 Hz from `STEP_DURATION = 0.2`, medium.
  - 13 it/s on an RTX 4090 converted to about 77 ms, medium.
  - `async` false from the script comment "we evaluate with blocking control", medium.
- **Octo evals.**
  - Zero-shot values come from the project page table. The paper only plots them, in Fig. 4 (HTML).
  - Fine-tuned values come from Table I: the average, the bimanual result and the insertion result.
  - LIBERO numbers for Octo are from OpenVLA Table 12, entered as `reportedBy: 'third-party'` with `training: per-suite`. That paper doesn't say which Octo size it fine-tuned.
- **Octo lineage.** Empty. The paper names only methods as inspirations (diffusion decoding, action chunking, ViT layouts), and none of them is catalogued. RT-1-X and RT-2-X appear only as comparisons.
- **Octo embodiments.** WidowX 250, UR5, the RT-1 robot (zero-shot), Franka (CMU Baking) and ALOHA (Berkeley Bimanual). The paper says "UR5", mapped to the existing `ur5e` entry, whose aliases include UR5. I didn't create a single-arm ViperX entry for Berkeley Coke; no headline eval uses it.
- **OpenVLA components.**
  - `vlm` is Prismatic-7B (`prism-dinosiglip-224px`).
  - `vision-encoder` is a compound node holding the paper's 600M for the fused pair. Its children are `vision-encoder-dinov2` (DINOv2 ViT-L/14) and `vision-encoder-siglip` (SigLIP ViT-So400M/14), each undisclosed because no source splits the 600M.
  - `projector` (kind `other`) is undisclosed.
  - `language-model` is Llama 2 7B and `produces: 'discrete-bins'`.
  - `action-detokenizer` has params and `initFrom` as `na`.
  - No `action-tokenizer`, matching the `rt-2` entry.
  - `totalParams` is 7B as the abstract reports, noted as rounded.
- **Table 1 params not used.** Table 1's 7,188.1M trainable parameters (full FT) is for a different model. Footnote 4 says §5.3 and §5.4 use a SigLIP-only variant trained on the Octo mixture. For the same reason, the LoRA and quantization results aren't entered for `openvla`.
- **OpenVLA orgs.** Stanford, UC Berkeley, TRI and Google DeepMind: the model card's "Developed by" list. The paper's affiliation list adds Physical Intelligence and MIT. Listing them would put OpenVLA under those orgs in filters, so they stay in this log.
- **OpenVLA mixture.** `open-x-embodiment` 0.9 and `droid` 0.1, as sampling weights. DROID's 10% is stated in §3.3. The OXE share is 1 − 0.1, medium, because Table 3's other rows add up to only 84.9% (see Conflicts). The 970k trajectories go on the OXE item with a note that the total includes DROID. The registry's `open-x-embodiment` lists `droid` in `includes`, which agrees.
- **OpenVLA LIBERO stage.**
  - Kind `fine-tune`, mixture `libero-demos`.
  - LoRA r=32, one run per suite (App. E.1).
  - 8× A100 80GB and batch 128 (model cards).
  - 50K steps, medium: per suite it is 50K, 50K, 60K and 80K.
  - The LoRA'd components are listed as trainable, with a note on the objective saying the base weights aren't updated directly.
- **OpenVLA inference.**
  - Chunk 1 and executeSteps 1 (README: "OpenVLA is not trained with action chunking").
  - `denoiseSteps` and `temporalEnsembling` are `na`.
  - Latency is about 167 ms, converted from "approximately 6Hz on one NVIDIA RTX 4090" (medium).
  - `controlHz` 5 for the Bridge WidowX setup.
  - `async` true, medium. Evals use a non-blocking controller, so prediction overlaps execution; App. D.4 describes blocking control as the alternative. See Open questions.
- **OpenVLA evals.**
  - The four LIBERO suites and their average, with `training: per-suite` ("Each policy is trained independently on each of the task suites") and 1500 trials per suite.
  - Four real-world headlines: Bridge 70.6% (170 rollouts), Google robot 85.0% (60), Franka-Tabletop 67.2% (99), Franka-DROID 58.3% (30). The out-of-the-box results use setting `zero-shot`.
- **OpenVLA lineage.**
  - `rt-2` is the first parent, `inspired-by`: §3.2 follows Brohan et al. [7] (RT-2) for 256-bin action tokens, and §5.1 contrasts RT-2-X's web co-fine-tuning with OpenVLA's robot-only fine-tuning.
  - `octo` is also `inspired-by`: §3.3 reuses Octo's mixture weights. It's not `built-on`, because no weights are shared.
- **Milestones.** One per Tier A model, both `cross-embodiment-control`.

### Octo pretraining mixture (paper App. C, Table III; sampling weight per batch)

Fractal 17.0%, Kuka 17.0%, Bridge 17.0%, BC-Z 9.1%, Stanford Hydra 6.0%, Language Table 5.9%, Taco Play 3.6%, Furniture Bench 3.3%, UTAustin Mutex 3.0%, Austin Sailor 2.9%, Roboturk 2.8%, Toto 2.4%, Austin Sirius 2.3%, Berkeley Autolab UR5 1.5%, IAMLab CMU Pickup Insert 1.2%, Viola 1.2%, Berkeley Fanuc 1.0%, NYU Franka Play 0.9%, UCSD Kitchen <0.1%, Jaco Play 0.6%, Berkeley Cable Routing 0.3%, Austin Buds 0.3%, CMU Stretch 0.2%, NYU Door Opening 0.1%, DLR EDAN Shared Control 0.1%. The rows add up to about 99.8%. The raw config weights are in `octo/data/oxe/oxe_dataset_mixes.py: OXE_MAGIC_SOUP`.

### OpenVLA training mixture (paper App. A, Table 3)

Fractal 12.7%, Kuka 12.7%, Bridge 13.3%, Taco Play 3.0%, Jaco Play 0.4%, Berkeley Cable Routing 0.2%, Roboturk 2.3%, Viola 0.9%, Berkeley Autolab UR5 1.2%, Toto 2.0%, Language Table 4.4%, Stanford Hydra 4.4%, Austin Buds 0.2%, NYU Franka Play 0.8%, Furniture Bench 2.4%, UCSD Kitchen <0.1%, Austin Sailor 2.2%, Austin Sirius 1.7%, DLR EDAN <0.1%, IAMLab CMU Pickup Insert 0.9%, UTAustin Mutex 2.2%, Berkeley Fanuc 0.7%, CMU Stretch 0.2%, BC-Z 7.5%, FMB 7.1%, DobbE 1.4%, DROID 10.0% (removed for the last third of training). The raw config weights are in `prismatic/vla/datasets/rlds/oxe/mixtures.py: oxe_magic_soup_plus` and `oxe_magic_soup_plus_minus`.

## Conflicts

| Fact | Stored | Other value | Sources |
|---|---|---|---|
| Octo pretraining batch | 2048 (paper §III-D), medium | 512, the default global `dataset_kwargs.batch_size` in `octo_pretrain_config.py` (`scripts/train.py` divides it by process count, so it is global) | `octomodelteam2024octo` §III-D vs `octomodels2023octocode` |
| Octo temporal ensembling | true (official WidowX eval script), medium | App. E: "we did not find temporal ensembling of future actions to provide additional benefits beyond receding horizon control" | code vs paper |
| Octo blocking control | async false (script comment "we evaluate with blocking control"), medium | The same script's `blocking` flag defaults to False | `examples/04_eval_finetuned_on_robot.py` |
| Octo Bimanual trials | 10 (App. F-C) | Table I caption: "averaged over 20 trials" in each domain | paper |
| OpenVLA epochs and steps | 295,000 steps from the released checkpoint name, medium | The name says epoch 40; §3.4 says "Our final training run completes 27 epochs" | README vs paper |
| OpenVLA DROID schedule | Removed for the final third (paper) | `prismatic/conf/vla.py` comment: "training on a mixture including DROID for 70% of training". The second-phase mixture `oxe_magic_soup_plus_minus` also drops Language Table and raises Fractal from 0.54 to 1.0, not just DROID's weight | paper §3.3 vs code |
| OpenVLA Table 3 total | OXE share 0.9 = 1 − DROID 0.1, medium | The 26 non-DROID rows add up to 84.9%, so the table totals 94.9% | paper App. A |
| OpenVLA weights license | MIT (model card), medium | GitHub README: the models derive from Llama 2 and are "subject to the Llama Community License" | card vs README |
| OpenVLA bin count | 256 bins (paper §3.2) | `action_tokenizer.py` builds 256 bin edges, so 255 bin centers. Not stored; implementation detail | paper vs code |
| OpenVLA orgs | Model card's four | Paper affiliations add Physical Intelligence and MIT | card vs paper |

## Verify

- Octo public release on 2023-12-14. The repo and the HF models were created 2023-12-13 and the v0.1.0 note says 12/14/23, but neither proves public visibility that day.
- Which Octo size produced Fig. 4 (HTML) and Table I. The paper says only "Octo"; §III-D describes fine-tuning the ViT-B.
- Whether the paper's numbers come from the v1.0 or v1.5 checkpoints. v1.5 was tagged 2024-05-24, four days after arXiv v1.
- Octo WidowX control rate of 5 Hz, from code only (`STEP_DURATION = 0.2`).
- Per-component parameter counts for Octo's transformer, CNN stems and diffusion head. They could be counted from the checkpoint, but that would be our own computation.
- Separate SigLIP and DINOv2 parameter counts, and the projector size, for OpenVLA. The paper gives only the 600M fused total.
- OpenVLA's 295k pretraining steps, which rest only on a checkpoint file name.
- OpenVLA's Google robot control rate, which isn't stated.
- `ur5e` for Octo's "UR5": the robots differ, though the registry entry aliases them.
- Project page source date set to 2024-01, the earliest Wayback capture (2024-01-02); the page itself is undated.

## Candidate milestones

- `novel-object-generalization`: Octo-Small reached 80% on novel-object WidowX tasks zero-shot (Table VII), but that's the Small model. OpenVLA's Google robot OOD tasks use unseen objects (App. B.2.1), but RT-2 shows this earlier in the catalog.
- `semantic-generalization`: OpenVLA's "Move Coke Can to Taylor Swift" task (App. B.2.1). RT-2-X does better on semantic generalization (Fig. 3), so it's not a good showcase.
- `bimanual-dexterity`: Octo fine-tuned to ALOHA marker uncapping at 80% (Table I). That's after fine-tuning a new head, so I left it out.
- Not in the vocabulary: fine-tuning a pretrained generalist policy to new observation and action spaces (Octo §IV-B); LoRA fine-tuning and 4-bit inference on consumer GPUs (OpenVLA §5.3–5.4, though measured on the SigLIP-only variant).

## Evals not entered

Neither paper reports SimplerEnv, RoboTwin, RoboCasa, RLBench or CALVIN numbers. The only sim results are LIBERO, which are entered.

| Model | Protocol or setup | Value | Source | Locator | Why not entered |
|---|---|---|---|---|---|
| octo | Zero-shot multi-robot average vs RT-1-X | +29% relative | `octomodelteam2024octo` | §IV-A | Relative claim; the per-robot values are entered |
| octo | WidowX, goal-image vs language conditioning | +25% | `octomodelteam2024octo` | §IV-A | Relative claim |
| octo | Fine-tuning: CMU Baking / Stanford Coffee / Berkeley Pick-Up / Berkeley Coke (≈100 demos, 20 trials) | 50% / 75% / 60% / 100% | `octomodelteam2024octo` | Table I | Six-result cap; the average is entered |
| octo-small | WidowX ablations: Octo-Small 83%; RT-X mix 60%; Bridge-only 43%; discretized 18%; MSE 35%; ResNet-50 70% (40 trials) | as listed | `octomodelteam2024octo` | Table II, Table VI | Ablations on Octo-Small; Tier C |
| octo-small | WidowX zero-shot: in-distribution 85%, novel objects 80%, novel environment 40%, novel skill 5% (20 trials each) | as listed | `octomodelteam2024octo` | Table VII | Octo-Small; Tier C |
| octo | Scaling: Tiny, Small and Base on UR5 and WidowX | figure only | `octomodelteam2024octo` | Fig. 5 (HTML; PDF Fig. 6) | No numbers in the text |
| octo | OpenVLA's out-of-the-box runs: Bridge 20.0% (170), Google robot 26.7% (60) | 20.0 / 26.7 | `kim2024openvla` | Table 4, Table 6 | Third-party real-world; Octo's own headline results are entered |
| octo | OpenVLA's fine-tuned runs: Franka-Tabletop 43.4% (99), Franka-DROID 38.3% (30) | 43.4 / 38.3 | `kim2024openvla` | Table 7 | Third-party real-world |
| openvla | Parameter-efficient fine-tuning, Franka-Tabletop subset (33 rollouts): full FT 69.7, last layer 30.3, frozen vision 47.0, sandwich 62.1, LoRA r=32 68.2, r=64 68.2 | as listed | `kim2024openvla` | Table 1, Table 8 | SigLIP-only variant (footnote 4) |
| openvla | Quantized inference, 8 Bridge tasks (80 rollouts): bf16 71.3, int8 58.1, int4 71.9; blocking control 70.0 / 74.4 / 68.8 | as listed | `kim2024openvla` | Table 2, Table 5, Table 11 | §5.4 uses the SigLIP-only variant (footnote 4); Table 11 is an ablation |
| openvla | Ablations on 8 Bridge tasks: OpenVLA 76.3, OpenVLA-Bridge 45.6, OpenVLA-Bridge-SigLIP 40.6 | as listed | `kim2024openvla` | Table 9 | Ablation |
| openvla | Fine-tuned vs frozen vision encoder | per task | `kim2024openvla` | Table 10 | Ablation; the paper says it isn't comparable to the other Bridge evals |
| openvla | RT-2-X margin across 29 tasks | +16.5% absolute | `kim2024openvla` | Abstract, §1 | Derived from the two entered results |
| openvla | Franka fine-tuning baselines: Diffusion Policy 48.5 / 35.0, DP (matched) 43.4 / 26.7, OpenVLA (scratch) 43.4 / 21.7 | as listed | `kim2024openvla` | Table 7 | Other models |
| openvla | LIBERO Diffusion Policy from scratch: 78.3 / 92.5 / 68.3 / 50.5, average 72.4 | as listed | `kim2024openvla` | Table 12 | Not a catalogued model |

## Open questions

- Should `async` cover controller-level overlap from non-blocking control (OpenVLA true), or only chunk-level asynchronous inference? If only the latter, OpenVLA should be `false`, and the two entries would then be consistent.
- Should Octo 1.5 (`octo-base-1.5`, May 2024) and the early `openvla-v01-7b` (SigLIP + Vicuña, Octo mixture, used for §5.3–5.4) get their own variant entries? The OpenVLA LoRA and quantization results belong to the latter.
- Should the OXE mixtures be split into constituent datasets? That would need about 25 new dataset ids (Kuka, BC-Z, Language Table, FMB, DobbE, …) but would let the mixture diff compare Octo and OpenVLA weights directly.
- A single-arm Trossen ViperX embodiment would cover Octo's Berkeley Coke result and other ViperX-based models.
- OpenVLA's LIBERO numbers for Octo don't say which size was fine-tuned. They're attached to `octo` with a note.
