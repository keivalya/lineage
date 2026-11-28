# Verify

Facts we believe but could not source, conflicts between sources, and judgment calls to check by hand. Every item here is stored as `undisclosed` or carries a note and medium confidence in the data; nothing was filled from memory.

Compiled on 2026-11-28 from the Verify sections of each research log. Fix the data file, then delete the item.

## Registries (datasets and benchmarks)

Source log: `research-logs/registries.md`

- `libero-demos` embodiment: Franka Panda comes from the environment wrapper's default (`robots=["Panda"]`); the paper text does not name the arm. Check the LIBERO paper figures or appendix.
- `open-x-embodiment` license: the README's CC-BY 4.0 clause covers "all other materials"; it is not explicit that every constituent dataset is under it.
- `rt-1-robot-data` license: left undisclosed; no explicit license found in the RT-1 paper or the OXE README.
- `ego4d` access: stored as `public` because the paper says "publicly available under an Ego4D license"; check whether access needs a signed agreement and whether that should be `partial`.
- `agibot-world` figures come from arXiv v5 (2026-10-20); earlier versions may give smaller counts. The dataset's first public release may predate the paper.
- `open-x-embodiment` scenes (~300) come from the DROID paper, not the OXE paper.
- `libero/90`: rollouts per task for LIBERO-90 are not fixed by any source I read.
- SimplerEnv visual matching multiplies trials by tuned arm colours (Google Robot) and seeds (Octo), so trial counts differ by policy; not encoded.

## Google DeepMind

Source log: `research-logs/google.md`

Fields set to `undisclosed` or interpreted, for a human check:

- Whether ViT-22B was frozen during RT-2 co-fine-tuning. RT-2 is silent; PaLI-X freezes it for downstream fine-tuning.
- RT-2 training hardware, accelerator hours and tokens. None are stated; only the inference service is described.
- The input image resolution RT-2 used. PaLI-X trains at 224, 448, 672 and 756 px; RT-2 doesn't say which.
- Camera placement on the RT-2 robot. Neither RT-2 nor its project page states it.
- The number of RT-1 episodes in RT-2's co-fine-tuning mixture. RT-2 doesn't give one; RT-1 reports about 130k.
- Whether RT-2 inference overlaps with action execution (async), and its per-query latency.
- The project page's publication date, stored at month precision as `2023-07`.
- That everydayrobots.com is the right org URL. It's taken from the RT-1 footnote and may no longer resolve.
- The RT-1 code license. I didn't check the repo, and the license isn't entered (Tier C).

## Open generalists

Source log: `research-logs/open-generalists.md`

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

## Physical Intelligence

Source log: `research-logs/pi.md`

Fields marked undisclosed after checking the listed sections:

- π0: whether inference is asynchronous (App. A-D says only that chunks run open-loop). I believe PI's later real-time-chunking work describes π0 inference as synchronous, but I did not open it; check it. Also pre-training hardware, GPU-hours and batch size; all post-training compute; the amount of OXE data.
- π0-FAST: execute steps (only the DROID policy's 8 or 15 of 15 is given), async, temporal ensembling, action space, and absolute pre-training steps, GPU-hours, hardware and batch (only "5x fewer GPU hours than π0").
- π0.5: execute steps, latency, inference hardware, async, temporal ensembling, every mixture share except MM, every amount except MM's ~400 h, batch, hardware and GPU-hours for both stages, and which FAST tokenizer was used (FAST+ or one fitted to its own data).
- The 428M SigLIP count is the SoViT-400m/14 classifier (SoViT Table 1). PaliGemma's SigLIP image tower has the same shape (openpi siglip.py: width 1152, depth 27, mlp 4304), but no PI or Google paper prints its exact count. The PaliGemma vocabulary is 257,152 (openpi gemma.py) against Gemma's 256k, so the embedding is slightly larger than the Gemma report's figure.
- Whether the openpi `pi0_base` and `pi0_fast_base` checkpoints are exactly the paper models (the README says they are "pre-trained on 10k+ hours of robot data").

## NVIDIA

Source log: `research-logs/nvidia.md`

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
