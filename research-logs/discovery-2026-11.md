# Discovery scan, June to November 2026, plus MolmoAct2 and MolmoBot

Date: 2026-11-28. Follows `CONTRACT.md` and `PARAMS-PASS.md`. Every value in the new files comes from a page, paper, model card, config or API response opened in this session.

Method:
- Hugging Face API: `pipeline_tag=robotics` sorted by likes, downloads and trending (500 each), filtered to repositories created on or after 2026-05-15. Then per-repo `?expand[]=safetensors&expand[]=cardData`.
- arXiv export API for every linked paper (dates, full author lists), then the arXiv HTML for section, table and appendix locators.
- Lab searches: Physical Intelligence, NVIDIA GEAR, ByteDance Seed, AgiBot, Figure, Skild, Generalist, TRI, Black Forest Labs, Runway, plus a general "open-weight VLA, Oct to Nov 2026" search.
- `ls data/models` and every model's name and aliases were checked before adding anything.

## Models added

| id | Name | Org | Date | Class | Params (source) | Chunk | Control rate | Weights |
|---|---|---|---|---|---|---|---|---|
| `molmoact2` (tier B) | MolmoAct2 | allenai | 2026-05-04 | vla | 5.058B derived from Table 15; checkpoint 5,442,196,272 | 30 | 30 Hz (YAM, SO-100/101); DROID 15, LIBERO 10 | huggingface.co/allenai/MolmoAct2 |
| `molmobot` | MolmoBot | allenai | 2026-03-11 | vla | not stated (checkpoint is a 20 GB `model.pt`) | 16 (execute 8) | 15 Hz (Franka FR3) | huggingface.co/allenai/MolmoBot-DROID |
| `xiaomi-robotics-1` | Xiaomi-Robotics-1 | xiaomi | 2026-07-16 | vla | 5.1B (Table 1, 5B variant) | 30 (example config) | not found | huggingface.co/XiaomiRobotics/Xiaomi-Robotics-1-5B |
| `dm0-5` | DM0.5 | dexmal | 2026-07-09 | vla | 5,829,112,208 (safetensors) | 50 (config.json) | not found | huggingface.co/Dexmal/DM05 |
| `gigabrain-0-7` | GigaBrain-0.7 | gigaai | 2026-08-16 | hierarchical-system (also vla) | 3.5B (Table 4); checkpoint 4,121,726,448 | not found | not found | huggingface.co/open-gigaai/GigaBrain-0.7-3.5B-Base |
| `gigaworld-policy-0-5` | GigaWorld-Policy-0.5 | gigaai, tsinghua | 2026-07-15 | wam | 6,021,560,928 (safetensors) | not found | not found | huggingface.co/open-gigaai/Giga-World-Policy-0.5 |
| `tau0-wm` | τ0-WM | shanghai-innovation-institute, agibot | 2026-05-31 | wam | not stated (`.bin` shards) | 30 | not found | huggingface.co/sii-research/tau-0-wm |
| `cosmos3-nano-policy` | Cosmos3-Nano Policy | nvidia | 2026-06-01 | wam | 16B (§2.5); checkpoint 15,749,524,912 | 32 (execute 32) | 15 Hz | huggingface.co/nvidia/Cosmos3-Nano-Policy-DROID |
| `flux-3-action` | FLUX 3 Action | black-forest-labs | 2026-09 | wam | 7B (blog); DROID fine-tune 6,947,058,944 | 32 | 15 Hz | huggingface.co/black-forest-labs/flux-3-action-base |
| `praxis-1` | Praxis-1 | runway | 2026-09 (weights 2026-11-11) | wam | 27.2B (tech post); checkpoint 27,202,277,040 | 24 (execute 24) | 15 Hz | huggingface.co/runwayml/praxis-1-base |
| `internvla-a1-5` | InternVLA-A1.5 | shanghai-ai-lab | 2026-07-06 | vla | 2,685,264,547 (safetensors) | 50 (Table 1) | not found | huggingface.co/InternRobotics/InternVLA-A1.5-base |
| `neo-vla` | NEO-VLA | ntu, sensetime | 2026-11-04 | vla | not stated (2B backbone only) | 30 | not found | huggingface.co/weepiess2383/NEO-VLA |
| `hy-embodied-0-5-vla` | Hy-Embodied-0.5-VLA | tencent | 2026-06-12 | vla | 4,526,672,912 (safetensors, UMI checkpoint) | 50 | 50 Hz | huggingface.co/tencent/Hy-Embodied-0.5-VLA-UMI |
| `airoa-0` | AIRoA-0 | airoa | 2026-11-02 | vla | not stated | 32 | 20 Hz (pre-training grid) | huggingface.co/airoa-org/AIRoA-0 |
| `reki` | REKI | kyutai | 2026-10-15 | vla | 2.4B (§1); checkpoint 2,407,071,328 | 10 (latency setting) | not found | huggingface.co/kyutai/reki-2b |

Other weight repositories seen but not used as `links.weights`:
- MolmoAct2: `MolmoAct2-Think`, `MolmoAct2-Pretrain`, `MolmoAct2-DROID`, `MolmoAct2-BimanualYAM`, `MolmoAct2-SO100_101`, `MolmoAct2-LIBERO`, `MolmoAct2-Think-LIBERO`, `MolmoAct2-LIBERO-LeRobot`, `MolmoAct2-FAST-Tokenizer`. Think holds 5,447,439,152 parameters; DROID and LIBERO hold 5,442,196,272.
- MolmoBot: `MolmoBot-Img-DROID`, `MolmoBot-RBY1Multitask`, `MolmoBot-RBY1DoorOpening`, `MolmoBot-Ablation-MF3-DROID`, `MolmoBot-Pi0-DROID` (3,501,298,424, Gemma license), `MolmoBot-SPOC-DROID` (108,785,153), `MolmoBot-SPOC-RBY1Articulated`, `MolmoBot-SPOC-RBY1Rigid`.
- Xiaomi-Robotics-1: `-RoboCasa`, `-RoboCasa365`, `-VLABench`.
- DM0.5: `DM05-libero`, `DM05-robotwin2`, `DM05-SO101-Pick-Cube`, `DM05-Vla-Arena`, `DM05-MEM-Robodojo-Sim`.
- FLUX 3 Action: `flux-3-action-droid`, `flux-3-action-so101`.
- Praxis-1: `praxis-1-droid`, `praxis-1-yam`.
- InternVLA-A1.5: `-Libero`, `-RoboTwin`, `-DOMINO`.
- Hy-Embodied-0.5-VLA: `-RoboTwin`.
- Cosmos 3: `lerobot/Cosmos3-Nano` (16,454,213,580; LeRobot port of the base).

## Other new files

- Foundations: `molmo2-4b`, `molmo2-er`, `cosmos3-nano`.
- Datasets: `molmoact2-bimanual-yam`, `molmoact2-so100-101`.
- Orgs: `gigaai`, `shanghai-innovation-institute`, `black-forest-labs`, `runway`, `ntu`, `sensetime`, `tencent`, `airoa`, `kyutai`.
- Sources (41): papers `fang2026molmoact2`, `deshpande2026molmobot`, `clark2026molmo2`, `xiaomi2026robotics1`, `ye2026gigabrain07`, `ye2026gigaworldpolicy05`, `zhou2026tau0wm`, `nvidia2026cosmos3`, `ma2026internvlaa15`, `fan2026from`, `zhang2026hyembodied`, `wu2026airoa0`, `marrie2026reki`; blogs, model cards and code listed per model below.

## Sources per added model

| Model | Sources |
|---|---|
| molmoact2 | `fang2026molmoact2` (arXiv 2605.02881 v2: §1, §3, §4.1.2, §4.2, §4.2.2, §4.3.1, §5, §6.8, Table 8, Table 15, App. A.2, App. E); `allenai2026molmoact2blog` (latency); `allenai2026molmoact2card` (safetensors total); `allenai2026molmoact2code` (README license section, LICENSE) |
| molmobot | `deshpande2026molmobot` (arXiv 2603.16861 v3: §3.2, §4.1, Fig. 3); `allenai2026molmobotblog` (date, Molmo2 backbone); `allenai2026molmobotdroidcard` (license, base model); `allenai2026molmobotcode` (LICENSE) |
| xiaomi-robotics-1 | `xiaomi2026robotics1` (§2.1, §2.2.1, Table 1); `xiaomi2026robotics1code` (`xr1/configs/data/load_washer.yaml`); `xiaomi2026robotics1card` (README, license) |
| dm0-5 | `dexmal2026dm05card` (README news and introduction, license, `config.json`, safetensors total); `dexmal2026opendm` (`opendm/model/dm05/dm05_arch.py`) |
| gigabrain-0-7 | `ye2026gigabrain07` (§1, §4, Table 4); `gigaai2026gigabrain07card` (license, safetensors total) |
| gigaworld-policy-0-5 | `ye2026gigaworldpolicy05` (Abstract, §1, §3.1, §3.3, §5); `gigaai2026gigaworldpolicy05card` |
| tau0-wm | `zhou2026tau0wm` (§I, Fig. 2, §IV-B, §IV-C, App. A2); `sii2026tau0wmcard` |
| cosmos3-nano-policy | `nvidia2026cosmos3` (§2.5, §4.2.5); `nvidia2026cosmos3nanopolicycard` (license, safetensors total) |
| flux-3-action | `bfl2026flux3action` (introduction, Fig. 3, Table 3); `bfl2026flux3actioncard` (license, DROID checkpoint count); `bfl2026flux3actioncode` (README) |
| praxis-1 | `runway2026praxis1` (date); `runway2026praxis1tech` (§2.1, §2.3 table); `runway2026praxis1release` (license); `runway2026praxis1card` (safetensors total) |
| internvla-a1-5 | `ma2026internvlaa15` (§2, Table 1); `internrobotics2026internvlaa15card` |
| neo-vla | `fan2026from` (Abstract, §3.1, §3.4); `fan2026neovlacard` |
| hy-embodied-0-5-vla | `zhang2026hyembodied` (§1, §2.2, §3.3); `tencent2026hyvla05card` |
| airoa-0 | `wu2026airoa0` (§4.1); `airoa2026airoa0card` (license metadata; the card itself is gated) |
| reki | `marrie2026reki` (§1, §3.1, §4.2, §5.2); `kyutai2026reki2bcard` |

## Candidates considered

| Candidate | Org | Date | Decision | Why |
|---|---|---|---|---|
| MolmoAct2 | Ai2 | 2026-05-04 | added, tier B | Task 1. Paper gives every component size, the stages and the inference setup |
| MolmoBot | Ai2 | 2026-03-11 | added, tier C | Task 1. No parameter count in paper or card |
| Xiaomi-Robotics-1 | Xiaomi | 2026-07-16 | added | Successor to an existing model; weights and code |
| DM0.5 | Dexmal | 2026-07-09 | added | Successor to `dm0`; weights and code; no paper, so facts come from card and code |
| GigaBrain-0.7 | GigaAI | 2026-08-16 | added | Weights; three-system design with a world value model |
| GigaWorld-Policy-0.5 | GigaAI, Tsinghua | 2026-07-15 | added | Successor to `gigaworld-policy`; weights |
| τ0-WM | SII, AgiBot Finch | 2026-05-31 | added | WAM with test-time ranking by a video simulator; weights. One day before the window |
| Cosmos3-Nano Policy | NVIDIA | 2026-06-01 | added | Top of RoboArena, RoboLab and MolmoSpaces at release; weights |
| FLUX 3 Action | Black Forest Labs | 2026-09 | added | 7B open-weight WAM from a new lab |
| Praxis-1 | Runway | 2026-09 | added | 27B open-weight WAM, Apache-2.0 |
| InternVLA-A1.5 | Shanghai AI Lab | 2026-07-06 | added | Weights; latent foresight tokens supervised by a frozen video model |
| NEO-VLA | NTU S-Lab, SenseTime | 2026-11-04 | added | Encoder-free VLA; weights |
| Hy-Embodied-0.5-VLA | Tencent | 2026-06-12 | added | Weights; 50 Hz chunked control |
| AIRoA-0 | AIRoA | 2026-11-02 | added | Built on π0.5; handheld data only; weights |
| REKI | Kyutai | 2026-10-15 | added | 2.4B public-data VLA with register memory; weights |
| Qwen-VLA | Alibaba Qwen | 2026-05-28 | skipped | Before the window; no Qwen weights repository found. Strong candidate for the next pass (arXiv 2605.30280) |
| Skild S1 | Skild AI | 2026-08 (blog) | skipped | Official post gives no architecture, action representation or size, so class and facets would be guesses |
| GEN-1 | Generalist AI | 2026-04 | skipped | Before the window; only secondary sources read |
| GO-2 | AgiBot | 2026-04 | skipped | Before the window; secondary sources only. GO-3 (planned Q3) not found |
| Galaxea G0.5 | Galaxea | 2026-06-16 (HF) | skipped | Gated card and no paper found |
| InternW0 | Shanghai AI Lab | 2026-09-23 | skipped (cap) | WAM with a fast action expert reusing video K/V; 64-step horizon and 16.47 Hz update rate in the paper. Good next-pass candidate |
| GreenWAM | Sber Robotics Center | 2026-10-13 | skipped (cap) | WAM built on Cosmos3-Edge (HF base_model); predecessor Green-VLA is not catalogued |
| GigaWorld-1 | GigaAI | 2026-07-02 | skipped | World model for policy evaluation (world-model-adjacent, evaluator); worth a separate entry with WMBench |
| MuseVLA | Microsoft Research Asia | 2026-06-16 | skipped (cap) | Narrow scope: sensors as tools |
| RealtimeWAM | LightX2V and others | 2026-10-05 | skipped | One-step distilled efficiency variant of FastWAM |
| FastWAM | | 2026-03 | skipped | Before the window (arXiv 2603.16666) |
| LabVLA | ZJU | 2026-06-11 | skipped | Domain-specific laboratory VLA |
| Cosmos3-H-Embodied-Nano | NVIDIA | 2026-10-19 | skipped | Surgical-domain post-train of Cosmos3-Nano; could be a variant of `cosmos3-nano-policy` |
| MiniCPM-RobotManip | OpenBMB | 2026-07-18 (HF) | skipped | 1,536,237,296 parameters, Apache-2.0, but no paper or card text read |
| Isaac-0.5 | Perceptron AI | 2026-08-26 (HF) | skipped | 35.7B checkpoint; not confirmed to be a robot policy |
| SenseNova-RoboRSI-27B | SenseTime | 2026-11-17 (HF) | skipped | Metadata only; role (policy or reasoner) not checked |
| Bagel-Robotics-1, wall-oss-1.0, Verne v0.5, SANA-Robot, LingBot-Touch, Xiaomi-Robotics-U0 | various | 2026-07 to 11 (HF) | not examined | Seen in the HF listing only; leads for a later pass |
| Helix 03, GR-4, GR00T N2, TRI LBM 2026, π after π0.7 | | | not found | Searches turned up no such release; PI's October item is the Pi API beta, not a model |
| Alpamayo2 | NVIDIA | 2026-05 (HF) | skipped | Driving model, out of scope |

## Decisions

- MolmoAct2 is tier B: the paper sizes every component (Table 15) and describes all three stages. `totalParams` is derived from Table 15 (5.058B) because the checkpoint holds 5,442,196,272 and the two disagree by more than the validator tolerance.
- MolmoAct2 `actionRep` is flow-matching with compressed-tokens in `also`: the deployed path is the expert, and §6.8 measures a discrete FAST-token path too. The pretrain stage carries `actionRep: compressed-tokens`.
- MolmoAct2 control rate is the 30 Hz YAM and SO-100/101 setup; DROID (15 Hz) and LIBERO (10 Hz) are in the note.
- MolmoAct2 mixture shares (0.27 each for YAM, SO-100/101 and DROID) are 30% of the 90% robot share. BridgeData V2 and RT-1 are listed without shares: they split the remaining 10% with BC-Z and the MolmoAct Dataset. The multimodal 10% (Molmo2, Molmo2-ER and Tulu-3 data) has no catalogued dataset id, so it is in the objective text only.
- MolmoBot's date is the Ai2 blog (2026-03-11), which precedes arXiv v1 (2026-03-17).
- GigaBrain-0.7 is `hierarchical-system` primary (rule 2.3.1.2): System 3 is an independent world value model composed with System 1 at runtime. `vla` goes in `also`.
- WAM entries: τ0-WM, Cosmos3-Nano Policy, FLUX 3 Action and Praxis-1 denoise video and actions together, so `joint-video-action` with `wamPattern` joint-generation. GigaWorld-Policy-0.5 decodes only actions at inference, so `flow-matching` with `aux-video-objective`.
- Cosmos3-Nano Policy and FLUX 3 Action use backbone family `unified-multimodal` (both bases generate text, image, video and audio). Praxis-1 uses `video-generation`.
- New foundations: `molmo2-4b` (MolmoBot backbone), `molmo2-er` (MolmoAct2 backbone, built on Molmo2-4B per §2.2), `cosmos3-nano`. No Qwen3-4B, Qwen3.5-2B or SigLIP2 foundation was added, so those backbones carry a name without `ref`.
- DM0.5's backbone is recorded as "Gemma 3" without a size or `ref`: the code and config name Gemma 3 but never a size.
- AIRoA-0's backbone `ref` is `paligemma-3b` with medium confidence: the paper says the backbone is taken from π0.5 and names SigLIP So400m/14 plus Gemma 2B.
- Lineage edges added: molmoact2 → molmoact (successor, §1); xiaomi-robotics-1 → xiaomi-robotics-0 (successor, "our previous work [8]"); dm0-5 → dm0 (successor, README); gigaworld-policy-0-5 → gigaworld-policy (successor, §5); airoa-0 → pi05 (built-on, §4.1); neo-vla → pi0 and reki → pi0 (inspired-by, both cite Black et al. 2024 for the action expert).
- Source keys for team-authored papers follow the existing convention of the first named person (`ye2026gigabrain07`, `ye2026gigaworldpolicy05`, matching `ye2026gigaworldpolicy`). NEO-VLA's paper title starts with "From", hence `fan2026from` (as with `jiang2026what`).

## Conflicts

- MolmoAct2 parameters: Table 15 components sum to 5.058B (380M + 57M + 4.0B + 621M); `allenai/MolmoAct2` holds 5,442,196,272 (F32). The gap (~384M) is close to one 151,936 × 2,560 embedding matrix; the paper does not say. Stored as derived, medium.
- Molmo2-4B: paper "4B" vs 4,850,869,200 in the checkpoint. The model card text says "SigLIP 2" while its `base_model` lists `google/siglip-so400m-patch14-384`; MolmoAct2 §4.1.2 says SigLIP2. No vision-encoder parent was recorded.
- GigaBrain-0.7: Table 4 "3.5B" vs 4,121,726,448 in `GigaBrain-0.7-3.5B-Base`. Stored 3.5B, medium.
- Cosmos3-Nano Policy: paper "16B" (Nano size) vs 15,749,524,912 in the policy checkpoint. Stored 16B, medium.
- FLUX 3 Action RoboLab-120: text says 42.2% ± 0.36 for the guidance-distilled checkpoint; Table 1 lists 42.92%.
- MolmoBot naming: the DROID card says the checkpoint is "also referred to as MolmoBot (F=2)", while §4.1 calls the flagship "MolmoBot (H=1)". Weights link points to MolmoBot-DROID.
- MolmoAct2 naming: the arXiv abstract says "MolmoER" and "MolmoThink"; the paper body says "Molmo2-ER" and "MolmoAct2-Think". The blog writes "MolmoAct 2".

## Verify

Facts stored with `confidence: 'medium'`:
- molmoact2: `totalParams` (derived), `facets.memory`, `io.inputs[rgb].count`, `inference.executeSteps`, `inference.async`, the three 0.27 mixture shares, the fine-tune share of 1.
- molmo2-4b: `params`.
- xiaomi-robotics-1: `inference.chunk` (from the example post-training data config).
- gigabrain-0-7: `totalParams`.
- cosmos3-nano-policy: `totalParams`, `facets.wamPattern`.
- neo-vla: `inference.chunk` (read from the 2×30×26 target shape).
- hy-embodied-0-5-vla: `inference.controlHz`.
- airoa-0: `facets.backbone` (`ref`), `inference.controlHz` (pre-training grid).
- reki: `inference.chunk` (latency-measurement setting).

No fact is marked `low`.

Not found:
- Parameter counts for MolmoBot, τ0-WM, NEO-VLA and AIRoA-0.
- Control rates for Xiaomi-Robotics-1, DM0.5, GigaBrain-0.7, GigaWorld-Policy-0.5, τ0-WM, InternVLA-A1.5, NEO-VLA and REKI.
- Chunk lengths for GigaBrain-0.7 and GigaWorld-Policy-0.5.
- DM0.5's technical blog only returned a redirect stub to the fetcher; facts come from the card and code.

## Candidate milestones

Not entered:
- MolmoBot: zero-shot sim-to-real transfer of tabletop pick-and-place and RB-Y1 door opening, trained without real robot data.
- AIRoA-0: bimanual tasks learned from handheld-gripper data only.
- Xiaomi-Robotics-1: a 10-minute room-level suitcase-packing task.

## Evals not entered

| Model | Benchmark and protocol | Value | Source |
|---|---|---|---|
| MolmoAct2-Think | LIBERO, one policy on all four suites | Spatial 98.8, Object 99.8, Goal 98.5, Long 95.4, Avg 98.1 | `fang2026molmoact2` Table 8 |
| MolmoAct2-DROID | MolmoBot and MolmoSpaces sim benchmarks | +10.6 and +3.2 points over π0.5-DROID, averaged over tasks | `fang2026molmoact2` §6.2 |
| MolmoBot (H=1) | Real-world tabletop pick-and-place, 4 settings, zero-shot | 79.2% vs 39.2% for π0.5 (abstract); App. C.3 gives 31.3% for π0.5-DROID (conflict to resolve) | `deshpande2026molmobot` Abstract, App. C.3 |
| Cosmos3-Nano Policy | RoboLab, RoboArena, MolmoSpaces | ranked first on each at report time | `nvidia2026cosmos3` §6.2.5, Table 19, Fig. 26 and 27 |
| FLUX 3 Action | RoboLab-120 | 42.92% (Table 1); 42.2% ± 0.36 in text | `bfl2026flux3action` |
| Praxis-1 | RoboLab-120, 1,200 episodes | 46.2% | `runway2026praxis1release` |
| AIRoA-0 | Ten real tasks | 78% average vs 27% for the strongest of four post-trained VLAs | `wu2026airoa0` Abstract |
| GigaBrain-0.7 (PaliGemma2, 3.5B) | Clean Desk, Fruit Picking, Shirt Folding (in-house) | 50%, 88%, 30% | `ye2026gigabrain07` Table 4 |

MolmoAct2 LIBERO (Table 8) was entered on `molmoact2` as multi-suite.

## Suggested edits to existing models (not made)

- `gigaworld-policy`: `org` is `['tsinghua']`. The GigaWorld-Policy-0.5 paper lists GigaAI and Tsinghua University, and the release lives under `open-gigaai`. Check the 2603.17240 affiliations and consider adding `gigaai`.
- `gigaworld-policy`: stored as `actionRep: joint-video-action`. The 0.5 paper (Abstract) describes GigaWorld-Policy as using "future visual dynamics … during training while action-only decoding is used at inference time", and PLAN §2.1 lists it under `aux-video-objective`. Consider `flow-matching` as the deployed representation with `wamPattern` aux-video-objective (verify against 2603.17240).
- `molmoact`: no change needed; the successor edge lives on `molmoact2`.
- `xiaomi-robotics-0`, `dm0`, `pi05`, `pi0`: no change needed; new edges point to them.

## Open questions

- Should Cosmos 3 get a WAM entry for the family (Edge, Nano, Super) rather than only the DROID policy?
- Should GigaWorld-1 and InternW0 be added in a later pass (world-model-adjacent evaluator and WAM)?
- Qwen-VLA (2026-05-28) and Qwen-RobotManip (cited by REKI and GigaBrain-0.7) look significant; a pass on Alibaba's 2026 robot models is worth doing.
- MolmoAct2-Think could be a `variant` entry: same weights plus adaptive depth tokens, 5,447,439,152 parameters.
