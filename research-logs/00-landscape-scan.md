# Landscape scan, Nov 2025 to Nov 2026 (Phase 0)

Date: 2026-11-28. Method: one research subagent, web search plus primary pages, about 65 lookups.
Purpose: check that the taxonomy covers what was published after the planning model's knowledge cutoff (mid-2026), and that the seed list items exist.

**Status: these are leads, not data.** Nothing here may be copied into `data/` until a Phase 1 or Phase 4 research agent re-reads the primary source and records a locator. Mechanisms marked (2nd) came only from secondary coverage.

## Seed items checked

| Item | Org | First public | Action mechanism (as described) | Primary link |
|---|---|---|---|---|
| π0.7 | Physical Intelligence | 2026-04-16 | Gemma3-4B VLM, 860M flow-matching action expert, MEM video-history encoder, metadata prompting, subgoal images from a BAGEL-based world model | https://arxiv.org/abs/2604.15483 |
| MEM (multi-scale embodied memory) | PI + Stanford, Berkeley, MIT | 2026-03-04 | Adds memory to π0.6: video encoder for short-term, language for long-term | https://arxiv.org/abs/2603.03596 |
| RL Token (RLT), PI online RL | Physical Intelligence | 2026-03-19 | Small actor and critic trained online on a compact "RL token" taken from the VLA | https://pi.website/research/rlt |
| Pi API beta | Physical Intelligence | 2026-10-13 | Hosted fine-tuning and inference, waitlist. Which models it serves is not stated by PI | https://www.pi.website/blog/api-beta |
| π\*0.6 / Recap | Physical Intelligence | 2025-11-17 | Advantage-conditioned policy; offline RL then on-robot RL | https://arxiv.org/abs/2511.14759 |
| GR00T N1.6 | NVIDIA | 2025-10 preview, page 2025-12 | VLM from Cosmos-Reason-2B; action head type not verified | https://research.nvidia.com/labs/gear/gr00t-n1_6 |
| GR00T N1.7 | NVIDIA | 2026-04-17 | Cosmos-Reason2-2B System 2, 32-layer DiT System 1 that denoises actions | https://huggingface.co/blog/nvidia/gr00t-n1-7 |
| GR00T 2 (and GR00T 2 Turbo, 2B) | NVIDIA GEAR | 2026-11 page, code "in December" | One DiT jointly denoises future video and an action chunk; small per-robot heads | https://research.nvidia.com/labs/gear/gr00t-2 |
| GR00T N2 | | not found | | |
| Cosmos Policy | NVIDIA + Stanford | 2026-01-22 | Cosmos-Predict2-2B fine-tuned so actions, future states and values are latent frames; supports planning | https://arxiv.org/abs/2601.16163 |
| Cosmos 3 (Edge 4B, Nano 16B, Super 64B) | NVIDIA | 2026-05-31 | DROID policies post-trained from Nano and Edge jointly predict actions and future views. No model is named "Cosmos 3 Policy" | https://blogs.nvidia.com/blog/cosmos-3/ |
| DreamZero | NVIDIA GEAR | 2026-02-17 | Joint video and action diffusion on a 14B image-to-video model, about 7 Hz | https://arxiv.org/abs/2602.15922 |
| DreamGen | NVIDIA | 2025-05-19 | Data engine: world model makes videos, IDM or latent-action model labels them, a policy trains on them | https://arxiv.org/abs/2505.12705 |
| Gemini Robotics 2, ER 2, On-Device 2 | Google DeepMind | 2026-07-30 | VLA plus ER 2 reasoning model that plans and directs it; whole-body humanoid; architecture undisclosed | https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/ |
| Helix 02 | Figure | 2026-01-27 | S2 latents, S1 transformer to full-body joint targets at 200 Hz with tactile and palm cameras, S0 10M whole-body controller at 1 kHz | https://www.figure.ai/news/helix-02 |
| GR-RL, GR-Dexter | ByteDance Seed | 2025-12 | Follow-ons to GR-3. No GR-4 found | https://arxiv.org/abs/2512.24210 |
| Xiaomi-Robotics-0 | Xiaomi | 2026-02 | 4.7B; Qwen3-VL plus DiT action chunks (2nd) | https://arxiv.org/abs/2602.12684 |
| Green-VLA | Sber Robotics Center | 2026-01-31 | Staged training ending in RL; action head conflicting (flow expert per 2nd sources, FAST tokens per HF card) | https://arxiv.org/abs/2602.00919 |
| DM0 | Dexmal | 2026-02-16 | VLM embodied reasoning, flow-matching action expert | https://arxiv.org/abs/2602.14974 |
| GigaWorld-Policy | GigaAI | 2026-03-18 | Causal model over action tokens and future-image tokens; video generation optional at inference | https://arxiv.org/abs/2603.17240 |
| LingBot-VA | Robbyant | 2026-01 | Autoregressive flow matching over video and action chunks, mixture of transformers, KV cache | https://arxiv.org/abs/2601.21998 |
| mimic-video | Pai, Mees, Nava et al. | 2025-12-17 | Frozen video model plus flow-matching decoder acting as an IDM on video latents | https://arxiv.org/abs/2512.15692 |
| Motus | Tsinghua (thu-ml) | 2025-12-15 | Mixture of transformers over Wan2.2-5B and Qwen3-VL-2B; switches video, action and IDM modes; latent actions from optical flow | https://arxiv.org/abs/2512.13030 |
| Action Images | Zhen et al. | 2026-04-07 | Actions drawn as multiview images so the video generator is the policy | https://arxiv.org/abs/2604.06168 |
| τ0-WM | AGIBOT Finch + SII | 2026-06 | 5B video DiT jointly predicts latents and an action chunk; a simulator ranks and repairs candidate actions | https://arxiv.org/abs/2606.01027 |
| Light-WAM | Li et al. | 2026-06 | Frozen Wan2.1-1.3B; video loss only in training; actions in one forward pass | https://arxiv.org/abs/2606.08242 |
| VPP 2 | Guo et al. | 2026-10-07 | Video model distilled into a one-step visual planner, plus a mixture-of-transformers action module | https://arxiv.org/abs/2610.10270 |
| RDT2 | Tsinghua RDT team | 2026-02 | Qwen2.5-VL-7B; variants RDT2-VQ (residual VQ), RDT2-FM (flow expert), distilled one-step | https://arxiv.org/abs/2602.03310 |
| VLANeXt | Wu et al. | 2026-02-20 | 2.5B model from a 12-finding recipe; flow matching (2nd) | https://arxiv.org/abs/2602.18532 |
| A Pragmatic VLA Foundation Model (LingBot-VLA) | Robbyant | 2026-01-26 | 20k hours, 9 platforms; head not verified | https://arxiv.org/abs/2601.18692 |
| NEO-VLA | NTU S-Lab + SenseTime | 2026-11-04 | No separate vision encoder; flow expert reads multi-depth backbone features | https://arxiv.org/abs/2611.06918 |
| TwinBrainVLA | Yu et al. | 2026-01-20 | Frozen generalist VLM, trainable specialist VLM, action expert | https://arxiv.org/abs/2601.14133 |
| Genie Envisioner | AgiBot | 2025-08 | Video diffusion base, flow-matching action decoder, plus GE-Sim and EWMBench | https://arxiv.org/abs/2508.05635 |
| Ctrl-World | Guo, Shi, Chen, Finn | 2025-10 | Action-conditioned multiview world model for evaluating and improving policies | https://arxiv.org/abs/2510.10125 |
| GigaWorld-1 / WMBench | GigaWorld Team + Tsinghua | 2026-07 | World models as policy evaluators plus a benchmark for that | https://arxiv.org/abs/2607.02642 |
| 1X World Model | 1X | 2025-06 evaluator; 2026-01-12 as NEO policy | 14B video model plus IDM | https://1x.tech/discover/world-model-self-learning |
| Genie 3 | Google DeepMind | 2025-08-05 | Interactive real-time world model, not a robot policy | https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/ |

## Patterns that did not fit the draft facets (and what PLAN.md changed)

| Pattern | Examples | Taxonomy change |
|---|---|---|
| Memory as a module | MEM, π0.7, Ctrl-World | new `memory` facet; `memory` component kind already existed |
| Tactile and force as first-class inputs | Helix 02, TaF-VLA (2601.20321), TacVLA (2603.12665), FD-VLA (2602.02142) | input modalities gain `force`; derived `inputs` facet |
| Discrete or masked diffusion over action tokens | Discrete Diffusion VLA (2508.20072), MMaDA-VLA (2603.25406) | actionRep `discrete-diffusion` |
| AR plus diffusion in one backbone | HybridVLA (2503.10631) | handled by `actionRep.also` |
| Actions encoded in the video model's output space | Action Images, Cosmos Policy | `wamPattern.actionEncoding = in-video-space` |
| Video loss only during training | GigaWorld-Policy, Light-WAM | `wamPattern = aux-video-objective` (already in brief) |
| IDM on video latents rather than pixels | mimic-video, VPP 2 | `wamPattern.planSpace = latents` |
| Test-time ranking of candidate actions | τ0-WM, Cosmos Policy planning | `inference.planning` |
| Three-rate control stacks | Helix 02 (S2/S1/S0), GigaBrain-0.7 (2608.15875) | control `multi-system`, rate per system |
| Metadata or advantage conditioning, visual subgoals | π0.7, π\*0.6 | input modality `metadata`; reasoning `visual-subgoal` |
| One release, several action heads | RDT2 | one model entry per released variant, relation `variant` |
| Frozen generalist plus trainable specialist | TwinBrainVLA | expressible with components plus frozen lists, no change |
| Encoder-free VLM | NEO-VLA | derived flag: no `vision-encoder` component |
| RL in a world model | WMPO (2511.09515) | `rl.env` includes `world-model` (already in brief) |

Survey taxonomies to cite in the WAM explainer: NUS "World Action Models: A Survey" (2606.20781) splits WAMs into render-and-decode, latent-only and video-generation-free; MBZUAI et al. (2609.16074) uses seven axes.

## Benchmarks

- LIBERO is the most reported and saturated. An audit (2606.04233) reports that a 0.09B probe with no language encoder reaches near state of the art, and that about 20% of state-of-the-art claims are statistically significant. Per-suite fine-tuning practice must be read from each paper.
- LIBERO-Plus (2510.13626) and LIBERO-PRO (2510.03827) are perturbation variants where scores drop sharply.
- SimplerEnv: results vary across versions of the same paper; track visual matching and variant aggregation separately.
- CALVIN ABC→D: average length; flagged by the same audit.
- RoboTwin 2.0: 50 bimanual tasks, Clean vs Randomized; papers differ on single vs multi-task training and demo counts. Common in WAM papers.
- RoboCasa: demo budgets differ (50 vs 300 per task).
- RLBench: used by Action Images.
- RoboLab-120 (NVIDIA, RSS 2026): DROID-trained policies, no sim co-training.
- Real-world: RoboArena, RoboChallenge Table30.
- vla-eval harness (2603.13966): one undocumented parameter moved success by up to 55 points, so protocol records must include harness settings where known.

## Open questions

- Pi API: which models it serves (only secondary sources name π0 and π0.5).
- GR00T N1.6 action head.
- Green-VLA action head (sources conflict).
- Whether 1X World Model should be one entry (evaluator, later policy) or two.
