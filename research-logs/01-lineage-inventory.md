# Lineage Expansion Candidate Inventory (Primary-Source Verified)

Date: 2026-11-28.
Purpose: Document the primary-source-verified candidate inventory of released robot foundation models, variants, and upstream foundation models (LLMs, VLMs, vision encoders, video models) to expand the Lineage tree beyond the initial 11 models and 12 ad-hoc foundation strings.

## 1. Existing 11 Robot Models (Baseline)

| id | name | org | date | class | backbone |
|---|---|---|---|---|---|
| `rt-1` | RT-1 | Google | 2022-12-13 | generalist-policy | EfficientNet-B3 + FiLM |
| `rt-2` | RT-2 | Google DeepMind | 2023-07-28 | vla | PaLI-X 55B |
| `rt-2-palm-e` | RT-2-PaLM-E | Google DeepMind | 2023-07-28 | vla | PaLM-E 12B |
| `octo` | Octo | UC Berkeley et al. | 2023-12-14 | generalist-policy | scratch (ViT-B) |
| `octo-small` | Octo-Small | UC Berkeley et al. | 2023-12-14 | generalist-policy | scratch (ViT-S) |
| `openvla` | OpenVLA | Stanford et al. | 2024-06-13 | vla | Prismatic-7B (Llama 2 7B + SigLIP + DINOv2) |
| `pi0` | π0 | Physical Intelligence | 2024-10-31 | vla | PaliGemma 3B (Gemma 2B + SigLIP-So400M) |
| `pi0-fast` | π0-FAST | Physical Intelligence | 2025-01-16 | vla | PaliGemma 3B |
| `gr00t-n1` | GR00T N1 | NVIDIA | 2025-03-18 | vla | Eagle-2 (Qwen2.5-1.5B + SigLIP-2) |
| `pi05` | π0.5 | Physical Intelligence | 2025-04-22 | vla | PaliGemma 3B |
| `dreamzero` | DreamZero | NVIDIA | 2026-02-17 | wam | Wan2.1-I2V-14B |

## 2. Verified New Robot Models & Variants (27 entries → 38 total)

### Google / Google DeepMind lineage
| id | name | date | class | actionRep | backbone ref | lineage parent(s) | primary source |
|---|---|---|---|---|---|---|---|
| `rt-1-x` | RT-1-X | 2023-10-13 | generalist-policy | discrete-bins | — (vision-encoder) | `rt-1` (variant) | Open X-Embodiment `arXiv:2310.08864` |
| `rt-2-x` | RT-2-X | 2023-10-13 | vla | discrete-bins | `pali-x-55b` | `rt-2` (variant) | Open X-Embodiment `arXiv:2310.08864` |
| `gemini-robotics` | Gemini Robotics | 2025-03-25 | vla | undisclosed | `gemini-2-0` | `rt-2` (successor) | `arXiv:2503.20020` |
| `gemini-robotics-on-device` | Gemini Robotics On-Device | 2025-06-24 | vla | undisclosed | `gemini-2-0` | `gemini-robotics` (variant) | DeepMind blog 2025-06-24 |
| `gemini-robotics-2` | Gemini Robotics 2 | 2026-07-30 | vla | undisclosed | `gemini-2-5` | `gemini-robotics` (successor) | DeepMind blog 2026-07-30 |

### Physical Intelligence π lineage
| id | name | date | class | actionRep | backbone ref | lineage parent(s) | primary source |
|---|---|---|---|---|---|---|---|
| `pi-star-06` | π*0.6 | 2025-11-18 | vla | flow-matching | `gemma-3-4b` | `pi05` (successor) | `arXiv:2511.14759` |
| `pi07` | π0.7 | 2026-04-16 | vla | flow-matching | `gemma-3-4b` | `pi-star-06` (successor) | `arXiv:2604.15483` |

### NVIDIA GR00T & Cosmos lineage
| id | name | date | class | actionRep | backbone ref | lineage parent(s) | primary source |
|---|---|---|---|---|---|---|---|
| `gr00t-n1-5` | GR00T N1.5 | 2025-06-05 | vla | flow-matching | `eagle-2-5` | `gr00t-n1` (successor) | NVIDIA blog / HF `nvidia/GR00T-N1.5-3B` |
| `gr00t-n1-6` | GR00T N1.6 | 2025-12-01 | vla | flow-matching | `cosmos-reason-2b` | `gr00t-n1-5` (successor) | NVIDIA GEAR `gr00t-n1_6` |
| `gr00t-n1-7` | GR00T N1.7 | 2026-04-17 | vla | flow-matching | `cosmos-reason2-2b` | `gr00t-n1-6` (successor) | NVIDIA HF blog `gr00t-n1-7` |
| `gr00t-2` | GR00T 2 | 2026-11-01 | wam | joint-video-action | `cosmos-predict2-2b` | `gr00t-n1-7` (successor), `dreamzero` (inspired-by) | NVIDIA GEAR `gr00t-2` |
| `cosmos-policy` | Cosmos Policy | 2026-01-22 | wam | joint-video-action | `cosmos-predict2-2b` | — | `arXiv:2601.16163` |

### OpenVLAs & Community Generalists
| id | name | date | class | actionRep | backbone ref | lineage parent(s) | primary source |
|---|---|---|---|---|---|---|---|
| `openvla-oft` | OpenVLA-OFT | 2025-02-27 | vla | continuous-regression | `prismatic-7b` | `openvla` (built-on) | `arXiv:2502.19645` |
| `rdt-1b` | RDT-1B | 2024-10-10 | generalist-policy | diffusion | `t5-xxl` | — | `arXiv:2410.07864` |
| `rdt2-vq` | RDT2-VQ | 2026-02-03 | vla | vq-tokens | `qwen2-5-vl-7b` | `rdt-1b` (successor) | `arXiv:2602.03310` |
| `rdt2-fm` | RDT2-FM | 2026-02-03 | vla | flow-matching | `qwen2-5-vl-7b` | `rdt2-vq` (variant) | `arXiv:2602.03310` |
| `cogact` | CogACT | 2024-11-29 | vla | diffusion | `prismatic-7b` | `openvla` (inspired-by) | `arXiv:2411.19650` |
| `spatialvla` | SpatialVLA | 2025-01-27 | vla | discrete-bins | `paligemma-2-3b` | — | `arXiv:2501.15830` |
| `smolvla` | SmolVLA | 2025-06-02 | vla | flow-matching | `smolvlm2-500m` | `pi0` (inspired-by) | `arXiv:2506.01844` |
| `molmoact` | MolmoAct | 2025-08-11 | vla | discrete-bins | `molmo-7b` | — | `arXiv:2508.07917` |
| `xiaomi-robotics-0` | Xiaomi-Robotics-0 | 2026-02-13 | vla | diffusion | `qwen3-vl-4b` | — | `arXiv:2602.12684` |
| `dm0` | DM0 | 2026-02-16 | vla | flow-matching | `qwen3-1-7b` | — | `arXiv:2602.14974` |

### Figure Helix lineage
| id | name | date | class | actionRep | backbone ref | lineage parent(s) | primary source |
|---|---|---|---|---|---|---|---|
| `helix` | Helix | 2025-02-20 | vla | undisclosed | — (undisclosed 7B VLM) | — | Figure AI blog 2025-02-20 |
| `helix-02` | Helix 02 | 2026-01-27 | vla | undisclosed | — (undisclosed VLM) | `helix` (successor) | Figure AI blog 2026-01-27 |

### ByteDance Seed GR lineage
| id | name | date | class | actionRep | backbone ref | lineage parent(s) | primary source |
|---|---|---|---|---|---|---|---|
| `gr-1` | GR-1 | 2023-12-20 | wam | continuous-regression | `mae-vit` | — | `arXiv:2312.13139` |
| `gr-2` | GR-2 | 2024-10-08 | wam | continuous-regression | `mae-vit` | `gr-1` (successor) | `arXiv:2410.06158` |
| `gr-3` | GR-3 | 2025-07-21 | vla | flow-matching | `qwen2-5-vl-3b` | `gr-2` (successor) | `arXiv:2507.15493` |
| `gr-rl` | GR-RL | 2025-12-01 | vla | flow-matching | `qwen2-5-vl-3b` | `gr-3` (built-on) | `arXiv:2512.01801` |

### World Action Models (WAMs)
| id | name | date | class | actionRep | backbone ref | lineage parent(s) | primary source |
|---|---|---|---|---|---|---|---|
| `genie-envisioner` | Genie Envisioner | 2025-08-07 | wam | video-then-idm | `ltx-video` | — | `arXiv:2508.05635` |
| `motus` | Motus | 2025-12-15 | wam | joint-video-action | `wan2-2-5b` | — | `arXiv:2512.13030` |
| `mimic-video` | mimic-video | 2025-12-17 | wam | video-then-idm | `cosmos-predict2-2b` | — | `arXiv:2512.15692` |
| `lingbot-va` | LingBot-VA | 2026-01-29 | wam | joint-video-action | `wan2-2-5b` | — | `arXiv:2601.21998` |
| `light-wam` | Light-WAM | 2026-06-09 | wam | joint-video-action | `wan2-1-t2v-1-3b` | — | `arXiv:2606.08242` |

## 3. First-Class Foundation Records (`data/foundations/`)

Every upstream LLM, VLM, vision encoder, and video generation model is represented as a first-class `Foundation` entity with verified release date, org, family, primary source, and foundation-to-foundation parent links:

- **Vision encoders / text encoders**: `siglip-so400m`, `dinov2-vit-l`, `t5-xxl`, `mae-vit`, `vit-22b`
- **LLMs**: `llama-2-7b`, `gemma-2b`, `gemma-2-2b`, `ul2-32b`, `palm-8b`, `qwen2-5-1-5b`, `qwen2-5-7b`, `qwen3-1-7b`
- **VLMs & unified multimodal**: `pali-x-55b` (← `vit-22b`, `ul2-32b`), `palm-e-12b` (← `palm-8b`), `prismatic-7b` (← `llama-2-7b`, `siglip-so400m`, `dinov2-vit-l`), `paligemma-3b` (← `gemma-2b`, `siglip-so400m`), `paligemma-2-3b` (← `gemma-2-2b`, `siglip-so400m`), `gemma-3-4b` (← `siglip-so400m`), `eagle-2` (← `qwen2-5-1-5b`), `eagle-2-5` (← `eagle-2`), `qwen2-5-vl-3b` (← `qwen2-5-1-5b`), `qwen2-5-vl-7b` (← `qwen2-5-7b`), `qwen3-vl-4b`, `smolvlm2-500m`, `molmo-7b` (← `qwen2-5-7b`), `cosmos-reason-2b`, `cosmos-reason2-2b` (← `cosmos-reason-2b`), `gemini-2-0`, `gemini-2-5` (← `gemini-2-0`)
- **Video generation models**: `wan2-1-i2v-14b`, `wan2-1-t2v-1-3b`, `wan2-2-5b` (← `wan2-1-i2v-14b`), `cosmos-predict2-2b`, `ltx-video`
