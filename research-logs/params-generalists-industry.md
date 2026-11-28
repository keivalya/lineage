# Parameters, chunk, control rate and weights: generalists and industry (2026-11-28)

Pass brief: `research-logs/PARAMS-PASS.md`. Every value below comes from a source opened on 2026-11-28 (arXiv PDF, Hugging Face API and model card, GitHub API, or the official blog). Nothing was filled from memory.

Models: `act`, `diffusion-policy`, `vima`, `gato`, `rdt-1b`, `rdt2-fm`, `rdt2-vq`, `gr-1`, `gr-2`, `gr-3`, `gr-rl`, `helix`, `helix-02`, `xiaomi-robotics-0`, `dm0`, `lingbot-vla`, `twinbrainvla`.

## Results

Confidence is blank when the number is read directly from a sentence, table or config. "—" means no official source gives it.

| Model | Params (source, confidence) | Chunk (source, confidence) | Control rate (source, confidence) | Weights | Code / license |
|---|---|---|---|---|---|
| act | ~80M (paper §IV-C) | 100 (paper Table III; README `--chunk_size 100`); executes 1 per query with temporal ensembling (§IV-A; `imitate_episodes.py`) | 50 Hz (paper §V-B) | — (no official HF release) | tonyzhaozh/act, MIT |
| diffusion-policy | 89M = 67M + 22M (paper Table 7, real-world CNN rows), medium | 16 (Table 7 Tp; real-image config `horizon: 16`); executes 8 (Ta; `n_action_steps: 8`) | 10 Hz (paper §6.1; `eval_real_robot.py --frequency`) | https://diffusion-policy.cs.columbia.edu/data/experiments/ (repo README: "Checkout our experiment logs!") | real-stanford/diffusion_policy, MIT |
| vima | 200M, excludes the 111M T5-Base encoder (paper §5.2; model card) | 1 primitive per step (paper §1, App. C.2.5), medium | — (action primitives, no rate) | https://huggingface.co/VIMA/VIMA | vimalabs/VIMA, MIT (model card) |
| gato | 1.18B (paper §5.1, Table 5) | 1 (App. G), medium | 20 Hz (App. G, real RGB stacking) | — (closed) | — |
| rdt-1b | 1.2B (paper §5.1, Table 9) | 64 (App. H; model card; `configs/base.yaml`); executes 64 (`scripts/agilex_inference.py`) | 25 Hz (`agilex_inference.py --ctrl_freq`; model card example), medium | https://huggingface.co/robotics-diffusion-transformer/rdt-1b | thu-ml/RoboticsDiffusionTransformer, MIT |
| rdt2-vq | 8,292,166,656 (safetensors total; paper Fig. 5 "Total 8.29B") | 32 (paper App. D.3), medium; released checkpoint uses 24 | 30 Hz (`deploy/inference_real_vq.py --frequency`; model card "fps=30") | https://huggingface.co/robotics-diffusion-transformer/RDT2-VQ | thu-ml/RDT2, Apache-2.0 |
| rdt2-fm | 8.69B = 8.29B backbone + ~400M expert (Fig. 5; §5.2; Table 9), medium | 32 (App. D.3), medium; released expert uses 24 | 30 Hz (`deploy/inference_real_fm.py --frequency`; `post_train.yaml fps: 30`) | https://huggingface.co/robotics-diffusion-transformer/RDT2-FM (action expert only) | thu-ml/RDT2, Apache-2.0 |
| gr-1 | 195M, 46M trainable (paper App. A.1) | 1 (`evaluation/calvin_evaluation.py`: "Use the last action"), medium | — | https://lf-robot-opensource.bytetos.com/obj/lab-robot-public/gr1_code_release/snapshot_ABCD.pt (repo README: "Download the GR-1 training weights") | bytedance/GR-1, Apache-2.0 |
| gr-2 | 230M, 95M trainable (paper §3) | — (k not given) | 200 Hz (paper §2.2: whole-body controller joint actions), medium | — (closed) | — |
| gr-3 | 4B (paper §2) | — (k not given) | — | — (closed) | — |
| gr-rl | 5B, policy + critic (paper §2) | — (k not given) | — | — (closed) | — |
| helix | 7.08B = 7B S2 + 80M S1 (blog, "A single set of weights"), medium | — | 200 Hz (blog, Architecture: S1) | — (closed) | — |
| helix-02 | — (only System 0 is sized: 10M) | — | 200 Hz S1 (blog), medium; S0 sends actuator commands at 1 kHz | — (closed) | — |
| xiaomi-robotics-0 | 4.7B (paper §2.2); checkpoint stores 4,716,274,176 BF16 | 30 (paper §3.2.2; `config.json: action_length`) | 30 Hz (paper §3.2.2 "T = 30 ... 1 second"; §2.3 30 Hz timeline), medium | https://huggingface.co/XiaomiRobotics/Xiaomi-Robotics-0-Pretrain | XiaomiRobotics/Xiaomi-Robotics-0, Apache-2.0 (model card) |
| dm0 | 2B (paper §4.2), medium; card says 2.4B, checkpoint 2,897,919,008 | 50 (paper §4.1) | 10 Hz (RoboChallenge inference `duration: 0.1` per action), medium | https://huggingface.co/Dexmal/DM0-base | dexmal/dexbotic, MIT (code); weights "cc", medium |
| lingbot-vla | 4,197,425,739 (safetensors total, lingbot-vla-4b) | 50 (paper §4.1; `config.json: chunk_size`) | — | https://huggingface.co/robbyant/lingbot-vla-4b | robbyant/lingbot-vla, Apache-2.0 (model card README) |
| twinbrainvla | — | — | — | — (none released) | ZGC-EmbodyAI/TwinBrainVLA (README only); no license recorded |

## New source files

| Id | Kind | What it covers |
|---|---|---|
| `zhao2023actrepo` | code | tonyzhaozh/act at 742c753: README, `imitate_episodes.py`, LICENSE |
| `chi2023diffusionpolicyrepo` | code | real-stanford/diffusion_policy at 5ba07ac: `eval_real_robot.py`, real-image config, LICENSE |
| `vima2022vimacard` | model-card | VIMA/VIMA at e255cff |
| `rdt2024rdt1bcard` | model-card | robotics-diffusion-transformer/rdt-1b at eb09036 |
| `thuml2024rdtrepo` | code | thu-ml/RoboticsDiffusionTransformer at cd79363 |
| `rdt2025rdt2vqcard` | model-card | robotics-diffusion-transformer/RDT2-VQ at ec7e7f3 |
| `rdt2025rdt2fmcard` | model-card | robotics-diffusion-transformer/RDT2-FM at f803808 |
| `thuml2025rdt2repo` | code | thu-ml/RDT2 at 0797b4c |
| `bytedance2024gr1repo` | code | bytedance/GR-1 at 4a2e956 |
| `xiaomi2026robotics0pretraincard` | model-card | XiaomiRobotics/Xiaomi-Robotics-0-Pretrain at 50276c2 |
| `dexmal2026dm0basecard` | model-card | Dexmal/DM0-base at e891caa |
| `dexmal2026robochallengeinference` | code | dexmal/Dexbotic-RoboChallengeInference at 7ea349c (linked from DM0 paper §4.2) |
| `dexmal2025dexboticrepo` | code | dexmal/dexbotic LICENSE at 0157e21 |
| `robbyant2026lingbotvla4bcard` | model-card | robbyant/lingbot-vla-4b at 8771222 |

## Decisions

- **Diffusion Policy main setup** is the real-world UR5 CNN policy, so params (67M diffusion network + 22M vision encoder), chunk 16, execute 8 and 10 Hz all describe one setup. Simulation rows list a 256M diffusion network (Table 7); real Push-T executes 6. The 10 Hz command stream is interpolated to 125 Hz on the robot (§6.1, App. D); I stored the policy rate.
- **Chunk = 1** for VIMA, Gato and GR-1 records that each prediction yields one action. Marked medium because the papers describe per-step decoding rather than naming a chunk size.
- **RDT-1B control rate**: the paper gives only inference throughput (6 Hz per chunk, 381 actions/s). The official Mobile ALOHA script passes `--ctrl_freq 25` to the model but publishes actions at `--publish_rate 30`. Stored 25, medium.
- **RDT2 chunk**: paper App. D.3 says deployment and real-robot evaluations used Ta = 32; the released checkpoints, model cards and deploy scripts use 24-step chunks at 30 Hz. Per the conflict rule I stored 32 (medium) and put 24 in the note. `executeSteps` left out because the code value (24) belongs to the 24-step setup.
- **RDT2-FM params**: no source states the sum; 8.29B (backbone, Fig. 5) + ~400M (expert, §5.2) = 8.69B, medium.
- **GR-2 control rate**: §2.2 gives only the whole-body controller's 200 Hz joint-action rate; GR-2's own trajectory rate is not stated. Stored 200, medium, with that note.
- **Helix 02 control rate**: stored the 200 Hz System 1 rate for parity with Helix; System 0 tracks it at 1 kHz (noted, medium).
- **Helix params**: 7B + 80M summed to 7.08B, medium.
- **Xiaomi-Robotics-0 control rate**: derived from "T = 30, corresponding to 1 second of actions" plus the 30 Hz input timeline, so medium.
- **DM0 control rate**: from the paper-linked RoboChallenge inference code, default 0.1 s per action; some task configs use 0.05, 0.185 or 0.2 s. Medium. Executed steps per chunk vary by task (10 to 50, default 15), so `executeSteps` is left out.
- **DM0 license**: code is MIT; every DM0 model card says only `license: cc`. Stored both, medium.
- **LingBot-VLA**: the paper gives no parameter count; stored the lingbot-vla-4b safetensors total. `executeSteps` left out: `config.json` has `n_action_steps: 50` but the deploy wrapper defaults `use_length=1`.
- **TwinBrainVLA**: added only `links.code` (the paper's repo link). The repo holds a README and assets; its badge says Apache-2.0 but there is no LICENSE file and the GitHub API reports none, so no license was recorded.

## Conflicts with existing data (fixed in the follow-up, 2026-11-28)

The coordinator asked for these to be fixed; each fix cites a source opened this session.

- `xiaomi-robotics-0` `facets.actionRep`: `diffusion` → `flow-matching`, citing §2.2 ("generates a T-step action chunk ... via flow-matching") and §2.3 ("5 flow-matching steps"). The file has no components, so no `produces` to align.
- `diffusion-policy` `facets.backbone`: "CLIP ViT" (`clip-vit`) → `{ family: 'scratch', name: 'ResNet-18 (no pretraining)' }`, citing §3.2 ("We used a standard ResNet-18 (without pretraining) as the encoder"). The note says CLIP ViT-B/16 appears only in the §5.4 ablation.
- `twinbrainvla` `org`: `shanghai-ai-lab` → `zgca, hit, zgci, hust, hkust-gz, buaa, east-china-normal-university, casia, deepcybo`. ZGCA comes first because 9 of 11 authors list it and the repo's README carries the ZGCA and ZGCI logos. The rest follow the paper's affiliation numbering. The backbone note now says the paper also builds a Qwen3-VL-4B version with its best results (§5.1 SimplerEnv 64.5% vs 58.4%; §5.2 RoboCasa 54.6% vs 53.5%; LIBERO uses it only, App. F).
- `gato` `facets.backbone` locator: §2.2 → §2.3.
- Sources rewritten from the arXiv BibTeX (`https://arxiv.org/bibtex/<id>`, key renamed to the id; title and authors as on arXiv):
  - `jiang2022vima`: 10 authors (adds Yongqiang Dou and Yanjun Chen). arXiv BibTeX year is 2023.
  - `liu2026rdt2`: 8 authors.
  - `robbyant2026lingbotvla`: title "A Pragmatic VLA Foundation Model", 25 authors.
  - `dexmal2026dm0`: title "DM0: An Embodied-Native Vision-Language-Action Model towards Physical AI", 49 authors (arXiv lists individuals; the PDF header says "DM0 Team, Dexmal & StepFun").
  - `xiaomi2026robotics0`: title "...An Open-Sourced Vision-Language-Action Model...", 23 authors (arXiv lists individuals; the PDF header says "Xiaomi Robotics").
  - `yu2026twinbrainvla`: 11 authors.

### New org files (follow-up)

| Id | Name (where opened) | URL |
|---|---|---|
| `zgca` | Zhongguancun Academy (TwinBrainVLA README) | https://www.bjzgca.edu.cn (README link; the site did not answer from here) |
| `zgci` | Zhongguancun Institute of Artificial Intelligence (README; site footer) | https://www.zgci.ac.cn |
| `hit` | Harbin Institute of Technology (en.hit.edu.cn title) | https://www.hit.edu.cn |
| `hust` | Huazhong University of Science and Technology (english.hust.edu.cn title) | https://www.hust.edu.cn |
| `hkust-gz` | The Hong Kong University of Science and Technology (Guangzhou) (site title) | https://www.hkust-gz.edu.cn |
| `buaa` | Beihang University (ev.buaa.edu.cn title; www.buaa.edu.cn refuses scripted requests) | https://ev.buaa.edu.cn |
| `casia` | Institute of Automation, Chinese Academy of Sciences (english.ia.cas.cn) | http://english.ia.cas.cn |
| `deepcybo` | DeepCybo | https://github.com/DeepCybo-PhysAI |

- ECNU: another agent created `east-china-normal-university` a minute before mine, and validation flagged the duplicate name, so I deleted my `ecnu.ts` and reused their id. Their file has no "ECNU" alias.
- DeepCybo: no official website found. www.deepcybo.com returns an ICP-filing error page; the GitHub org DeepCybo-PhysAI hosts the "DeepCybo technical blog" and PhysBrain, and the HF org DeepCybo hosts PhysBrain 1.5. `kind: 'startup'` is my inference, not a sourced fact.

### Weights links added in the follow-up

- `diffusion-policy` `links.weights`: https://diffusion-policy.cs.columbia.edu/data/experiments/. Locator: repo README, "Checkout our experiment logs!" (checkpoints for each Table I, II and IV experiment). These are simulation-benchmark runs; no real-world checkpoints are listed.
- `gr-1` `links.weights`: https://lf-robot-opensource.bytetos.com/obj/lab-robot-public/gr1_code_release/snapshot_ABCD.pt. Locator: repo README, "Download the GR-1 training weights" (ABCD-D split). The ABC-D checkpoint is `snapshot_ABC.pt` at the same path. Both URLs returned HTTP 200.

## Checkpoint versus paper counts

- RDT-1B: checkpoint is `pytorch_model.bin` (2,456,755,578 bytes), no safetensors count. Size is consistent with ~1.2B BF16 parameters, which I did not store. The model card says "1B-parameter".
- RDT2-VQ: safetensors total 8,292,166,656 matches paper Fig. 5 (8.29B).
- RDT2-FM: `pytorch_model.bin` (975,438,675 bytes) holds only the action expert; no safetensors count.
- Xiaomi-Robotics-0-Pretrain: stored tensors total 4,716,274,176 BF16 (index `total_size` 9,432,548,352 bytes = 2 bytes each). The HF `safetensors.total` is 5,105,230,336, which adds 151,936 × 2,560 (vocab × hidden, tied embeddings per `config.json`). The paper's 4.7B matches the stored tensors.
- DM0-base: 2,897,919,008 (F32 632,224,800 + BF16 2,265,694,208), including `lm_head.weight` of 312,731,648 in F32. DM0-libero holds 2,585,187,360, exactly DM0-base minus that head. The model card says 2.4B; the paper says 2B.
- LingBot-VLA-4B: 4,197,425,739 (F32); LingBot-VLA-4B-Depth: 4,217,368,139.

## Other official checkpoints

- VIMA/VIMA: 200M (used), 92M, 43M, 20M, 9M, 4M, 2M `.ckpt` files plus `mask_rcnn.pth`.
- robotics-diffusion-transformer: `rdt-170m` (RDT(small) from the ablation), `maniskill-model`, `RVQActionTokenizer` (safetensors total 436,354,868).
- XiaomiRobotics: Xiaomi-Robotics-0-LIBERO, -Calvin-ABC_D, -Calvin-ABCD_D, -SimplerEnv-WidowX, -SimplerEnv-Google-Robot.
- Dexmal: DM0-libero; DM0-table30 specialists (30 tasks) and generalists (aloha, arx5, ur5, franka). DM05-* repos are a later model.
- robbyant: lingbot-vla-4b-depth, lingbot-vla-4b-posttrain-robotwin, lingbot-vla-4b-depth-posttrain-robotwin. lingbot-vla-v2-6b is a later model.
- bytedance/GR-1: `snapshot_ABCD.pt` and `snapshot_ABC.pt` (CALVIN) on lf-robot-opensource.bytetos.com.

## Not found

- ACT: no official weights. Diffusion Policy: no Hugging Face weights (searched authors real-stanford, cheng-chi, columbia-ai-robotics, tonyzhaozh); the Columbia server link is used instead.
- VIMA: no control rate (actions are pick-and-place or push primitives).
- GR-1: control rate. GR-2, GR-3, GR-RL: chunk length k (symbol only) and, for GR-3/GR-RL, control rate; no code or weights. The seed.bytedance.com project pages render client-side and returned no text.
- Helix: chunk length. Helix 02: total parameters (only System 0's 10M is given), chunk length.
- LingBot-VLA: control rate (paper, model card, configs checked).
- TwinBrainVLA: parameters (App. H says only "two 4B models" for the Qwen3-VL-4B variant), chunk, control rate, weights. The README points to Phys-Brain/PhysBrain-VLA, which has no TwinBrainVLA-specific files.

## Verify

- RDT2 chunk: confirm whether App. D.3's Ta = 32 applies to the released RDT2-VQ/FM checkpoints or only to the fine-tuned evaluation models.
- RDT-1B: whether 25 Hz (model conditioning) or 30 Hz (publish rate) is the robot's actual command rate on the Cobot Mobile ALOHA.
- DM0 weights license: which Creative Commons license "cc" means.
