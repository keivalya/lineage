# NVIDIA lineage: research log

Models: `gr00t-n1` (Tier A), `dreamzero` (Tier A). Researched 2026-11-28.

## Sources checked

| Source | What it gave | Data id |
|---|---|---|
| arXiv 2503.14734 v2, HTML (GR00T N1) | Architecture, data pyramid, Table 6 hyperparameters, Table 7 dataset hours, Tables 2–5 results, App. F (neural trajectories, IDM) | `nvidia2025gr00t` |
| arXiv abs page 2503.14734 | v1 submitted 2025-03-18 21:06 UTC; v2 2025-03-27 | `nvidia2025gr00t` |
| arXiv BibTeX 2503.14734 | Full author list (NVIDIA plus 41 names) | `nvidia2025gr00t` |
| Hugging Face `nvidia/GR00T-N1-2B`: README (last modified 2025-09-02), config.json, experiment_cfg/metadata.json, LICENSE, API (2,190,019,826 BF16 params) | Released config (action_dim 32, action_horizon 16, num_inference_timesteps 16, select_layer 12, tune_llm false, tune_visual true), license terms | `nvidia2025gr00tn12b` |
| Wayback snapshot of the same card, 2025-03-20 | Original card text was one paragraph plus "2.19B params"; the "N1-1B" and "T5" wording came later | `nvidia2025gr00tn12b` (archive) |
| GitHub `NVIDIA/Isaac-GR00T`, tag `n1-release` (commit 755876a, 2025-06-11): README, `eagle2_hg_model/config.json`, `eagle_backbone.py`, `flow_matching_action_head.py`, `policy.py`, `data_config.py`, `embodiment_tags.py`, `eval_gr00t_so100.py`, LICENSE | LLM = SmolLM2-1.7B-Instruct (24 layers, truncated to 12), vision config 1152 wide × 27 layers, README inference table, Apache-2.0 code | `nvidia2025isaacgr00t` |
| Model safetensors header (range request on `model.safetensors`) | Per-tensor shapes; summed per module for the Verify section only | none |
| research.nvidia.com publication page for GR00T N1 | Publication date 2025-03-17; mentions "Fourier GR-1 and 1X humanoids" | cited in notes only |
| research.nvidia.com/labs/gear/gr00t-n1/ | HTTP 403 | none |
| Hugging Face dataset `nvidia/PhysicalAI-Robotics-GR00T-X-Embodiment-Sim` card | Post-training sim sets (DexMG 9k, GR-1 tabletop 240k + 24k), CC-BY-4.0; not the 540k pretraining sim set | none |
| Open X-Embodiment dataset spreadsheet (linked from the OXE README) | Robot and "Data Collect Method" for Language Table, Austin Mutex, RoboSet, Plex RoboSuite | `gdm2024oxerepo` (registry agent's) |
| arXiv 2307.00595 abstract and BibTeX; rh20t.github.io | RH20T size (110k+ sequences), paired human demo videos, haptic-device teleoperation | `fang2023rh20t` |
| arXiv 2602.15922 v1, HTML (DreamZero) | Everything for `dreamzero` | `ye2026world` |
| GitHub `dreamzero0/dreamzero` at ab790c1: README, `wan_flow_matching_action_tf.yaml`, `agibot_relative.yaml`, LICENSE | Released checkpoints, umT5-XXL tokenizer, DROID preprocessing, README latency (0.6 s GB200, 3 s H100) | `nvidia2026dreamzerocode` |
| Hugging Face `GEAR-Dreams/DreamZero-DROID`: README, config.json, experiment_cfg/conf.yaml, API (22,924,172,115 BF16 params) | 14B, CC BY-NC 4.0, ~75k DROID episodes, num_inference_timesteps 4, action_horizon 24, 128-GPU run | `nvidia2026dreamzerodroid` |
| Hugging Face `GEAR-Dreams/DreamZero-AgiBot`: card metadata, config.json, experiment_cfg/conf.yaml | Apache-2.0, action_horizon 48, three AgiBot cameras, 128-GPU run | `nvidia2026dreamzeroagibot` |

## Decisions

1. **GR00T N1 classification.** `vla`, control `multi-system` with `system-2` (vlm, vision-encoder, language-model; 10 Hz) and `system-1` (action-expert plus the three MLPs; 120 Hz). One network trained end to end, so not `hierarchical-system` (PLAN §2.3 rule 5).
2. **Latent actions.** Added `latent-actions` to `actionRep.also` (training-only target, treated as a separate "LAPA" embodiment). Did not set `stage.actionRep` on `pretrain` because that stage trains real actions and latent actions together. `objectiveKinds` on `pretrain`: flow-matching, latent-action, inverse-dynamics (IDM pseudo-labels for neural trajectories) and other (App. F object-detection loss).
3. **Web data left out of the GR00T mixture.** The paper puts web data at the base of the pyramid but says it is "the web data used in VLM pretraining" (§2.2); Table 7 lists no web data. It enters through Eagle-2, so it is noted on the `vlm` component instead of being a mixture item with `web-vl-unspecified`.
4. **Open X-Embodiment split by subset.** Table 7 gives hours per OXE subset, so the mixture uses the reserved `droid`, `rt-1-robot-data`, `bridge-v2` plus new `language-table`, `mutex`, `roboset`, `plex`, rather than one `open-x-embodiment` item with an unknown total. AgiBot-Alpha maps to reserved `agibot-world`; Ego4D to reserved `ego4d`.
5. **Mixture shares are undisclosed** for every GR00T pretraining item. The paper gives durations, not sampling weights; I did not derive hour fractions because they would misstate the sampling.
6. **RH20T** has two entries, `rh20t` (robot) and `rh20t-human`, because Table 7 lists RH20T-Robot and RH20T-Human separately and puts them in different pyramid layers.
7. **Component ids.** State, action-in and action-out MLPs are `proprio-encoder`, `action-encoder` (kind `action-tokenizer`) and `action-decoder` (kind `action-detokenizer`). DreamZero reuses the same three ids. `produces` sits on `action-expert` (GR00T) and `video-backbone` (DreamZero), per the brief and the "token VLA → language model" analogy.
8. **GR00T params.** Only VLM (1.34B) and total (2.2B) are stated. Leaves are `undisclosed`. A subtraction-derived 0.86B for "DiT + MLPs" would not map to one component, and the validator treats any formula without `/ * × ÷` as a sum.
9. **GR00T post-training** is `fine-tune` (id `fine-tune`, label "Post-training"): the released GR00T-N1-2B is the pretrained base, and post-training is per-embodiment adaptation for the reported evals. Its mixture is empty; the real-world task data has per-task durations of 15 min to 3 h with no total.
10. **GR00T lineage:** `inspired-by` `pi0`, sourced to §2.1, where the paper twice says "As in Black et al. (2024)" (timestep encoding in the action encoder, Beta timestep sampling). The delta only states what GR00T's paper says.
11. **GR00T embodiments:** `fourier-gr1`, `franka-panda` (the evaluated robots). OXE and AgiBot robots are pretraining data only.
12. **GR00T date:** arXiv v1, 2025-03-18 (medium); NVIDIA's publication page says 2025-03-17.
13. **DreamZero is one entry for both released checkpoints** (DreamZero-AgiBot and DreamZero-DROID): same architecture and size, different data. They appear as two pretrain stages, `pretrain` (AgiBot, the paper's main setup) and `pretrain-droid`, each with share 1 because the paper pretrains "separately for each embodiment".
14. **DreamZero inference main setup = AgiBot G1:** 30 Hz control, 48-action chunks, async. Denoising 4 steps and ~350 ms latency are the four-step DreamZero figures (Table 3). DreamZero-Flash (1 step, ~150 ms, the 7 Hz headline) is in notes and one eval. Hardware is "two GB200s" from §6 (medium: Table 3 does not name hardware).
15. **wamPattern:** `joint-generation`, `actionEncoding: separate-head` (own action encoder and decoder; actions are not encoded as video frames), `planSpace: latents` (future frames are VAE latents and are discarded in the control loop). Medium confidence because planSpace is meant mainly for video-plan-IDM models.
16. **DreamZero memory:** `frame-history`, not `video-memory`. The paper calls its 6.6 s KV-cached context "short-horizon" visual memory.
17. **DreamZero components:** frozen `text-encoder` (kind language-model), `vision-encoder` and `vae` (kind video-decoder) come from Wan2.1 per the code config class names (`WanTextEncoder`, `WanImageEncoder`, `WanVideoVAE`). The paper only says "text encoder, image encoder, and VAE".
18. **DreamZero transfer and adaptation stages** (`fine-tune-robot-video`, `fine-tune-human-video`, `fine-tune-new-embodiment`) leave `trainable` and `frozen` empty because the paper does not say which parts were updated. The 1:1 co-training is split into two stages so that each mix sums to 1.
19. **DreamZero-Flash is not a separate stage or model.** The paper calls it the final training stage after main training, but the released configs do not show the decoupled-noise setting. It is noted on the `fine-tune` objective, in inference notes and in one eval.
20. **DreamZero lineage is empty.** Wan2.1 is not catalogued. The paper cites GR00T N1 only as a VLA and uses GR00T N1.6 as a baseline; it states no built-on or inspired-by relation.
21. **New embodiment** `yam` (bimanual, maker not named). `agibot-g1` already existed (another agent's file, category `humanoid`); I did not edit it, though DreamZero calls it a "mobile bimanual manipulator".

## Conflicts

| Fact | Stored (primary) | Other value | Where |
|---|---|---|---|
| GR00T denoising steps | 4 (§2.1) | 16 in released `config.json: num_inference_timesteps`; the n1-release README says 4 suffice | `inference.denoiseSteps`, medium |
| GR00T latency | 63.9 ms on L40, bf16 (§2) | 62.53 ms on L40 (n1-release README: VLM 22.92 + 4 × 9.90) | `inference.latencyMs`, medium |
| GR00T model card text | Paper: Eagle-2 = SmolLM2 + SigLIP-2, 2.2B total | Current HF card (edited after release) says "Isaac GR00T N1-1B is the lightweight version" and "Text is encoded by a pre-trained transformer (T5)". The March 2025 snapshot has neither; config and code use Eagle-2/SmolLM2 | not stored |
| GR00T date | 2025-03-18 (arXiv v1) | 2025-03-17 (NVIDIA publication page; HF card "Release Date 03/17/2025") | `date`, medium |
| GR00T DexMG average, 100 demos | not entered (sim) | Table 2: GR00T 66.5, DP 56.1. Table 4: GR00T 58.5, DP 46.9 | log only |
| GR00T real-world "Average" | 76.8 / 42.6 (Table 3) | Mean of the four category averages is 76.35; the averaging method is not stated | eval note |
| Plex | typed `robot-teleop` | GR00T Table 7 says real robot; OXE distributes it as `plex_robosuite` (collection: Human Keyboard) | dataset `plex`, Verify |
| RH20T-Robot | included (Table 7) | not named in the §3.1 list of real-world datasets | mixture note |
| DreamZero total params | 14B (paper §1, HF card) | HF safetensors metadata: 22,924,172,115 BF16 params for both checkpoints (probably includes the frozen encoders and VAE) | `totalParams`, medium |
| DreamZero denoising steps | 4 (Table 3, released config) | 16 diffusion steps in the naive setup (§3.2.1); DiT caching cuts 16 to about 4 DiT passes (§3.2.3); Flash: 1 | `inference.denoiseSteps`, medium |
| DreamZero latency | ~350 ms (4-step, Table 3) | ~150 ms Flash (Table 1/3); 5.7 s naive (§3.2.1); README ~0.6 s GB200, ~3 s H100 with DiT caching | `inference.latencyMs`, medium |
| DreamZero Table 4, VLA rows | not entered | HTML table shows "VLA 5B / 14B: 50% ± 0.0%" while §5.2 Q2 says larger VLAs get "0% task progress". Probably 0%; check the PDF | log only |
| AgiBot G1 category | `humanoid` (registry file) | DreamZero §4: "AgiBot G1 mobile bimanual manipulator" | not my file |

## Verify

- **GR00T per-module params** summed from the released `model.safetensors` header (my arithmetic, not entered): LLM (12 layers) 906,045,440; vision encoder 412,442,352; mlp1 projector 13,644,800; backbone linear 3,147,264; DiT 537,803,776; action encoder 228,212,736; state encoder 52,510,720; action decoder 34,636,800; action position embedding 1,572,864; decode layer 3,074. Total 2,190,019,826. VLM ≈ 1.332B (1.335B with the linear), matching the paper's 1.34B. If the reviewer allows header sums as `reported` with a file locator, these can fill the undisclosed leaves.
- **GR00T controlHz 120 Hz:** stated for System 1 (§1). The GR-1 data runs at 20 Hz and a chunk takes ~64 ms; how 120 Hz is realized on the robot is not explained.
- **GR00T executeSteps, async, temporalEnsembling:** not found in the paper or the n1-release README. The SO-100 example script executes 12 of 16.
- **GR00T DiT and MLP initialization:** not stated (probably random init; not entered).
- **GR00T memory = none:** based on `observation_indices = [0]` in the released GR-1 data configs, not on the paper.
- **GR00T dataset access:** `gr00t-n1-humanoid-pretrain`, `gr00t-n1-gr1-sim` and `gr00t-n1-neural-trajectories` are `private`. No public release of the 540k pretraining sim set was found; the public X-Embodiment-Sim set is the post-training data.
- **OXE subset types** come from the OXE spreadsheet's "Data Collect Method" (Human VR, Spacemouse or Keyboard). Plex may be simulation (robosuite).
- **RH20T teleoperation** comes from the project page ("A haptic device and a pedal ... to tele-operate"), not from the paper text I read.
- **Human video dataset entries** (Ego-Exo4D, Assembly101, EPIC-KITCHENS, HOI4D, HoloAssist) have summaries from GR00T §3.3 only. No links or sizes, because I did not open their papers.
- **DreamZero training hardware** "128 GPUs (type not stated)" comes from the released run configs (`global_batch_size 128`, `per_device_train_batch_size 1`, run name `...gpus128...`).
- **DreamZero new encoders = scratch:** inferred from "we introduce minimal additional parameters" (medium).
- **DreamZero post-training, YAM play and YAM video datasets** are typed `robot-teleop`. The paper says teleoperation only for the pretraining data, and implies it for the YAM transfer data ("data collection through teleoperation was infeasible" for one task).
- **DreamZero rgb count 3** comes from the AgiBot run config (`video.top_head`, `video.hand_left`, `video.hand_right`), not from the paper.
- `nvidia2026dreamzeroagibot` has no Wayback snapshot (validator warning).

## Candidate milestones

Not entered (no fitting capability id, or the cap of 3):

- GR00T N1, `bimanual-dexterity`: the pretrained checkpoint does a left-to-right hand-over before placing an object (76.6%, 15 trials, §4.4).
- GR00T N1, multi-robot coordination: two GR-1s hand over a cylinder and pour (82.5% after post-training, Table 3). No capability id.
- GR00T N1, training on video-model-generated trajectories: 827 h of neural trajectories in pretraining, +5.8 points on real GR-1 tasks from neural co-training (Fig. 9). No capability id.
- DreamZero, cross-embodiment transfer from video only: 12 min of human video or 20 min of YAM video raises unseen-task progress from 38.3% to 54.3% or 55.4% (Table 2). `cross-embodiment-control` does not fit, because the paper pretrains one checkpoint per robot.
- DreamZero, few-shot new-embodiment adaptation: 30 min (55 trajectories) of YAM play data (§5.1 Q5), qualitative only.
- DreamZero, `mobile-manipulation-unseen-homes`: evaluated in unseen environments with a mobile AgiBot G1, but the sites are not described as homes.
- DreamZero, a real-time 14B video-model policy at 7 Hz on two GB200s. No capability id.

## Evals not entered

GR00T N1 simulation results (GR00T-N1-2B post-trained per benchmark; success rate %; 100 trials; maximum of the last 5 checkpoints, saved every 500 steps; §4.3):

| Benchmark (protocol) | Demos per task | GR00T-N1-2B | Diffusion Policy | Source |
|---|---|---|---|---|
| RoboCasa Kitchen, 24 atomic tasks, Panda, 3 cameras | 30 | 17.4 | 14.7 | Table 4 |
| RoboCasa Kitchen | 100 | 32.1 | 25.6 | Table 2, Table 4 |
| RoboCasa Kitchen | 300 | 49.6 | 43.2 | Table 4 |
| DexMimicGen cross-embodiment suite, 9 tasks | 30 | 29.6 | 23.7 | Table 4 |
| DexMimicGen | 100 | 58.5 (Table 4) / 66.5 (Table 2) | 46.9 / 56.1 | Tables 2 and 4 (conflict) |
| DexMimicGen | 300 | 74.2 | 68.4 | Table 4 |
| GR-1 Tabletop, 24 tasks, head camera | 30 | 43.2 | 21.3 | Table 4 |
| GR-1 Tabletop | 100 | 50.0 | 32.7 | Table 2, Table 4 |
| GR-1 Tabletop | 300 | 49.3 | 40.4 | Table 4 |
| Average of the three, 100 demos | 100 | 45.0 | 33.4 (BC-Transformer 26.4) | Table 2 |
| RoboCasa with neural-trajectory co-training (3k per task) | 30 / 100 / 300 | +4.2 / +8.8 / +6.8 points | | §4.4, Fig. 9 |

Other GR00T real-world numbers (Table 3, full data / 10% data): Pick-and-Place 82.0 / 35.0, Articulated 70.9 / 62.0, Industrial 70.0 / 31.0, Coordination 82.5 / 50.0. With neural-trajectory co-training on real GR-1: +5.8 points over 8 tasks (10% data, IDM labels; Fig. 9).

DreamZero results not entered:

- DROID-Franka seen tasks (Fig. 8): bars only, no numbers in the text.
- Post-training on shirt folding, fruit packing and table bussing (Fig. 10): bars only; the text says it beats VLAs "by 10% on average task progress".
- Table 3: four-step DreamZero 83% ± 6.1 (350 ms); one-step DreamZero 52% ± 10.2 (150 ms); table bussing, post-trained.
- Table 4 ablations (PnP Easy, 50K steps, batch 32): repetitive data 33%, diverse data 50%; 5B backbone (Wan2.1-I2V-5B per §4.1) 21%; bidirectional 50% ± 14.4; VLA rows conflict (see Conflicts).
- Per-task unseen results quoted in the text: Remove Hat from Mannequin 85.7%, Shake Hands 59.2% (§5.1 Q2).
- Simulation: Genie Sim 3.0 "non-trivial performance" with no number (§1 footnote); PolaRiS DROID-sim support. The code README claims #1 on MolmoSpaces and RoboArena (org-posted, no number). Nothing for SimplerEnv, RoboTwin, RoboCasa or RLBench.

## Open questions

1. Should header-summed parameter counts from released weights be allowed (as `reported` with a file locator, or as a new status)? That would fill GR00T's component params.
2. Should the validator accept subtraction formulas in `derived` (it currently sum-checks any formula without `/ * × ÷`)?
3. Should DreamZero-Flash be its own `variant` model entry (different training noise schedule, 1-step inference, the 7 Hz headline)? Kept inside `dreamzero` for now.
4. Should DreamZero-DROID and DreamZero-AgiBot be separate entries? They share architecture and size, so PLAN §2.3 rule 3 does not require it.
5. Should GR00T's post-training stage get a dataset entry for the real GR-1 task data (no total size given) or the public X-Embodiment-Sim post-training set?
6. `agibot-g1` is categorized `humanoid` by its owner; DreamZero describes it as a mobile bimanual manipulator.
7. NVIDIA's publication page credits GR00T N1 with 1X humanoid results that the paper lacks. Add `1x-neo` or similar only if another source confirms it.
