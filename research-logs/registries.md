# Registry research log: reserved datasets and benchmarks

Agent: registry. Session date: 2026-11-28. Every value below was read in this session from the source named; nothing was filled from memory.

## Files created

- Datasets (10): `open-x-embodiment`, `droid`, `bridge-v2`, `rt-1-robot-data`, `libero-demos`, `agibot-world`, `ego4d`, `web-vl-unspecified`, `web-video-unspecified`, `human-video-unspecified`.
- Benchmarks (9): `libero`, `calvin`, `simplerenv`, `robotwin-2`, `robocasa`, `rlbench`, `real-world`, `libero-plus`, `libero-pro`.
- Sources (22): `oneill2023open`, `khazatsky2024droid`, `walke2023bridgedata`, `brohan2022rt1`, `liu2023libero`, `bu2025agibot`, `grauman2021ego4d`, `mees2021calvin`, `li2024evaluating`, `chen2025robotwin`, `nasiriany2024robocasa`, `james2019rlbench`, `shridhar2022perceiver`, `fei2025liberoplus`, `zhou2025liberopro`, `jiang2026what`, `choi2026vlaeval`, `gdm2024oxerepo`, `rail2023bridgedatasite`, `libero2025repo`, `allenai2026vlaevalprotocols`, `robotwin2026leaderboard`.
- Orgs (4): `open-x-embodiment-collaboration`, `ut-austin`, `agibot`, `meta`.
- Embodiments (1): `agibot-g1`.

Referenced but not created by me: `nvidia2025gr00t` (NVIDIA agent), orgs `google`, `everyday-robots`, `stanford`, `uc-berkeley`, datasets `language-table`, `roboset`, `mutex`, `plex` (other agents).

## Sources checked

| Source | What it gave | Where |
|---|---|---|
| Open X-Embodiment, arXiv 2310.08864 (v9 PDF) | 1M+ trajectories, 22 embodiments, 60 datasets, 160,266 tasks, 527 skills, RT-X mixture lists RT-1 and Bridge | Abstract, §III-A, Fig. 2, §IV-C |
| OXE GitHub README (commit db3ec40) and linked dataset spreadsheet (CSV export) | License clause; constituents RT-1 Robot Action (73,499 eps), Berkeley Bridge (25,460), DROID (v1.1, 92,233), Language Table, RoboSet, Austin Mutex, Plex RoboSuite; total 2,419,193 episodes | README "License and Disclaimer"; spreadsheet rows |
| OXE project page robotics-transformer-x.github.io | Author list, alphabetical | page text |
| DROID, arXiv 2403.12945 (v2) | 76k trajectories, 350 h, 564 scenes, 86 tasks (verbs), 52 buildings, 13 institutions, Franka Panda + Robotiq 2F-85, 15 Hz, CC-BY 4.0; OXE ~300 scenes | Abstract, §I, §II, §III, §III-A, App. B |
| BridgeData V2, arXiv 2308.12952 (v3) | 60,096 trajectories (50,365 teleop + 9,731 scripted), 24 environments, 13 skills, WidowX 250, 5 Hz | Abstract, §3.1, §3.3, Table 1 |
| BridgeData V2 project page (commit 6d77a3b) | CC-BY 4.0, data link | page footer |
| RT-1, arXiv 2212.06817 (v2) | ~130k episodes, 13 robots, 17 months, 744 tasks, Everyday Robots mobile manipulator | §1, §4, §5.2, model card |
| LIBERO, arXiv 2306.03310 (v2) | 4 suites, 130 tasks, 10 tasks per Spatial/Object/Goal/Long, 90 LIBERO-90, 50 demos per task, 20 rollouts in paper's own lifelong protocol | Abstract, §4.2, §4.4, App. D |
| LIBERO GitHub README (commit 8f1084e) and `env_wrapper.py` | Datasets CC BY 4.0; default robot "Panda" | README License table; `robots=["Panda"]` |
| LIBERO HF dataset card (yifengzhu-hf/LIBERO-datasets) | declares apache-2.0 (conflict) | card front matter |
| AgiBot World Colosseo, arXiv 2503.06669 (v5) | 1,001,552 trajectories, 2,976.4 h, 217 tasks, 87 skills, 106 scenes, CC BY-NC-SA 4.0, AgiBot G1 hardware | §III, §III-A |
| Ego4D, arXiv 2110.07058 (v3) | 3,670 h, 931 wearers, 74 locations, 9 countries, Ego4D license | Abstract, §3 |
| CALVIN, arXiv 2112.03227 (v4) | 4 environments, 34 tasks, three train/test combinations, 1,000 five-task chains | §III-A.2, §III-C.1, §III-C.2 |
| SimplerEnv, arXiv 2405.05941 | Google Robot and WidowX tasks, trial grids, visual matching vs variant aggregation, grasp vs success | §IV-B, §V, §VI-B, App. B, App. C-C, Table V |
| RoboTwin 2.0, arXiv 2506.18088 (v2) | 50 tasks, 5 embodiments, benchmark protocol (single-task, 50 clean demos, 100 rollouts, Easy/Hard) | Fig. 1, §4.5 |
| RoboTwin 2.0 official leaderboard page | Fixed setting 50 demo_clean × 50 tasks on Aloha-AgileX, 100 trials, c2c/c2r, co-train and single-task on one board | "Benchmark Setting", listing policy |
| RoboCasa, arXiv 2406.02523 (RSS 2024) | 120 scenes, 25 atomic + 75 composite tasks, Human-50 vs Generated-100/300/3000, 24 atomic tasks, 50 trials across 5 scenes, Panda + Omron base | Fig. 1, §I, §V-A |
| GR00T N1, arXiv 2503.14734 (source `nvidia2025gr00t`, NVIDIA agent's file) | RoboCasa 24 atomic tasks; GR-1 tabletop 24 tasks (18 + 6); 100 trials, max of last 5 checkpoints; 30/100/300 demos; partial scoring on real robots | §4.1, §4.3, §4.4 |
| RLBench, arXiv 1909.12271 | 100 tasks, Franka Panda | Abstract, §I |
| PerAct, arXiv 2209.05451 (CoRL 2022) | 18 tasks, 249 variations, 25 episodes per task, 10/100 demos, multi-task | §4.1 |
| LIBERO-Plus, arXiv 2510.13626 (v3) | 7 perturbation dimensions, 10,030 tasks, 20,000+ training trajectories, Table 2 Total | Abstract, §2.2, §6.1, §6.2, Table 2 |
| LIBERO-PRO, arXiv 2510.03827 (v2) | four perturbation perspectives, 50 episodes per task, collapse to 0.0% | Abstract, §1, §4.3, §5.1 |
| Benchmark audit, arXiv 2606.04233 | shortcut probe, significance shares, CALVIN pose resampling, SimplerEnv data-source result, step limits, checkpoint selection, hardware nondeterminism, RoboCasa RSS24 and RoboTwin 50+500 protocols | §1–§6, App. A.1–A.3, App. B |
| vla-eval, arXiv 2603.13966 (v3) | undocumented-parameter swings up to 55 pp, GR00T EE-pose field, protocol incomparabilities, LIBERO 2,000-episode protocol | §I, §III-A, §III-B, §IV-A |
| vla-eval leaderboard protocol docs (commit 8e60b4f) | canonical definitions for LIBERO, CALVIN, SimplerEnv, RoboTwin 2.0, RoboCasa, RLBench, LIBERO-Plus, LIBERO-PRO | `leaderboard/benchmarks/*.md` |

## Decisions

- **Source keys.** OXE uses `oneill2023open`: the arXiv metadata lists "Embodiment Collaboration" first and then Abby O'Neill; the paper lists individuals alphabetically. AgiBot World uses `bu2025agibot` for the same reason (group author first, then alphabetical). The group names are kept as the first author entry. Docs and code pages use `<orgshort><year><slug>` with `date` set to the last commit date of the file version read.
- **Dataset dates** are the arXiv v1 date of the paper that introduced the data. For `rt-1-robot-data` the data became public later through OXE; noted on the fact.
- **Orgs.** OXE: new consortium org. DROID: `stanford`, `uc-berkeley` (affiliations of the two project co-leads). Bridge: `uc-berkeley`. RT-1 data: `google`, `everyday-robots`. LIBERO: new `ut-austin`. AgiBot World: new `agibot` (the paper also names HKU, Shanghai Innovation Institute and Shanghai AI Lab). Ego4D: new `meta` (lead affiliation FAIR; 13 universities also took part).
- **OXE embodiments** list only the three Fig. 2(a) robots that have registry entries (`franka-panda`, `google-robot`, `widowx-250`), with a note naming the 22. I did not create 19 embodiment files for robots no catalogued model uses. Marked medium.
- **OXE includes**: `rt-1-robot-data` and `bridge-v2` (paper §IV-C mixture and spreadsheet), `droid` (spreadsheet v1.1 row), `language-table`, `roboset`, `mutex`, `plex` (spreadsheet rows; files made by other agents). RH20T is not in the spreadsheet, so `rh20t` is not included.
- **AgiBot G1** is a new embodiment with category `humanoid`, following the paper's "Dual-arm Humanoid" wording, with a note that it is wheeled.
- **LIBERO demos trajectories** are derived: 50 per task (§4.4) × 130 tasks = 6,500. Marked medium.
- **Placeholders** (`-unspecified`) are Tier C with `access: 'private'` (no public release can be assumed), empty `size`, no org. `human-video-unspecified` carries both human-video types because papers use it for egocentric and other footage.
- **LIBERO** protocols use the contract's ids, setting `fine-tuned` and condition `training` (`per-suite` | `multi-suite` | `not-stated`). The definition follows the VLA-era protocol (50 rollouts per task, 500 per suite) from the audit and vla-eval, not the original paper's lifelong-learning metrics (FWT, NBT, AUC).
- **CALVIN** protocols carry no conditions, so model agents can enter results directly; training-data subset and chain count are pitfalls instead. No setting is fixed.
- **SimplerEnv** uses one condition `task` on all three protocols, with individual tasks and explicitly named averages (see the table below). No setting is fixed.
- **RoboTwin 2.0** uses three conditions: `training`, `demos`, `tasks`. "multi-task" maps to the leaderboard's "co-train".
- **RoboCasa** has two protocols: `robocasa/atomic-24` (Panda kitchen) and `robocasa/gr1-tabletop-24` (GR00T N1's GR-1 tabletop tasks, which vla-eval files under RoboCasa and GR00T N1 says are built in the RoboCasa simulator).
- **RLBench** has one protocol, `rlbench/peract-18`. Other task subsets are not catalogued.
- **LIBERO-Plus** protocol `libero-plus/total` uses the paper's Table 2 Total, not vla-eval's unweighted mean (see Conflicts).
- **LIBERO-PRO** protocol `libero-pro/core-20` uses the vla-eval 20-cell mean, because the paper defines no aggregate. A pitfall says so.
- **real-world** has kind `real`, no links, and cites the audit and SimplerEnv for why real-world numbers are not comparable, plus GR00T N1 and SimplerEnv Table V for partial scoring.

## Conflicts

| Fact | Stored (primary) | Other value | Where |
|---|---|---|---|
| OXE size | 1M+ trajectories (paper §III-A) | 2,419,193 episodes in the current spreadsheet, which adds v1.1 datasets such as DROID | `open-x-embodiment` size.trajectories, medium |
| DROID size | 76k trajectories (paper) | 92,233 episodes in the OXE spreadsheet DROID row | `droid` size.trajectories, medium |
| RT-1 data size | ~130k episodes (paper) | 73,499 episodes in the OXE spreadsheet RT-1 Robot Action row | `rt-1-robot-data` size.episodes, medium |
| BridgeData V2 size | 60,096 trajectories (paper) | 25,460 episodes in the OXE spreadsheet Berkeley Bridge row | note only; the OXE entry looks like a subset |
| RT-1 tasks | 744 (model card) | "over 700" (§5.2) | note only; not contradictory |
| LIBERO dataset license | CC BY 4.0 (GitHub README) | apache-2.0 (Hugging Face card) | `libero-demos` license, medium |
| DROID institutions | 13 (Fig. 1, §III) | "18 research labs" (§I) | summary uses 13; not stored as a fact |
| RoboCasa evaluation | 50 trials per task across five scenes (RoboCasa §V-A) | 100 trials, best of last five checkpoints (GR00T N1 §4.3, "following the protocol from RoboCasa") | pitfall on `robocasa/atomic-24` |
| LIBERO-Plus total | Table 2 Total (OpenVLA 15.6) | unweighted mean of the seven dimensions (OpenVLA 16.3, my arithmetic), used by vla-eval | pitfall on `libero-plus/total` |

## Verify

- `libero-demos` embodiment: Franka Panda comes from the environment wrapper's default (`robots=["Panda"]`); the paper text does not name the arm. Check the LIBERO paper figures or appendix.
- `open-x-embodiment` license: the README's CC-BY 4.0 clause covers "all other materials"; it is not explicit that every constituent dataset is under it.
- `rt-1-robot-data` license: left undisclosed; no explicit license found in the RT-1 paper or the OXE README.
- `ego4d` access: stored as `public` because the paper says "publicly available under an Ego4D license"; check whether access needs a signed agreement and whether that should be `partial`.
- `agibot-world` figures come from arXiv v5 (2026-10-20); earlier versions may give smaller counts. The dataset's first public release may predate the paper.
- `open-x-embodiment` scenes (~300) come from the DROID paper, not the OXE paper.
- `libero/90`: rollouts per task for LIBERO-90 are not fixed by any source I read.
- SimplerEnv visual matching multiplies trials by tuned arm colours (Google Robot) and seeds (Octo), so trial counts differ by policy; not encoded.

## Candidate milestones

None. The registry agent owns no models.

## Evals not entered

None: registry files hold no evals. Condition values model agents must use when logging sim numbers:

| Protocol | Condition key | Values |
|---|---|---|
| `libero/*` (all six) | `training` | `per-suite`, `multi-suite`, `not-stated` |
| `simplerenv/google-vm`, `simplerenv/google-va` | `task` | `pick-coke-can`, `move-near`, `open-close-drawer`, `open-drawer`, `close-drawer`, `open-top-drawer-place-apple`, `avg-3-coke-near-drawer` (mean of the first three), `avg-4-coke-near-drawer-apple` (those three plus open-top-drawer-place-apple) |
| `simplerenv/widowx-vm` | `task` | `put-spoon-on-towel`, `put-carrot-on-plate`, `stack-green-on-yellow-block`, `put-eggplant-in-basket`, `avg-4-spoon-carrot-block-eggplant` |
| `robotwin-2/clean`, `robotwin-2/randomized` | `training` | `single-task`, `multi-task`, `not-stated` |
| | `demos` | `50-clean`, `50-clean-500-randomized`, `other`, `not-stated` |
| | `tasks` | `all-50`, `subset` |
| `robocasa/atomic-24` | `demos` | `30`, `50`, `100`, `300`, `3000`, `other`, `not-stated` |
| | `demo-source` | `human`, `mimicgen`, `mixed`, `not-stated` |
| `robocasa/gr1-tabletop-24` | `demos` | `30`, `100`, `300`, `1000`, `other`, `not-stated` |
| `rlbench/peract-18` | `training` | `multi-task`, `single-task`, `not-stated` |
| | `demos` | `10`, `100`, `other`, `not-stated` |
| `libero-plus/total` | `training` | `libero-only`, `libero-plus-data`, `not-stated` |
| `calvin/*`, `libero-pro/core-20`, `real-world/author-reported` | none | |

## Open questions

- Should OXE list all 22 embodiments? That needs about 19 new embodiment files (Kuka iiwa, xArm, Sawyer, Hello Stretch, PR2, Jaco 2, Unitree A1 and others).
- Should the placeholders use `access: 'private'`, or does the schema need an `unknown` access value?
- RLBench results on non-PerAct subsets (for example the subset Action Images uses) have no protocol. Add `rlbench/<subset>` protocols once a model needs them.
- SimplerEnv Google Robot sub-splits (coke-can orientations, per-drawer results) are not separate task values; add them if a model reports only those.
- RoboTwin 2.0 results on embodiments other than Aloha-AgileX have no protocol.
- RoboCasa365 (arXiv 2603.04356) is a separate successor benchmark and is not catalogued.
