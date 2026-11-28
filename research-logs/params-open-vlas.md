# Params, chunk, control rate and weights pass: open VLAs (2026-11-28)

Scope: `openvla-oft`, `cogact`, `spatialvla`, `smolvla`, `x-vla`, `univla`, `lapa`, `vlanext`, `worldvla`, `hybridvla`, `molmoact`, `roboflamingo`, `discrete-diffusion-vla`, `octo-small`. Follows `PARAMS-PASS.md` and `CONTRACT.md`. Every value below was read in this session from the arXiv HTML of the paper, the Hugging Face API (`?expand[]=safetensors`) and raw model cards, or GitHub files via `gh api`.

## Results

| Model | Params (source) | Chunk (source) | Control rate (source) | Weights | Not found |
|---|---|---|---|---|---|
| openvla-oft | 7.5B, medium (paper §VI-D; card safetensors 7,541,237,184 for the VLM, plus 151M action head and 17M proprio projector per Table IV) | 8, execute 8 (Table IV; `prismatic/vla/constants.py` LIBERO). ALOHA OFT+ uses 25 | 25 Hz, medium (§VI-A; `aloha/constants.py: DT = 0.04`). ALOHA OFT+ setup; no LIBERO rate given | https://huggingface.co/moojink/openvla-7b-oft-finetuned-libero-spatial | LIBERO control rate |
| cogact | 7.6B (§4.1, default DiT-Base) | 16 (card Uses; §3.2 current + N=15 future) | 5 Hz, medium (App. A.2: Realman data subsampled to 5 Hz; not a stated execution rate) | https://huggingface.co/CogACT/CogACT-Base | Safetensors count (.pt checkpoint); SIMPLER rate |
| spatialvla | 3.5B, medium (§IV-A; checkpoint 4,027,854,731 incl. ZoeDepth) | 4 (§IV; card `processor_config.json: action_chunk_size`) | 10 Hz, medium (App. D: Franka demos sampled at 10 Hz; model runs about 20 Hz on a 4090) | https://huggingface.co/IPEC-COMMUNITY/spatialvla-4b-224-pt | Execution rate |
| smolvla | 450M (§4.3; card safetensors 450,046,176) | 50, execute 50 real-world (§4.3; lerobot `configuration_smolvla.py`) | 30 Hz, medium (lerobot `configs/dataset.py: fps = 30`, `lerobot_record.py: CycleTimer(cfg.dataset.fps)`; card uses lerobot-record; SO-100 eval datasets are 30 fps) | https://huggingface.co/lerobot/smolvla_base | Paper states no rate |
| x-vla | 0.9B (§1; card safetensors 879,738,545) | 30 (§4.2.2 "30 anchor points" over 4 s; card `config.json: num_actions`) | not found | https://huggingface.co/2toINF/X-VLA-Pt | Control rate |
| univla | 7,541,237,184 (card safetensors; paper gives no total) | 12 (§IV-A3; `run_libero_eval.py: window_size`) | 10 Hz, medium (§IV-A3 closed-loop inference frequency; deployment script temporally aggregates and returns one action per call) | https://huggingface.co/qwbu/univla-7b | Card has no Wayback snapshot |
| lapa | 7B (§4.2; card "LAPA has 7B parameters") | not found | not found | https://huggingface.co/latent-action-pretraining/LAPA-7B-openx | Chunk, rate (released checkpoint outputs latent actions) |
| vlanext | not found | 8 (§III-A; `config/VLANeXt-B_config.yaml: future_len`) | not found | https://huggingface.co/DravenALG/VLANeXt | Params (no total in paper; .pt checkpoints), rate |
| worldvla | not found | 5 (§4.1; LIBERO-Long uses 10) | not found | https://huggingface.co/Alibaba-DAMO-Academy/WorldVLA | Params, rate |
| hybridvla | not found | 1, medium (§4.1 "without employing action chunking") | not recorded (see Decisions) | https://pan.baidu.com/s/134S9y8UwoNlyw3yUKozbRw?pwd=1spu (official, Baidu Pan) | Params |
| molmoact | 8,119,417,808 (card safetensors, MolmoAct-7B-D; Table 3 components 383M + 121M + 7.6B) | 8, execute 8, medium (Table 7, LIBERO post-training) | not found | https://huggingface.co/allenai/MolmoAct-7B-D-0812 | Rate; chunk for pre/mid-trained checkpoint |
| roboflamingo | 3B, medium (Table 2, M-3B; main results use M-3B-IFT per §5.2) | 1, medium (§4.3 LSTM head; §5.5) | not found | https://huggingface.co/robovlms/RoboFlamingo | Rate (CALVIN sim) |
| discrete-diffusion-vla | not found | 8 (App. B; code `constants.py` LIBERO). Bridge 3, real robot 12 | 9.69 Hz, medium (§4.6 "control frequency"; Table 9 lists it as Latency (Hz)) | none | Params, weights |
| octo-small | 27M (§III-E; card) | 4 (card; `config.json: pred_horizon`), execute 1 medium (TemporalEnsembleWrapper) | 5 Hz, medium (`examples/04_eval_finetuned_on_robot.py: STEP_DURATION = 0.2`) | https://huggingface.co/rail-berkeley/octo-small (already set) | Safetensors count (JAX checkpoint) |

Code links added: moojink/openvla-oft, microsoft/CogACT, SpatialVLA/SpatialVLA, huggingface/lerobot, 2toinf/X-VLA, OpenDriveLab/UniVLA, LatentActionPretraining/LAPA, DravenALG/VLANeXt, alibaba-damo-academy/WorldVLA, PKU-HMI-Lab/Hybrid-VLA, allenai/molmoact, RoboFlamingo/RoboFlamingo, Liang-ZX/DiscreteDiffusionVLA. Each came from the paper, the arXiv comment, the project page or the model card.

Licenses added: MIT (openvla-oft, cogact, spatialvla, lapa, hybridvla, roboflamingo), Apache-2.0 (smolvla, x-vla, univla, worldvla, molmoact), NTU S-Lab License 1.0 (vlanext), All rights reserved (discrete-diffusion-vla, custom LICENSE on the `libero` branch).

## Other checkpoints (not linked)

- openvla-oft: `moojink/openvla-7b-oft-finetuned-libero-{object,goal,10}` and `-libero-spatial-object-goal-10` (all 7,541,237,184 in safetensors). No ALOHA checkpoint on the Hub.
- cogact: `CogACT/CogACT-Small`, `CogACT/CogACT-Large`.
- spatialvla: `IPEC-COMMUNITY/spatialvla-4b-mix-224-pt` (same count), `-224-sft-bridge`, `-224-sft-fractal`.
- smolvla: `lerobot/smolvla_libero`, `_metaworld`, `_robotwin`, `_robocasa` and other 2026 fine-tunes.
- x-vla: `2toINF/X-VLA-{WidowX,Libero,Calvin-ABC_D,Google-Robot,RoboTwin2,SoftFold,VLABench,AgiWorld-Challenge}`, PEFT variants, `X-VLA-Pt-Auto-action-space`.
- univla: `qwbu/univla-7b-bridge-pt`, `-human-pt`, `-224-sft-{libero,calvin,r2r,simpler-bridge}`, `univla-latent-action-model`.
- lapa: `latent-action-pretraining/LAPA-7B-Bridgev2`, `LAPA-7B-Sthv2`.
- worldvla: subfolders `model_256/*` and `model_512/*` per LIBERO suite inside one repo. The WorldVLA GitHub README now points to the successor `Alibaba-DAMO-Academy/RynnVLA-002`.
- molmoact: `allenai/MolmoAct-7B-O-0812` (7,656,630,272), `MolmoAct-7B-D-Pretrain-0812` (8,119,417,808), LIBERO fine-tunes.
- roboflamingo: one repo with MPT-3B, MPT-IFT-3B, 4B, IFT-4B, 9B and co-finetune checkpoints (ABCD to D).
- octo-small: `rail-berkeley/octo-small-1.5`.
- hybridvla: pretrained and simulation-finetuned checkpoints on Baidu Pan only (README "We release our pretrained model's parameters"): https://pan.baidu.com/s/134S9y8UwoNlyw3yUKozbRw and https://pan.baidu.com/s/1f5zpPKoAJDRIHFIH602Bqg.

## Decisions

- **Main setup vs released weights.** openvla-oft stores the LIBERO chunk (8) because the released checkpoints are LIBERO, but the only rate the paper gives is ALOHA OFT+ at 25 Hz with 25-step chunks. Both are noted; Hz is medium.
- **Dataset rates as control rate.** cogact (5 Hz), spatialvla (10 Hz) and smolvla (30 Hz) carry dataset or recording rates that the sources don't tie to execution in the paper, so they are medium with a note saying what the number is.
- **Inference rate read as control rate.** univla (10 Hz) and discrete-diffusion-vla (9.69 Hz) are inference rates the papers present as closed-loop or control frequency; medium.
- **HybridVLA control rate left out.** Table 2's column is "Infer. speed" (6.1 Hz for 7B, 9.4 Hz for HybridVLA-dif, 12.3 Hz for 2.7B) on RLBench, whose data use keyframe sampling. The text calls these "control frequencies", but actions reach the simulated robot through keyframe execution, so the number isn't the control rate.
- **Params not inferred.** HybridVLA "7B" and "2.7B" name the LLM size, not the total (Table 2 caption). WorldVLA's checkpoint index gives only `total_size` in bytes (14,026,317,824) and no parameter count; I did not convert bytes to parameters. VLANeXt gives backbone names only.
- **RoboFlamingo weights URL.** The project page links `huggingface.co/roboflamingo/RoboFlamingo`, which now redirects to `robovlms/RoboFlamingo` (same repo, created 2023-11-02). I stored the current URL.
- **Discrete Diffusion VLA code.** The paper links no code. `Liang-ZX/DiscreteDiffusionVLA` belongs to the first author (GitHub name Zhixuan Liang) and its README presents itself as the paper's implementation; no weights are released.
- **MolmoAct chunk.** The 8-step chunk is the post-training setting; the paper states no chunk for the released pre- or mid-trained checkpoints.
- **HybridVLA weights.** Set to the official Baidu Pan link for the pretrained checkpoint, as the README gives it (with its `pwd` extraction code), after the lead confirmed non-Hugging Face official hosts are fine.

## Conflicts with existing data (fixed in the follow-up)

1. **x-vla backbone.** The entry said `PaliGemma 3B` (`paligemma-3b`). The paper (§4.1) uses "Florence-Large" as the VLM encoder, and the card's `base_model` is `microsoft/Florence-2-large`. Fixed: `facets.backbone` now points to the new foundation `florence-2-large` (Florence-2 paper §6.1: 771M; checkpoint 776,721,497). x-vla has no components, so no labels named PaliGemma.
2. **vlanext backbone and alias.** The entry said `Qwen3-VL-4B` with alias `VLANeXt-L`. Fixed: `facets.backbone` is now Qwen3-VL-2B (new foundation `qwen3-vl-2b`, cited to §III-A, §V-A and `VLANeXt-B_config.yaml: lmm_path`); `VLANeXt-L` is dropped from the aliases (now `VLANeXt-B`, `VLANeXt Base`, `VLANeXt Family`) and recorded in the backbone note as the 4B variant. The paper's base VLANeXt uses Qwen3-VL-2B (§III-A: "we use Qwen3-VL-2B as an effective and efficient choice"; §V-A); Qwen3-VL-4B is VLANeXt-L. The repo README also lists VLANeXt (Base/B) as Qwen3-VL-2B. The Hub repo `DravenALG/VLANeXt` (created 2025-12-02) predates the family paper and does not say which variant its LIBERO checkpoints are.
3. **Short author lists in existing paper sources** compared with arXiv: li2024cogact 8 of 18, zheng2025xvla 4 of 15, bu2025univla 5 of 8, wu2026vlanext 1 ("VLANeXt Team") of 9, cen2025worldvla 5 of 12, liu2025hybridvla 6 of 15, lee2025molmoact 7 of 19, li2023roboflamingo 9 of 12, liang2025discretediffusionvla 4 of 12. CONTRACT asks for every author. Fixed: all nine now carry the full arXiv author list in arXiv order (from `arxiv.org/bibtex/<id>`), with the BibTeX `author` field kept in sync. bu2025univla also had a wrong name (`Shentao Yang`; arXiv has Shenyuan Gao).
4. **wu2026vlanext title** (not changed): arXiv's current version (v6) is titled "VLANeXt Family: A Systematic Study of VLA Models from Core Recipes to Emerging Paradigms"; the source keeps the v1 title "VLANeXt: Recipes for Building Strong VLA Models".

## Verify

- spatialvla: 3.5B in the paper vs 4,027,854,731 in the checkpoint; the checkpoint includes ZoeDepth (647 `zoe` keys in `model.safetensors.index.json`).
- openvla-oft: whether 7.5B is the right headline for the OFT policy, since the action head and proprio projector add about 0.17B.
- discrete-diffusion-vla: whether 9.69 Hz is a control rate or a chunk inference rate (Table 9 header "Latency (Hz)").
- smolvla: the 30 Hz comes from current lerobot code (commit 712d75a), which postdates the paper.

## Sources created

`kim2025openvlaoftcode`, `kim2025openvlaoftliberospatialcard`, `cogact2024cogactbasecard`, `ipec2025spatialvla4bcard`, `huggingface2025smolvlabasecard`, `huggingface2024lerobotcode`, `zheng2025xvlaptcard`, `bu2025univla7bcard`, `bu2025univlacode`, `ye2024lapa7bopenxcard`, `wu2025vlanextcard`, `wu2026vlanextcode`, `cen2025worldvlacard`, `liu2025hybridvlacode`, `allenai2025molmoact7bdcard`, `li2023roboflamingocard`, `liang2025discretediffusionvlacode`, `octomodels2023octosmallcard`.

Follow-up: `xiao2023florence2`, `microsoft2024florence2largecard`, `qwen2025qwen3vl2binstructcard`; foundations `data/foundations/florence-2-large.ts` and `data/foundations/qwen3-vl-2b.ts` (a `variant` of `qwen3-vl-4b`, per Qwen3-VL §2).

`bu2025univla7bcard` has no archive URL because the Wayback Machine has no snapshot (validate warns).

## Checks

- `pnpm validate --only <14 model ids>,<18 source ids>`: 0 errors, 1 warning (the univla card archive).
- `pnpm exec tsc --noEmit`: passes.
- Follow-up: `pnpm validate --only` on every touched model, source and foundation: 0 errors, 0 warnings; full `pnpm validate`: 0 errors; tsc passes.

## Follow-up: parameter counts read from checkpoint headers (2026-11-28)

For open models whose sources state no total, the official Hugging Face checkpoints were checked by reading only the safetensors headers (byte ranges, no weight download) and summing tensor shapes.
- WorldVLA (Alibaba-DAMO-Academy/WorldVLA @ 5952d61): base_model and every LIBERO checkpoint hold 7,013,158,912 BF16 parameters. Recorded, medium confidence.
- Genie Envisioner (GE_base_fast/slow: 1,948,569,728 each) and NEO-VLA (stage2_backbone: 2,644,950,016) cover only the video or vision backbone; the action parts ship separately, so no total is recorded.
- VPP 2, mimic-video, τ0-WM, MolmoBot, VLANeXt and Action Images ship only .pt/.bin/.ckpt files; AIRoA-0 lists no weight files. Not countable without downloading full checkpoints.
