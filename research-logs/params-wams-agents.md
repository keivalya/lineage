# Params pass: world action models, agent harnesses, mini-VLA and pico-WAM (2026-11-28)

Scope: `unipi`, `vpp`, `vpp-2`, `genie-envisioner`, `gigaworld-policy`, `lingbot-va`, `light-wam`, `mimic-video`, `motus`, `action-images`, `code-as-policies`, `voxposer`, `rekep`, `maestro`, `cap-x`, `mini-vla`, `pico-wam`.

Follows `research-logs/PARAMS-PASS.md` and `research-logs/CONTRACT.md`. Every value below was read this session from the arXiv HTML paper, the official GitHub repository (`gh api` or a shallow clone), or the Hugging Face API and model card.

## Per-model results

| Model | Params (value · source) | Chunk / execute | Control rate | Weights | Not found / notes |
|---|---|---|---|---|---|
| unipi | undisclosed · `du2023unipi` App. A sizes modules only (T5-XXL 4.6B; 1.7B video diffusion + 1.7B temporal SR in sim; 1.7/1.7/1.4/1.2B real-world cascade) | — | — | none | The project page says the source code "cannot be released" and points to a separate open codebase (flow-diffusion/AVDC), so no `links.code`. No chunk or rate stated. |
| vpp | undisclosed · `hu2024vpp` §4.1 sizes only the SVD foundation (1.5B); `guo2025svdrobotcard` safetensors total 1,524,623,082 (video model only) | 10 · Table 13 (`10*7`) + `policy_conf/VPP_Calvinabc_train.yaml: act_seq_len` / execute 10 · `policy_conf/calvin_evaluate_all.yaml: multistep` | not set | https://huggingface.co/yjguo/svd-robot | §5.1 gives "7-10 Hz" on an RTX 4090, but that is the prediction rate before chunking ("action chunking ... to further improve the control frequency"), so it is not stored as `controlHz`. License MIT (`roboterax2025vppcode` LICENSE). |
| vpp-2 | undisclosed · `guo2026vpp2` §3 (Wan2.1-I2V-14B base) + §3.2 (0.9B action expert); no total | 32 · `configs/robodojo/train_100k.yaml: action_horizon` + model card / execute 24 · `policy/VPP2/deploy.yml: replan_steps` (RoboDojo) | not set | https://huggingface.co/Haodong082399/VPP2 | LIBERO executes 10 of 32 (model card). No control rate in paper, card or configs. License MIT (code); Wan assets keep upstream license. |
| genie-envisioner | undisclosed · `liao2025genieenvisioner` §3 (160M action decoder) + §2.1 (LTX-Video 2B); no total | 54 · §3.2 + `configs/ltx_model/policy_model.yaml: action_chunk` | 30 Hz · §3.3 ("the action model runs at 30 Hz") | https://huggingface.co/agibot-world/Genie-Envisioner-v1.0 | HF repo holds GE-Base fast/slow only; GE-Act CALVIN weights and GE-Sim weights are on ModelScope. HF safetensors metadata is empty for this repo. License CC-BY-NC-SA-4.0 (README), `confidence: 'medium'` because licensing is mixed (Apache-2.0 adapted code; LTX-Video license on weights). |
| gigaworld-policy | 5B · `ye2026gigaworldpolicy` §3.2 ("adapts a 5B-parameter diffusion Transformer"), `confidence: 'medium'` | 48 · §4 ("action chunk length to p=48") | not set | none | Only GigaWorld-Policy-0.5 weights are released (`open-gigaai/Giga-World-Policy-0.5`, a later paper, arXiv 2607.13960); no GWP-0 checkpoint on HF. Code: open-gigaai/giga-world-policy (has a GWP-0 config). No license file. No control rate stated. |
| lingbot-va | 5.3B · `robbyant2026lingbotva` §4.2 ("a total model size of 5.3B parameters") | 32 · `wan_va/configs/va_robotwin_cfg.py` (frame_chunk_size 2 × action_per_frame 16) + §3.3 (τK), `confidence: 'medium'` | 50 Hz · §4.3.2 RoboTwin action frequency, `confidence: 'medium'` | https://huggingface.co/robbyant/lingbot-va-base | Chunk size is variable by design; the Franka config uses 4 × 20 = 80. Real-robot control rate not stated. The paper's link `robbyant/lingbot-va` redirects to `lingbot-va-base`. HF safetensors metadata empty (diffusers layout). License Apache-2.0. |
| light-wam | 1.99B · `li2026lightwam` §4.1 ("1.99 B total parameters"; 0.44B trainable) | 24 · App. A ("24×14 action chunk"), `confidence: 'medium'` / execute 24 · `configs/sim_robotwin.yaml: replan_steps` | not set | https://huggingface.co/l1ziang/lightwam-checkpoints | Data config comments "32 action, 9 video frames" (see Conflicts). LIBERO replan_steps 10. No control rate. License MIT. |
| mimic-video | undisclosed · `pai2025mimicvideo` §IV-C (2B Cosmos-Predict2) ; action decoder not sized | chunk not found / execute 5 · `eval/libero/eval.sh` and `eval/bridge/eval.sh: execute_actions` | not set | https://huggingface.co/jonpai/mimic-video | `World2ActionDIT(max_horizon=61 / 16)` in `configs/defaults/world2action_pipe.py` is a positional-encoding cap, not clearly the chunk, so not used. License Apache-2.0. |
| motus | 8B · `bi2025motus` Table 11 (Total 8B; 5.00B VGM + 2.13B VLM + 641.5M action + 253.5M understanding) and README `~8B` | 48 · Table 11 ("48 @ 30Hz") | 30 Hz · Table 11 | https://huggingface.co/motus-robotics/Motus | Stage-2 general checkpoint. Others: `Motus_Wan2_2_5B_pretrain` (stage 1), `Motus_robotwin2` (stage 3). HF safetensors metadata empty. License Apache-2.0. |
| action-images | undisclosed · `zhen2026actionimages` Supp. §1 (fine-tunes Wan2.1-I2V-14B-480P); no count | — | — | https://huggingface.co/anyeZHY/ActionImages | Released checkpoint's `config.json` names `Wan-AI/Wan2.2-TI2V-5B` as base (see Conflicts). No license file in repo. No chunk or rate. |
| code-as-policies | `na()` · §III-A (OpenAI Codex code-davinci-002), §IV-A ("Sizes of Codex models are not public") | — | — | none | Code: google-research/google-research `code_as_policies` (Apache-2.0). |
| voxposer | `na()` · §4 "LLMs and Prompting" (GPT-4 via OpenAI API; OWL-ViT, SAM, XMem perception) | — | not set | none | §3.4 can optionally learn a dynamics model online; noted. Cameras run at 20 Hz (App. A.4) but no robot control rate is stated. Code MIT. |
| rekep | `na()` · §3.4 (DINOv2 + SAM keypoints, GPT-4o constraints) | — | 20 Hz · App. A.2 ("running at a fixed frequency of 20 Hz"); A.3 same for dual-arm | none | Solver re-solves at ~10 Hz (§3.3). Repo has no license file, so no `links.license`. |
| maestro | `na()` · §4.1 (Gemini Robotics-ER 1.5 as VLM) | — | — | none | π0.5 optional tool (App. K); the π0.5 tool monitor runs ~2 Hz (§3.3), not a robot control rate. Code MIT. |
| cap-x | `na()` · §4 (CaP-Agent0 training-free) + §5 (CaP-RL post-trains Qwen2.5-Coder-7B-Instruct) | — | — | none | Judgment call: CaP-RL does train a model, but it is a fine-tune of an external 7B LLM and no checkpoint is released (README, HF search). Code MIT. |
| mini-vla | undisclosed · README, `models/*.py`, `scripts/train.py` state no count | 1 · `scripts/test.py` (`# (1, action_dim)`) + `models/diffusion_head.py: sample`, `confidence: 'medium'` / execute 1 · `scripts/test.py: env.step` | not set | none | Meta-World step rate is not set anywhere in mini-vla's code (it uses Meta-World defaults), so no `controlHz`. |
| pico-wam | undisclosed · paper §3, App. A; README; docs/; experiments/ and reproduction/analysis/ JSON reports | 8 / execute 4 · paper Fig. 2 + README (existing values; paper added as first source) | 10 Hz · `envs/pusht_env.py: CONTROL_HZ` (`SIM_HZ, CONTROL_HZ = 100, 10`) + paper §4.1 ("25,444 transitions at 10 Hz") | none | `scripts/train.py` and `followup/architecture.py` compute a parameter count at run time, but no archived report or the paper states one, so left undisclosed. No released checkpoints (paper App. A: checkpoints are separate; no GitHub releases). The Meta-World door study uses separate state-space MLPs, not pico-WAM. |

## New sources

| Id | Kind | What it supports |
|---|---|---|
| `roboterax2025vppcode` | code | VPP chunk, execute steps, MIT license |
| `guo2025svdrobotcard` | model-card | VPP svd-robot safetensors total (in note). No Wayback snapshot exists, so the validator warns about a missing archive. |
| `roboterax2026vpp2code` | code | VPP 2 chunk, execute steps, MIT license |
| `haodong2026vpp2card` | model-card | VPP 2 action horizon / execution table; "Action2B" checkpoint name |
| `agibot2025genieenvisionercode` | code | GE `action_chunk: 54`; README license |
| `robbyant2026lingbotvacode` | code | LingBot-VA RoboTwin chunk config; Apache-2.0 |
| `l1ziang2026lightwamcode` | code | Light-WAM replan steps; MIT |
| `mimicvideo2026code` | code | mimic-video execute steps; Apache-2.0 |
| `thuml2025motuscode` | code | Motus README total; Apache-2.0 |
| `google2022capcode` | code | Code as Policies Apache-2.0 |
| `huang2023voxposercode` | code | VoxPoser MIT |
| `pennpal2026maestrocode` | code | MAESTRO MIT |
| `capgym2026capxcode` | code | CaP-X README (no CaP-RL checkpoint); MIT |
| `zhen2026actionimagescard` | model-card | Action Images `config.json: base_model` |

## Decisions

- **Backbone size alone is not a total.** Where a paper sizes only the backbone and adds a separately sized module (GE-Act 2B + 160M; VPP 2 14B + 0.9B; VPP 1.5B SVD + Video Former + DiT), `totalParams` is `undisclosed` and the module sizes go in `note`. I computed no sums.
- **GigaWorld-Policy** is a single adapted DiT with no separately sized module, so the paper's "5B-parameter" figure is stored at `confidence: 'medium'`.
- **LingBot-VA chunk** multiplies two config keys (frames per chunk × actions per frame). The paper states the τK relation (§3.3), but the product is my reading, so `confidence: 'medium'`.
- **Main setup choice:** RoboTwin for LingBot-VA, Light-WAM and VPP 2 (the setups with released checkpoints and explicit configs), and CALVIN for VPP. Other setups are in the notes.
- **Agent harnesses** get `na()` totals naming the external model. ReKep's 20 Hz position-control rate is stored because the appendix ties it to robot execution.
- **mini-vla chunk = 1:** the diffusion head has no time axis, and the rollout calls `env.step` once per prediction.

## Conflicts with existing data (reported, not changed)

1. **vpp-2 backbone:** the entry says `Wan2.1-T2V-1.3B` (`ref: 'wan2-1-t2v-1-3b'`). The paper (§3: "builds upon the pretrained Wan2.1-I2V-14B model"; §4.1 calls it "our base model"), the HF card (`base_model: Wan-AI/Wan2.1-I2V-14B-480P`) and the README (shared `Wan2.1-I2V-14B-480P` assets) all say Wan2.1-I2V-14B.
2. **action-images release vs paper:** the paper fine-tunes Wan2.1-I2V-14B-480P (Supp. §1), but the released checkpoint's `config.json` and the README download Wan2.2-TI2V-5B. `links.weights` points to that release; it may not be the model the paper evaluates.
3. **Org fields that do not match paper affiliations:**
   - `action-images` has `['mit']`. The paper lists UMass Amherst, NVIDIA, Harvard and Genesis AI, and no MIT.
   - `gigaworld-policy` has `['tsinghua']`. The paper lists GigaAI.
   - `light-wam` has `['tsinghua']`. The paper lists Wuhan University, Shanghai Innovation Institute, Southeast University, Fudan and ECNU.
   - `mimic-video` has `['uc-berkeley']`. The paper also lists mimic robotics, Microsoft Zurich, ETH Zurich and the ETH AI Center.
4. **mini-vla `io.outputs` kind `action-chunk`:** the code predicts and executes a single action per step.
5. **Light-WAM chunk:** App. A says the RoboTwin decoder outputs 24×14. `configs/data/robotwin.yaml` samples 33-frame windows commented "32 action, 9 video frames", with `replan_steps: 24`. The paper value is stored.
6. **VPP XHand:** Table 13 gives action shape 10×18, but `policy_conf/VPP_xhand_train.yaml` sets `act_seq_len: 8`. This is in the note only; the main setup is CALVIN.
7. **VPP 2 action expert:** the paper (§3.2) gives 0.9B, while the released RoboDojo checkpoint is named "Action2B".
8. **Motus rate:** Table 11 gives 30 Hz, but `configs/robotwin.yaml` sets `global_downsample_rate: 3` for RoboTwin data. Table 11 is stored.
9. **Existing paper sources with incomplete author lists** (not my files; the contract requires every author):
   - `liao2025genieenvisioner` lists 7 authors; the HF card BibTeX lists 14.
   - `pai2025mimicvideo` and `shi2025maestro` list 3 each.
   - `li2026lightwam`, `capx2026team` and `robbyant2026lingbotva` use team names.

## Follow-up fixes (coordinator request, same day)

- **Conflict 1 fixed.** `vpp-2` backbone is now Wan2.1-I2V-14B (`ref: 'wan2-1-i2v-14b'`, which already existed). Sources: §3, model card `base_model`, README `checkpoints/Wan2.1-I2V-14B-480P/`.
- **Conflict 2.** `action-images` keeps its weights link. The backbone note and the totalParams note both say the released `config.json` names Wan2.2-TI2V-5B while the paper fine-tunes Wan2.1-I2V-14B-480P.
- **Conflict 3 fixed.** Orgs follow the affiliation order, lead org first:
  - `action-images` → umass-amherst, nvidia, harvard, genesis-ai. Source: arXiv HTML author block.
  - `gigaworld-policy` → gigaai. The paper header lists GigaAI only.
  - `light-wam` → wuhan-university, shanghai-innovation-institute, southeast-university, fudan-university, east-china-normal-university. Source: arXiv HTML author block.
  - `mimic-video` → mimic-robotics, microsoft (Microsoft Zurich), eth-zurich (ETH Zurich and ETH AI Center), uc-berkeley. The project page numbers the affiliations 1–5, with mimic robotics first.
- **New orgs:** `umass-amherst`, `harvard`, `genesis-ai`, `wuhan-university`, `southeast-university`, `fudan-university`, `east-china-normal-university`, `mimic-robotics`, `eth-zurich`. Each URL was confirmed by fetching the page. genesis.ai is the homepage listed by the GitHub org "Genesis AI" (Genesis-Embodied-AI). `gigaai` and `shanghai-innovation-institute` were created by another agent in this pass and are referenced, not created.
- **Conflict 4.** mini-vla now records `io.outputs[0].horizon = 1` (`scripts/test.py: model.act`).
- **Conflict 9 fixed.** Author lists in `liao2025genieenvisioner` (14), `pai2025mimicvideo` (6), `shi2025maestro` (12), `li2026lightwam` (8), `capx2026team` (16) and `robbyant2026lingbotva` (12) now follow the arXiv API and arXiv BibTeX. The BibTeX `author=` fields match; ids and keys are unchanged.
  - `pai2025mimicvideo` had "Marco Nava"; arXiv lists "Elvis Nava".
  - The mimic-video project page lists 8 authors, adding Oliver Sanchez and Stefanos Charalambous, who are not on arXiv. The source follows arXiv.
  - `shi2025maestro` keeps its v1-style title "MAESTRO: … with Vision-Language Models …". arXiv v3 is titled "maestro: Orchestrating Robotics Modules with Coding Agents for Zero-Shot Generalist Robots". Not changed.

## Verify / not found

- **Control rate not stated:** vpp (only a prediction rate), vpp-2, gigaworld-policy, light-wam, mimic-video, action-images, voxposer and mini-vla.
- **Chunk not stated:** unipi, mimic-video and action-images.
- **HF safetensors metadata empty:** Genie Envisioner, LingBot-VA, Motus, VPP 2, Light-WAM, mimic-video and Action Images (non-standard or `.pt` layouts). No checkpoint totals were available to cross-check the paper values.

## Other checkpoints (not linked)

- **VPP:**
  - `yjguo/svd-robot-calvin-ft` (CALVIN video model, same 1,524,623,082 safetensors total)
  - `yjguo/dp-calvin` (CALVIN action model, `last.pt`)
- **LingBot-VA:** `robbyant/lingbot-va-posttrain-robotwin`, `robbyant/lingbot-va-posttrain-libero-long`.
- **Motus:** `motus-robotics/Motus_Wan2_2_5B_pretrain`, `motus-robotics/Motus_robotwin2`.
- **Genie Envisioner:** GE-Act CALVIN and GE-Sim (Cosmos) weights are on ModelScope (`agibot_world/Genie-Envisioner`).
- **GigaWorld-Policy:** `open-gigaai/Giga-World-Policy-0.5` (different, later model).
