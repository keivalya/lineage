# Parameters, chunk, control rate and weights: NVIDIA, Google and Physical Intelligence (2026-11-28)

Pass brief: `research-logs/PARAMS-PASS.md`. Every value below was read in this session from the source and locator given. "—" means no official source states it; those fields were left out of the data file (not marked undisclosed).

## Results

| Model | Params (source, locator) | Chunk / execute (source) | Control rate (source) | Weights URL | Not found |
|---|---|---|---|---|---|
| gr00t-n1-5 | 2,724,163,520 (`nvidia2025gr00tn15`, safetensors metadata: total). Note: repo name and README table say "3B". | 16 (`nvidia2025gr00tn15`, config.json: action_horizon); execute 8, medium (`nvidia2025isaacgr00treleases`, n1.5-release SO-100 example) | ≤50 Hz, medium (`nvidia2025isaacgr00treleases`, n1.5-release examples/SO-100/eval_lerobot.py: `time.sleep(0.02)`) | https://huggingface.co/nvidia/GR00T-N1.5-3B | Control rate for NVIDIA's own N1.5 robots |
| gr00t-n1-6 | 3,286,608,832 (`nvidia2025gr00tn163b`, safetensors metadata: total). Note: README says "3B parameters". | 16, medium (`nvidia2025gr00tn163b`, processor_config.json: gr1 delta_indices); execute 8, medium | 30 Hz, medium (`nvidia2025isaacgr00treleases`, n1.6-release SO100 eval loop) | https://huggingface.co/nvidia/GR00T-N1.6-3B | Control rate for YAM, AgiBot and G1 experiments |
| gr00t-n1-7 | 3B, medium (`nvidia2026gr00tn17` blog: "3B-parameter"). Checkpoint metadata 3,144,016,000; card states 3,000,000,000. | 40 (`nvidia2026gr00tn173b`, config.json: action_horizon; processor_config.json: max_action_horizon); execute 8, medium | 30 Hz, medium (`nvidia2025isaacgr00treleases`, n1.7-release SO100 eval loop) | https://huggingface.co/nvidia/GR00T-N1.7-3B | Control rate for G1, YAM and AgiBot experiments |
| gr00t-2 | 2B, medium (`nvidia2026gr00t2whitepaper`, §2: "single 2B-parameter transformer"; excludes frozen Wan 2.1 VAE and Cosmos-Reason1 encoder) | 48 (`nvidia2026gr00t2whitepaper`, App. I.1); execute 30, medium (App. G.2, Table 21) | 30 Hz, medium (App. G.2, Table 21: "1.6 s at 30 Hz") | — (project page: code "Available in December"; no weights on HF) | Weights, code |
| cosmos-policy | 2B (`nvidia2026cosmospolicyaloha`, README: Number of model parameters) | 50, execute 50 (`kim2026cosmospolicy`, §5.1, ALOHA) | 25 Hz (`kim2026cosmospolicy`, §5.1; card config.json: control_frequency_hz) | https://huggingface.co/nvidia/Cosmos-Policy-ALOHA-Predict2-2B | Exact count (.pt checkpoint, no safetensors metadata) |
| pi-star-06 | — | — | 50 Hz (`pi2025pistar06`, §V-A) | — (closed) | Total params (paper gives only Gemma 3 4B VLM and 860M action expert), chunk length, weights |
| pi07 | about 5B (`pi2026pi07`, §IV: "about 5B total parameters") | 50 (`pi2026pi07`, §VI-B); executes 15 or 25 per chunk (§VII), not stored | 50 Hz (`pi2026pi07`, §VIII; UR5e at 20 Hz) | — (closed) | Single executeSteps value, weights |
| rt-1 | 35M (`brohan2022rt1`, §1) | 1, execute 1, medium (`google2022rt1code`, transformer_network.py: TransformerNetwork.call) | 3 Hz (`brohan2022rt1`, §4) | https://github.com/google-research/robotics_transformer/tree/master/trained_checkpoints/rt1main (TF SavedModel on GitHub, not HF) | — |
| rt-1-x | 35M, medium (`oneill2023open`, §IV-B for RT-1 + Fig. 3 caption "same network architecture") | 1, execute 1, medium (`gdm2024oxerepo`, README: RT-1-X Model checkpoint) | 3 Hz, medium (`gdm2024oxerepo` README "assuming ... three hertz"; `oneill2023open` §IV-C "3-10 Hz") | https://storage.googleapis.com/gdm-robotics-open-x-embodiment/open_x_embodiment_and_rt_x_oss/rt_1_x_tf_trained_for_002272480_step.zip (official GCS bucket, from the repo's inference colab) | Separate RT-1-X param count |
| rt-2-x | 55B (`oneill2023open`, Table I) | 1, execute 1, medium (`brohan2023rt2project`, Approach Overview) | ≥3 Hz ("3-10 Hz"), low (`oneill2023open` §IV-C; `brohan2023rt2` §3.3 "1-3 Hz") | — (never released) | Per-robot rate, weights, code |
| rt-2-palm-e | 12B (`brohan2023rt2`, §4) | 1, execute 1, medium (`brohan2023rt2project`, Approach Overview) | — | — (never released) | Control rate (§3.3 gives rates only for 55B and 5B PaLI-X) |
| saycan | — | — | — | — | Params of the BC policies and value functions (PaLM 540B is frozen, external); control rate; chunk. Added `links.code` = https://github.com/google-research/google-research/tree/master/saycan (official tabletop-simulation version only, per say-can.github.io "Open Source") |
| gemini-robotics | — | — (chunks are used, length not stated) | 50 Hz (`gdm2025geminirobotics`, §3.1: "effective control frequency is 50Hz") | — (closed) | Params, chunk length |
| gemini-robotics-on-device | — | — | — | — (trusted testers only) | Nothing numeric in the blog or the official model card PDF (storage.googleapis.com/deepmind-media/Model-Cards/Gemini-Robotics-On-Device-Model-Card.pdf). Follow-up: backbone corrected (Conflicts item 3). |
| gemini-robotics-2 | — | — | — | — (early-access partners) | Nothing numeric in the announcement blog. Follow-up: backbone set to undisclosed (Conflicts item 4). |

Code links added: Isaac-GR00T at tags n1.5-release, n1.6-release, n1.7-release; NVlabs/cosmos-policy; google-deepmind/open_x_embodiment (RT-1-X); google-research/google-research/saycan. RT-1 already had its code link.

Licenses added: gr00t-n1-5 (NVIDIA License non-commercial weights; Apache-2.0 code), gr00t-n1-6 (NVIDIA License non-commercial for weights and the n1.6-release code; medium), gr00t-n1-7 (NVIDIA Open Model License weights; Apache-2.0 code), cosmos-policy (NSCLv1 weights; Apache-2.0 code), rt-1 (Apache-2.0), rt-1-x (Apache-2.0 software / CC-BY-4.0 other materials; medium).

## Other official checkpoints (not linked)

- GR00T N1.6: GR00T-N1.6-bridge, -fractal, -BEHAVIOR1k, -G1-PnPAppleToPlate, -DROID (nvidia org).
- GR00T N1.7: GR00T-N1.7-LIBERO, -DROID, -SimplerEnv-Bridge, -SimplerEnv-Fractal.
- Cosmos Policy: Cosmos-Policy-LIBERO-Predict2-2B (chunk 16), Cosmos-Policy-RoboCasa-Predict2-2B (chunk 32, execute 16), Cosmos-Policy-ALOHA-Planning-Model-Predict2-2B (planning model used with the ALOHA policy).
- RT-1: trained_checkpoints/rt1multirobot and rt1simreal in the same repo.
- RT-1-X: JAX checkpoint at gs://gdm-robotics-open-x-embodiment/open_x_embodiment_and_rt_x_oss/rt_1_x_jax.

## New sources

- `nvidia2025gr00tn163b` (model-card, HF nvidia/GR00T-N1.6-3B @ d0814e7)
- `nvidia2026gr00tn173b` (model-card, HF nvidia/GR00T-N1.7-3B @ 373d34e)
- `nvidia2025isaacgr00treleases` (code, Isaac-GR00T tags n1.5/n1.6/n1.7-release)
- `nvidia2026gr00t2whitepaper` (tech-report, GR00T 2 white paper PDF)
- `nvidia2026cosmospolicyaloha` (model-card, HF nvidia/Cosmos-Policy-ALOHA-Predict2-2B @ 68e3f92)
- `nvidia2026cosmospolicycode` (code, NVlabs/cosmos-policy @ 18a2acc)
- `google2022rt1code` (code, google-research/robotics_transformer @ 4569641)
- `nvidia2025world` (paper, arXiv 2511.00062, Cosmos-Predict2.5; follow-up)
- `gdm2025geminiroboticsondevicecard` (model-card, Gemini Robotics On-Device model card PDF; follow-up)

New foundation (follow-up): `cosmos-predict2-5-2b`.

Edited existing sources (follow-up, on request): `nvidia2026gr00t2` (title), `nvidia2025gr00tn16` (date 2025-12-15).

Reused: `nvidia2025gr00tn15`, `nvidia2026gr00tn17`, `kim2026cosmospolicy`, `pi2025pistar06`, `pi2026pi07`, `brohan2022rt1`, `oneill2023open`, `gdm2024oxerepo`, `brohan2023rt2`, `brohan2023rt2project`, `gdm2025geminirobotics`.

## Decisions

1. **GR00T N1.5 and N1.6 params** use the exact safetensors totals. No paper or blog states a count; the "3B" in the repo name and README table is a rounded label, recorded in the note.
2. **GR00T N1.7 params** use the blog's "3B" (blog outranks the model card), with `confidence: 'medium'`. The safetensors metadata total (3,144,016,000) is 311,164,928 below the shard-header sum (3,455,180,928); that gap equals one 151,936 × 2,048 matrix, the size of both `lm_head.weight` and `embed_tokens.weight`, which suggests the metadata counts tied embeddings once.
3. **GR00T N1.x control rate** comes from the SO-100 real-robot example loops (the only execution loops in the repo), at `medium`. NVIDIA publishes no control rate for its humanoid experiments. N1.5 sleeps 0.02 s after each action, so it is stored as `at-most` 50 Hz.
4. **GR00T N1.6 chunk** varies by embodiment (8 to 32; config max 50). Stored 16 for GR1, the README quick-start embodiment, at `medium`. N1.7 uses 40 for every pretraining embodiment.
5. **GR00T 2** main setup is YAM/Dexter (48-action horizon, 30 of 48 executed, 30 Hz). Turbo on G1 (80-action horizon, SONIC at 50 Hz) is in the notes. The 2B count covers only the joint transformer.
6. **Cosmos Policy** main setup is ALOHA, the paper's only real robot and the only one with a control rate; weights link points to the ALOHA checkpoint to match.
7. **π\*0.6 params not stored.** The paper gives a Gemma 3 4B VLM and an 860M action expert but no total, and a tier C entry has no components to derive from. A π0.6 model card PDF exists (website.pi-asset.com/pi06star/PI06_model_card.pdf, cited by the paper as [6] without a URL); it describes π0.6, not π\*0.6, gives no total either, and I could not confirm the host is official, so I did not use it.
8. **openpi** (main 215abfb) has no π0.6, π\*0.6 or π0.7 config, so nothing from it was used.
9. **RT-1 and RT-1-X weights** are not on Hugging Face. I linked the official GitHub checkpoint folder (RT-1) and the official GCS zip used by the OXE inference colab (RT-1-X). Flag if `links.weights` must be Hugging Face only.
10. **Token VLAs (RT-1, RT-1-X, RT-2-X, RT-2-PaLM-E)** get chunk 1 and executeSteps 1 at `medium`, following the existing rt-2 entry.
11. **RT-2-X control rate** stored as at-least 3 Hz ("3-10 Hz") at `low`, because RT-2 §3.3 says the 55B model runs at 1–3 Hz.

## Conflicts with existing data

Items 1–6 were fixed in a follow-up on the coordinator's request; 7–9 stay as recorded.

1. **gr00t-2 backbone** (fixed): was Cosmos-Predict2-2B. Now Cosmos-Predict2.5-2B (`nvidia2026gr00t2whitepaper` §2: "GR00T 2 is built on Cosmos-Predict2.5-2B"), with `ref: 'cosmos-predict2-5-2b'`. New foundation `data/foundations/cosmos-predict2-5-2b.ts` (date 2025-10-28 arXiv v1, 2B from the abstract, NVIDIA Open Model License) from the new source `nvidia2025world` (arXiv 2511.00062). No parent relation: the Cosmos-Predict2.5 paper compares only with Cosmos-Predict1 and never mentions Cosmos-Predict2. The tests/tree.test.ts edge `cosmos-predict2-2b → gr00t-2` now fails as expected; the new edge is `cosmos-predict2-5-2b → gr00t-2`. The `cosmos-predict2-2b` foundation summary still lists GR00T 2 among its users (not my file).
2. **nvidia2026gr00t2 title** (fixed): now "GR00T 2: Scaling Robot Foundation Models for Generalization, Dexterity, and Adaptation" (page `<title>` and white paper). gr00t-2 `links.paper` now points to the white paper PDF, which the page links as "Paper".
3. **gemini-robotics-on-device backbone** (fixed): was Gemini 2.0. Now `{ family: 'vlm', name: 'On-device Gemma models' }` with no ref, from the new source `gdm2025geminiroboticsondevicecard` (model card, Model Information: "model based on our on-device Gemma models"). The card names no Gemma size.
4. **gemini-robotics-2 backbone** (fixed): was Gemini 2.5. Now `undisclosed`, with the announcement post as the checked source. Note: the DeepMind VLA model page (deepmind.google/models/gemini-robotics/vla/) now titles the current model "Gemini Robotics 2.5" and also names no backbone. The `gemini-2-5` foundation summary still says it underlies the Gemini Robotics 2 generation (not my file).
5. **gr00t-n1-6 backbone** (fixed): was Cosmos-Reason-2B. Now `{ family: 'vlm', name: 'Internal NVIDIA Cosmos-2B VLM variant (nvidia/Eagle-Block2A-2B-v2)' }`, no ref, from the research page ("We use an internal NVIDIA Cosmos-2B VLM variant.") and HF config.json `model_name`. Summary, delta and lineage delta were updated to match. The N1.6 model card body still describes SigLIP2 + T5 and cites Eagle 2.5 (stale text on NVIDIA's side).
6. **gr00t-n1-6 date** (fixed): now 2025-12-15 (research page header). HF repo creation 2025-12-01 is in the note, as it does not prove public release; Wayback's first HF capture is 2025-12-22 and the GitHub "GR00T N1.6 Release (#456)" commit is 2025-12-16 01:18 UTC. The `nvidia2025gr00tn16` source date was also corrected from 2025-12-01 to 2025-12-15.
7. **gr00t-n1-5 summary** says "3B" (NVIDIA's name); the totalParams note records the 2,724,163,520 checkpoint count. No change.
8. **Isaac-GR00T n1.6-release license**: LICENSE file is the non-commercial NVIDIA License while the README License block at the same tag shows Apache-2.0.
9. **GR00T 2 project page vs white paper on Turbo**: the page calls Turbo "a smaller joint video–action transformer (2B parameters)"; the white paper says Turbo "keeps the 2B transformer" and changes only the VAE.

## Verify

- Whether `links.weights` may point to non-Hugging Face official checkpoints (RT-1 GitHub, RT-1-X GCS).
- Whether SO-100 example loops should stand in for GR00T N1.x control rate, or the field should stay empty until NVIDIA reports a humanoid rate.
- π0.6 model card host (website.pi-asset.com): confirm it is Physical Intelligence's asset domain before citing it anywhere.

## Evals not entered

None collected in this pass (out of scope).
