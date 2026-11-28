# Google DeepMind lineage: research log

Models: `rt-1` (Tier C), `rt-2` (Tier A, RT-2-PaLI-X-55B), `rt-2-palm-e` (Tier C variant).
Researched 2026-11-28. Every value below was read in this session from the source named next to it.

## Sources checked

| Source id | What | Opened | Used for |
|---|---|---|---|
| `brohan2023rt2` | RT-2 paper, arXiv 2307.15818 v1 (HTML view, plus PDF to cross-check table numbers) | yes | Everything on `rt-2` and `rt-2-palm-e` |
| `brohan2023rt2project` | RT-2 project page, robotics-transformer2.github.io | yes | Single current image per step, one action per step, the 8-number action example, and the absence of a code or weights link |
| `brohan2022rt1` | RT-1 paper, arXiv 2212.06817 (HTML). **The registry agent created this source file.** I only reference it. | yes | `rt-1` facets and the identification of the RT-2 robot |
| `chen2023palix` | PaLI-X paper, arXiv 2305.18565 (HTML) §3.1, §3.2, §3.3, §4.1.1, App. B.6 | yes | ViT-22B = 22B params, 32B UL2-style encoder-decoder, PaLI-X training resolutions, and the frozen ViT in PaLI-X's own fine-tuning |
| `chen2022pali` | PaLI paper, arXiv 2209.06794 (HTML) §3.2, App. B, App. G Table 25 | yes | The `webli` dataset entry: size, date, and private access |
| (not cited) | PaLM-E paper, arXiv 2303.03378 (HTML) | affiliations only | Not needed: the RT-2 paper gives every PaLM-E fact I used |
| (not cited) | RT-1 project page, robotics-transformer1.github.io | yes | Confirms the code link and the 3 Hz action rate; nothing beyond the paper |
| (not opened) | DeepMind RT-2 blog post (linked from the project page), RT-1 Google AI blog, RT-1 GitHub repo | no | — |

BibTeX came from `https://arxiv.org/bibtex/<id>` with the key renamed. Author lists were checked by script against the arXiv BibTeX.

## Decisions

- **Locators: HTML and PDF number tables and figures differently.** In the arXiv HTML, tables are numbered 3–8; in the PDF the same tables are 1–6. Figures differ too: the ablation figure is Fig. 8(b) in the HTML and Fig. 6b in the PDF. Section and appendix letters match. Locators follow the HTML as the brief asks, with the PDF number in brackets: `Table 6 (HTML; PDF Table 4)`.
- **Flagship.** `rt-2` is RT-2-PaLI-X-55B, the paper's largest model and the one most of its results report.
- **Architecture.**
  - `vlm` is PaLI-X 55B, reported from §3.3. Its children are `vision-encoder` (ViT-22B, cited to RT-2 App. D and PaLI-X §3.1) and `language-model` (the 32B UL2-style encoder-decoder, cited to RT-2 App. D and PaLI-X §3.1).
  - The children sum to 54B. That's within tolerance of 55B, and a note on `vlm` records the gap.
  - The projection layer between the vision encoder and the language model isn't sized by either paper, so I left it as a note on the edge rather than adding a component.
- **Action components.** `language-model` produces `discrete-bins`. I modelled `action-detokenizer` because the paper describes de-tokenization (Fig. 1 caption, and on the project page). Its params and initFrom are `na`, because RT-2 is "trained without any new parameters" (§1). I didn't add an `action-tokenizer`: the 256-bin discretization only builds the training targets, so it's described on the output and the detokenizer instead.
- **Training stage.** One stage, `pretrain`, labelled "Co-fine-tuning" (§3.2, App. E).
  - `trainable` is `language-model` only. `vision-encoder` is in neither list because RT-2 doesn't say whether ViT-22B was frozen. The vision-encoder component carries a note on this: PaLI-X freezes it for its own fine-tuning (PaLI-X §4.1.1), and RT-2 "adopt[s] the hyperparameters from the original PaLI-X ... papers" (§4).
- **Mixture.**
  - `rt-1-robot-data` has share 0.5, read from App. B ("about 50%"). It's a per-batch sampling weight (§3.2).
  - The web share is `derived` (1 − robot share), confidence medium, and sits on `webli`. App. B names WebLI as "the bulk" of the web data and says "many other captioning and vision question answering datasets are included as well".
  - I created `data/datasets/webli.ts` with `access: 'private'`. The PaLI datasheet (Table 25) answers "Will the dataset be distributed to third parties ...?" with "No".
  - Both amounts are undisclosed. RT-2 gives no episode count for its robot data and no amount of web data.
- **Inference.**
  - `controlHz` is stored as 3, qualifier `at-most`, asReported "1-3 Hz", confidence medium.
  - `chunk`, `executeSteps` and the output `horizon` are 1. They're read from the project page ("the robot action at the particular time step") and from §3.2 (one action vector becomes one string). Confidence medium.
  - `temporalEnsembling` is `na`, since there are no overlapping chunks. `async` and `latencyMs` are undisclosed. `hardware` is the multi-TPU cloud service (§3.3).
- **Embodiment.** `google-robot`, confidence medium. RT-2 §4 says only "a 7DoF mobile manipulator". RT-1 §4, whose data and seen-task suite RT-2 reuses, names the Everyday Robots manipulator. The Language-Table robot is used only with the 3B PaLI model, so it's excluded.
- **License.** `na`. No RT-2 code or weights were released, and the project page links only the paper, blog post, demo, videos and RT-1.
- **Evals.**
  - Six real-world results for RT-2-PaLI-X-55B: seen tasks, unseen average, emergent average, and the three emergent category averages.
  - Settings are `in-distribution` for seen tasks and `zero-shot` for the unseen and emergent evaluations.
  - I left out `trials`. Every average is an unweighted mean of sub-group rates, not a pooled proportion, so a Wilson interval would be wrong. Instruction counts (Table 5, 5 runs each per App. F.2) are in the notes instead.
  - `rt-2-palm-e` has three optional evals: seen tasks, unseen average and emergent average.
- **Facets.**
  - `rt-2` reasoning is `[]`: chain-of-thought was shown only for a further fine-tuned RT-2-PaLM-E (§4.4).
  - `rt-2` memory is `[]` with confidence medium: both sources describe one current image.
  - `rt-1` class is `generalist-policy` under PLAN §2.3. Its backbone is an ImageNet-pretrained EfficientNet-B3 vision encoder, not a VLM.
- **Lineage.** `rt-2` → `rt-1` is a `successor`: RT-2 "build[s] on the protocol proposed for RT-1" and is named Robotics Transformer 2 (§1). It reuses RT-1's discretization (§3.2). `rt-2-palm-e` → `rt-2` is a `variant` (§3.1).
- **Orgs.**
  - `rt-2` uses `google-deepmind`: the RT-2 affiliation line reads "Google DeepMind".
  - `rt-1` uses `google` and `everyday-robots`. The RT-1 model card reads "Developed by researchers at Robotics at Google and Everyday Robots".
  - I created `data/orgs/everyday-robots.ts`. Its URL is from the RT-1 paper's footnote.
- **Project page source.** Kind `blog`, with a Wayback archive link. The page has no date, so I used `2023-07`: the arXiv v1 PDF of 2023-07-28 already prints its URL.

## Conflicts

| Fact | Value stored | Other value | Where | Resolution |
|---|---|---|---|---|
| RT-2-PaLI-X-55B unseen average | 62 | 63 | Table 6 (PDF 4) vs Table 8 (PDF 6), same 55B co-fine-tuned model | Stored the main-results value; the other is in the eval note |
| Action string length | 8 dims | The §3.2 example "1 128 91 241 5 101 127" has 7 numbers | §3.2 text says "8 integer numbers"; the project page example "1 128 91 241 5 101 127 217" and the §4.4 CoT example both have 8 | Stored 8; the 7-number example looks like a typo |
| PaLI-X 55B vs its parts | vlm 55B | 22B + 32B = 54B | RT-2 §3.3 vs App. D; PaLI-X §3.1 | Kept 55B on `vlm` and noted the unsized remainder (projection layer, rounding) |
| Web data reference | n/a | §4 cites Chen et al. 2023a (PaLI-X) for web data; App. B points to Chen et al. 2023b (PaLI) for the RT-2-PaLI-X mixture | RT-2 §4 vs App. B | No stored value depends on it; WebLI appears in both papers |
| WebLI size | 9,624,017,440 instances (datasheet) | "around 10B image-text pairs" (RT-2 App. B); "10 billion images and 12 billion alt-texts" (PaLI App. B); "roughly one billion images" (PaLI-X §3.2, the filtered set) | Several | Stored the datasheet's exact instance count, with a note on the 1B filtered subset |
| HTML cross-references | n/a | HTML text says the Language-Table results are in "Table 7", but the HTML caption numbers it Table 3 (PDF Table 1) | RT-2 HTML §4.1, App. B, D, E | An HTML conversion artifact; nothing stored depends on it |

## Verify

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

## Candidate milestones

Entered for `rt-2`: `semantic-generalization` and `novel-object-generalization`.

Not entered:

- **Chain-of-thought planning in one VLA** (RT-2-PaLM-E fine-tune, §4.4, Fig. 9). It writes a "Plan:" in language before the action tokens. No capability id fits.
- **55B model in closed-loop control** (§3.3). The paper frames it as the "largest ever" model used this way, a superlative I won't record as a milestone.
- **Real-world out-of-distribution pushing on Language-Table** (RT-2-PaLI-3B, Fig. 7). Different robot and a different model size.
- **RT-1 long-horizon execution** in SayCan with "as many as 50 stages" (RT-1 §1). This is a candidate for `long-horizon-multistage` on `rt-1`; not entered because `rt-1` is Tier C.
- **RT-1 absorbing Kuka bin-picking data** to improve the Everyday Robots robot (RT-1 §6.3, Table 5). It was evaluated on one robot only, so it doesn't match `cross-embodiment-control`.

## Evals not entered

**Simulation (sim):**

| Model | Protocol details | Value | Source | Locator |
|---|---|---|---|---|
| RT-2-PaLI-3B | Language-Table simulation; PaLI 3B co-fine-tuned on Language-Table data with 5 prediction tasks; actions as "X Y" in {-10…+10} | 90 ± 10 | `brohan2023rt2` | Table 3 (HTML; PDF Table 1), App. B |
| LAVA | same | 77 ± 4 | `brohan2023rt2` | same |
| RT-1 | same | 74 ± 13 | `brohan2023rt2` | same |
| BC-Zero | same | 72 ± 3 | `brohan2023rt2` | same |

**Real-world numbers beyond the six headline results:**

- Table 6 (PDF 4) per split, as easy/hard pairs:

  | Model | Seen | Objects | Backgrounds | Environments | Average |
  |---|---|---|---|---|---|
  | RT-2-PaLI-X-55B | 91 | 70 / 62 | 96 / 48 | 63 / 35 | 62 |
  | RT-2-PaLM-E-12B | 93 | 84 / 76 | 75 / 71 | 36 / 33 | 62 |
  | RT-1 | 92 | 31 / 43 | 71 / 9 | 26 / 14 | 32 |
  | MOO | 75 | 58 / 48 | 38 / 41 | 19 / 3 | 35 |
  | VC-1 | 63 | 34 / 10 | 13 / 3 | 0 / 0 | 10 |
  | R3M | 45 | 32 / 14 | 13 / 9 | 0 / 2 | 12 |

- Table 7 (PDF 5) per group:

  | Model | Symbol 1/2/3 | Math | Logos | Nutrition | Color/Multilingual | Celebrities | CelebA |
  |---|---|---|---|---|---|---|---|
  | RT-2-PaLI-X-55B | 93 / 60 / 93 | 25 | 52 | 48 | 58 | 53 | 53 |
  | RT-2-PaLM-E-12B | 67 / 20 / 20 | 35 | 56 | 44 | 35 | 33 | 53 |
  | RT-1 | 27 / 20 / 0 | 5 | 0 | 32 | 28 | 20 | 20 |
  | VC-1 | 7 / 25 / 0 | 0 | 8 | 20 | 13 | 20 | 7 |

- Table 8 (PDF 6) ablations, average over unseen splits:

  | Model size | From scratch | Fine-tuned on robot data only | Co-fine-tuned |
  |---|---|---|---|
  | 5B | 9 | 42 | 44 |
  | 55B | not run | 52 | 63 |

- **RT-1 headline results** (Tier C, not entered): 97% on over 700 training instructions, and generalization to new tasks, distractors and backgrounds 25%, 36% and 18% above the next best baseline (RT-1 §1).

There are no LIBERO, CALVIN, SimplerEnv, RoboTwin, RoboCasa or RLBench numbers in the RT-2 or RT-1 papers.

## Open questions

- **Separate entries for other RT-2 sizes?** RT-2-PaLI-X-5B is a different size class, which PLAN §2.3 rule 3 says gets its own entry. It co-fine-tunes for 270K steps with the same learning rate (1e-3) and batch size (2048) as the 55B model, and runs at about 5 Hz. RT-2-PaLI-3B (Language-Table) uses ViT-G/14 (2B) with UL2-3B and co-fine-tunes with lr 1e-3, batch 128, 300K steps.
- **Split the web mixture?** It could become `webli` plus `web-vl-unspecified` for "other captioning and VQA datasets". That would lose the known ~50% web share unless each part gets an undisclosed share.
- **Base motion in RT-2's action space.** RT-2 §3.2 lists only end-effector deltas, gripper and terminate. RT-1 also has 3 base dimensions and a mode switch. RT-2 doesn't say whether base control was dropped.
- **Catalogue PaLI-X and PaLM-E?** Neither is catalogued, so `initFrom` and `backbone` carry names without a `ref`. Should they get entries (for example, as adjacent backbones)?
- **RT-2-PaLM-E details for a later Tier B/A pass.**
  - Training: co-fine-tuned with lr 4e-4, batch 512, 1M steps (App. E). Robot data is about 66% of the mixture (App. B).
  - Architecture: a ViT-4B vision model projects into the PaLM-E-12B decoder-only LLM (App. D).
  - Its chain-of-thought fine-tune ran for "a few hundred gradient steps" (§4.4).
- **Conditions on `real-world`.** The registry's `real-world/author-reported` protocol has no conditions and no fixed setting today. If conditions are added later, these evals will need values for them.
- **Shared org.** `data/orgs/everyday-robots.ts` was created here. The registry's `rt-1-robot-data` also references it, so it shouldn't be created a second time.
