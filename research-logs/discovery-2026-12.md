# Discovery scan, November to December 2026, plus 2026 backlog

Date: 2026-12-12. Follows `CONTRACT.md`. Every value in the new files comes from an arXiv API response, arXiv HTML/PDF paper, or official Google DeepMind blog post opened in this session.

## Sources checked

- arXiv Export API metadata (`search_arxiv.py`) for all 20 arXiv papers (exact titles, full author lists, arXiv v1 submission dates).
- arXiv HTML full text (`download_paper.py --format html`) for 18 papers: `2611.40739`, `2612.01730`, `2612.15277`, `2612.07966`, `2612.07090`, `2611.33467`, `2612.09653`, `2612.00916`, `2612.16918`, `2611.30898`, `2612.17132`, `2612.15093`, `2611.05155`, `2611.01011`, `2609.27656`, `2609.31394`, `2605.30280`, `2601.11404`.
- arXiv PDF full text (`download_paper.py --format pdf`) for 2 papers without HTML: `2611.12806` (LingBot-Touch), `2610.18774` (GreenWAM).
- Official Google DeepMind blog post: `https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/` (published 2026-11-10).

## Models and foundations added

| id | Kind | Name | Org | Date | Class / Family | Key Source |
|---|---|---|---|---|---|---|
| `gemini-robotics-2-5` | model | Gemini Robotics 2.5 | google-deepmind | 2026-11-10 | vla | `gdm2026geminirobotics25` |
| `gigaworld-policy-0-6` | model | GigaWorld-Policy-0.6 | gigaai, tsinghua | 2026-11-30 | wam | `ma2026gigaworldpolicy06` |
| `xiaomi-robotics-u1` | model | Xiaomi-Robotics-U1 | xiaomi | 2026-12-01 | world-model-adjacent (`data-generator`) | `li2026xiaomiroboticsu1` |
| `steer-s1` | model | Steer-S1 | hkust, tencent, jilin-university | 2026-12-09 | wam (also `hierarchical-system`) | `yu2026steers1` |
| `far` | model | FAR | uc-san-diego, adobe | 2026-12-04 | wam (also `generalist-policy`) | `li2026far` |
| `mad-wam` | model | MaD-WAM | stanford | 2026-12-04 | wam | `yu2026madwam` |
| `splatwam` | model | SplatWAM | university-of-surrey, locus-robotics | 2026-11-24 | wam | `lu2026splatwam` |
| `touchwam` | model | TouchWAM | hit, phanes-ai | 2026-12-06 | wam | `zhou2026touchwam` |
| `dexlawam` | model | DexLaWAM | elastic-robotics, sjtu | 2026-12-01 | wam (also `vla`) | `zhao2026dexlawam` |
| `midivla` | model | MiDiVLA | hit, ntu, tsinghua | 2026-12-10 | latent-action (also `vla`) | `zhao2026midivla` |
| `native-lam` | model | Native LAM / PAWlicy | sensetime, ntu, ace-robotics | 2026-11-23 | latent-action (also `vla`) | `li2026nativelam` |
| `wm4vla` | model | WM4VLA | tsinghua, peking-university, velabot-ai | 2026-12-10 | hierarchical-system (also `wam`) | `ji2026wm4vla` |
| `robolive` | model | RoboLive | uiuc | 2026-12-09 | hierarchical-system | `li2026robolive` |
| `arp` | model | ARP / ARP-Agent | insait | 2026-11-03 | vla (also `hierarchical-system`) | `dey2026arp` |
| `leap-vla` | model | Leap-VLA | leapmotor | 2026-10-31 | vla | `yang2026leapvla` |
| `internw0` | model | InternW0 | shanghai-ai-lab | 2026-09-23 | wam | `cai2026internw0` |
| `internw0-delta` | model | InternW0-Δ | shanghai-ai-lab | 2026-09-25 | wam | `miao2026internw0delta` |
| `greenwam` | model | GreenWAM | sber-robotics | 2026-10-13 | wam (also `world-model-adjacent`) | `sidorov2026greenwam` |
| `qwen-vla` | model | Qwen-VLA | alibaba | 2026-05-28 | vla | `wang2026qwenvla` |
| `acot-vla` | model | ACoT-VLA | agibot, buaa | 2026-01-16 | vla | `zhong2026acotvla` |
| `cosmos3-edge` | foundation | Cosmos3-Edge | nvidia | 2026-06-01 | unified-multimodal | `nvidia2026cosmos3`, `sidorov2026greenwam` |
| `lingbot-touch` | foundation | LingBot-Touch | robbyant | 2026-11-09 | architecture | `han2026lingbottouch` |

New orgs added (14): `hkust`, `jilin-university`, `adobe`, `university-of-surrey`, `locus-robotics`, `phanes-ai`, `elastic-robotics`, `sjtu`, `ace-robotics`, `peking-university`, `velabot-ai`, `uiuc`, `insait`, `leapmotor`.

New sources added (21): `gdm2026geminirobotics25`, `ma2026gigaworldpolicy06`, `han2026lingbottouch`, `li2026xiaomiroboticsu1`, `yu2026steers1`, `li2026far`, `yu2026madwam`, `lu2026splatwam`, `zhou2026touchwam`, `zhao2026dexlawam`, `zhao2026midivla`, `li2026nativelam`, `ji2026wm4vla`, `li2026robolive`, `dey2026arp`, `yang2026leapvla`, `cai2026internw0`, `miao2026internw0delta`, `sidorov2026greenwam`, `wang2026qwenvla`, `zhong2026acotvla`.

## Decisions

- `lingbot-touch` is catalogued as a `foundation` (`data/foundations/lingbot-touch.ts`) rather than a `model`, because it is a frozen cross-sensor tactile encoder (5.46M Tiny / 21.76M Small) that plugs into policies (Diffusion Policy, π0.5, LingBot-VLA, T-Rex) rather than predicting actions directly.
- `cosmos3-edge` was added to `data/foundations/` as a `variant` of `cosmos3-nano` so `greenwam` links cleanly to its 4B base checkpoint.
- `native-lam` combines **Native LAM** (dynamics teacher) and **PAWlicy** (3.8B VLA pretrained on Native LAM tokens) in a single entry (`Native LAM / PAWlicy`), following the `cap-x` (`CaP-X / CaP-Agent0`) convention.
- `far` is classified `wam` primary (`also: ['generalist-policy']`), matching the paper's explicit framing ("We use 'WAM' broadly to include vision action models such as FAR", Abstract fn. 1) with `actionRep: continuous-regression` and `denoiseSteps: na`.
- `xiaomi-robotics-u1` is classified `world-model-adjacent` with `adjacentRole: ['data-generator']` because it edits and synthesizes multi-view robot observations to augment `xiaomi-robotics-1` rather than outputting motor actions directly.
- `internw0-delta` is linked as `variant` of `internw0` (both September 2026 Shanghai AI Lab InternW0 releases, two days apart).
- `greenwam` is linked as `successor` of `green-vla` (now catalogued) and `built-on` `cosmos3-edge`.
- `arXiv:2611.03103` (initially surfaced as ARP in web search) verified against arXiv to be **VLALagBench** (a benchmark); the true ARP paper (`arXiv:2611.05155`, *Asynchronous Reasoning and Control for Efficient Robot Manipulation*) was fetched and added instead.

## Conflicts

- None across primary sources. Note that `far` spans seven frozen vision backbones ranging from 0.4B (`FLUX.2 Klein`) to 7B (`DINOv3-7B`); the 1B size of the headline I-JEPA-H and DINOv3-H+ configurations is stored with `confidence: 'medium'`.
- `touchwam` reports 5.0B for the Wan2.2-TI2V-5B video stream and 1.0B for the action stream (§4.1), excluding the width-256 tactile flow stream and lightweight reflex; stored as 6B with `confidence: 'medium'`.
- `qwen-vla` builds on Qwen3.5-4B (§1) plus a 1.15B DiT action expert (§2.2); combined 5.15B stored with `confidence: 'medium'`.
- `greenwam` base checkpoint is initialized from Cosmos 3 Edge 4B (§3.1), while adapted policies copy the generator tower into an action expert (§6.1); stored 4B for the base world foundation model with `confidence: 'medium'`.

## Verify

Facts stored with `confidence: 'medium'`:
- `steer-s1`: `inference.latencyMs` (~150 ms).
- `far`: `architecture.totalParams` (1B headline config across 7 backbones).
- `mad-wam`: `inference.denoiseSteps` (8 on LIBERO-Long; 4 on Push-T).
- `splatwam`: `architecture.totalParams` (~1B).
- `touchwam`: `architecture.totalParams` (5.0B + 1.0B video + action streams).
- `greenwam`: `architecture.totalParams` (4B base), `inference.denoiseSteps` (1 distilled; 4–8 teacher).
- `qwen-vla`: `architecture.totalParams` (4B + 1.15B).

No fact is marked `low`.

Not found in primary sources:
- Parameter counts for `gemini-robotics-2-5`, `gigaworld-policy-0-6`, `steer-s1`, `mad-wam`, `dexlawam`, `midivla` (7B LWM backbone inherited, total with head unstated), `wm4vla`, `robolive` (0.22M probe only; Qwen3.8-Flash-Next size unstated), `arp` (PaliGemma-3B + Gemma-300M + DINOv3 total unstated), `leap-vla`, `internw0`, `internw0-delta`, `acot-vla`.
- Control rates for `gemini-robotics-2-5`, `gigaworld-policy-0-6`, `steer-s1`, `far`, `splatwam`, `midivla`, `native-lam`, `leap-vla`, `internw0-delta`, `qwen-vla`, `acot-vla`.

## Candidate milestones

Not entered:
- `gemini-robotics-2-5`: 96% parts-kitting success on Apptronik Apollo 2 humanoid on active Mercedes-Benz production lines.
- `far`: 5.70 ms single-pass H100 action-chunk regression from frozen visual features with 60% real-world conveyor grasping at 6.0 cm/s.
- `splatwam`: ~80 FPS action-conditioned 3D Gaussian scene imagination without a latent decoder.
- `robolive`: real-time 20 Hz zero-shot moving-object manipulation directly from frozen VLM prefill attention without decoding or external detectors.
- `lingbot-touch`: zero-shot cross-transducer tactile transfer to an unseen magnetic hand (XHand1) from 4,983 hours of multi-sensor Tactile-JEPA pretraining.

## Evals not entered

| Model | Benchmark and protocol | Value | Source |
|---|---|---|---|
| `gigaworld-policy-0-6` | Bench2Dex (26 settings, 5,200 episodes) | 51.37% SR, 70.91% LSCR | `ma2026gigaworldpolicy06` Table 2 |
| `steer-s1` | RoboTwin 2.0 (50 tasks, C2C / C2R / Avg) | S1: 90.40 / 55.60 / 73.00%; S2+S1: 90.80 / 69.40 / 80.10% | `yu2026steers1` Table 1 |
| `steer-s1` | RoboDojo (GPT-6.1 Terra S2) | 41.67 score, 34.24% SR | `yu2026steers1` Table 2 |
| `far` | RoboTwin 2.0 (50 tasks, 10,000 episodes, DINOv3-H+) | 93.30% Clean, 92.70% Random, 93.00% Avg | `li2026far` Table 3 |
| `mad-wam` | Randomized-goal Push-T | 0.846 coverage | `yu2026madwam` Table 2 |
| `splatwam` | OGBench Scene (5 tasks) | 52% ± 2% overall | `lu2026splatwam` Table 4 |
| `touchwam` | HandsOn Core-50 / Bench2Dex / UniVTAC / DexJoCo | 43.0% / 69.3% / 93.0% / 80.4% | `zhou2026touchwam` Abstract |
| `dexlawam` | DexJoCo bimanual (5 tasks, rand-obj) | 42.7% avg (vs 34.4% LaWAM, 31.9% π0.5) | `zhao2026dexlawam` Table 2 |
| `midivla` | LARY / SimplerEnv (EgoDex pretraining) | 51.08% LARY top-1; 64.6% SimplerEnv | `zhao2026midivla` Abstract, Table I |
| `native-lam` | LARY / RoboTwin 2.0 (r2c / r2r / Avg) | 71.77% LARY top-1 (0.25 MSE); PAWlicy 93.8 / 93.4 / 93.6% | `li2026nativelam` Tables 2 & 5 |
| `wm4vla` | Meta-World MT50 (delays d=1..4) | WM4VLA 55.91% macro; WM4VLA+ 63.17% macro | `ji2026wm4vla` Tables 1 & 2 |
| `robolive` | LIBERO-PRO (20 Hz wall-clock, 500 s budget) | 84.1% SR (median 11.7 s to success) | `li2026robolive` Table 2 |
| `robolive` | RoboLab conjunction tasks (zero-shot) | 75.0% (6/8) | `li2026robolive` §4.6 |
| `arp` | RoboLab-120 / RoboLab-Long | ARP 25.2% / 16.8%; ARP-Agent Async 43.9% / 28.4%; Sync 47.2% / 36.1% | `dey2026arp` Tables 1 & 3 |
| `internw0` | RoboTwin 2.0 Full / Clean2Random | Full 93.12%; C2R 83.20 / 68.0 / 75.60% | `cai2026internw0` Tables 3 & 4 |
| `internw0-delta` | LIBERO-Plus zero-shot / RoboTwin 2.0 C2R | 92.8% LIBERO-Plus; 81.0% overall (71.9% C2R) | `miao2026internw0delta` §7.2 |
| `greenwam` | WorldArena 1.0 Track 1 / RoboTwin 2.0 / LIBERO-plus / RoboDojo | 63.31 EWMScore; 86.98 / 48.10 / 67.54% RoboTwin; 86.8% LIBERO-plus; 16.12 RoboDojo | `sidorov2026greenwam` Tables 3, 11, 13, 14 |
| `qwen-vla` | RoboCasa-GR1 / Simpler-WidowX / RoboTwin Easy/Hard | 56.7% / 73.7% / 86.1% / 87.2% | `wang2026qwenvla` Table 4 |
| `acot-vla` | VLABench | 63.5 IS / 47.4 PS | `zhong2026acotvla` Table 3 |

## Open questions

- Several notable mid/late-2026 models cited heavily across these papers are not yet catalogued and could form the next pass: **FastWAM** (`2603.16666`), **Faster-WAM** (`2608.04404`), **Motubrain** (`2604.27792`), **Motus2** (`2608.30237`), **OpenWAM** / **OpenWAM-α**, **LaWAM**, **ImageWAM**, **Qwen-RobotManip** (`2606.17846`), **LingBot-VA 2.0** (`2607.08639`), **LingBot-VLA 2.0** (`2607.06403`), **GE-Act 2.0** (`2609.05588`), **ME-Dex 1.0** (`2609.21449`), and **ABot-M0** (`2602.11236`).
- Should `VLALagBench` (`2611.03103`) or `RoboTwin 2.0` / `RoboDojo` / `LIBERO-Plus` be added to `data/benchmarks/` so those scores can be entered directly?
