# Gato reel: notes

Pinned to arXiv v1 (2022-05-12), the version `data/models/gato.ts` and `data/sources/reed2022gato.ts` date. v2 and v3 report the same numbers wherever v1 has them (source.json, `reels/studio/out/gato/compare.py`, `diff_v1_v3.txt`). Every quote passes `check_quotes.py` in all three versions (c33, from v3's Table 8, is used only in the notes and the limitation).

## The one idea

To Gato, a word and a torque are the same kind of thing: an integer in one vocabulary. Text is 32,000 subword ids; continuous values (joint readings, torques) are cut into 1,024 uniform bins written as ids 32,000 to 33,023; button presses reuse ids 0 to 1,023; image patches get no id and are embedded by a ResNet block (c5 to c8). One decoder-only transformer is trained only to predict the next text or action token (c9, c11). Nothing in the network says "this is a robot". The context decides whether the next token is a word or a torque (c2), and a demonstration prompt says which task (c12).

Decision Transformer also reads behaviour as a token sequence, so this reel does not lead with "a run is a sentence". Its centre is the shared vocabulary drawn to scale, and the probability that moves along it as the context changes.

## Prediction and how it breaks

- First prediction: four tasks this different need four networks. That is the field's usual practice for control (c3), and the problem beat shows it as four rings. The core breaks it: one ruler of ids, one ring, two contexts. For a chat the light spreads over the subwords. For the arm it gathers in the 3% of the ruler that holds the bins.
- Second prediction: if bigger scored higher (Fig. 8, c18), make it bigger. It breaks on a real arm's clock. The robot acts at 20 Hz (c24), the authors held the size where real-time control works (c22, c23), and even at 1.18B each 0.05 s step ran about 0.01 s over (c25, notes only).

## The result, and where Gato is weak

- Chart 1 (Fig. 8, c18, c19): "Control tasks seen in training", the paper's in-distribution framing; the protocol line follows the Fig. 8 caption. The score is the mean normalized score: 0 is a random policy, 100% the specialist RL agent that made the task's data (c16, c17). It is averaged within each control domain, then across all domains, at equal training tokens (about 5.25e11, the full run). The values are read from the curves (`read_fig8.py`, axes calibrated from their tick labels): 79M 45.4%, 364M 59.4%, 1.18B 64.7%, shown as "about". As a cross-check, the mean of v3's Table 8 over 12 simulated domains is 65.3%. The heading does not say "simulated": that the aggregate covers only simulated domains is an inference (evidence notes), so it stays off screen.
- Chart 2, separate, with its own tag (§4.1 and §5.5, c20, c21): the 51 ALE Atari games, all seen in training. Gato reaches the average human in 23. An Atari-only agent with the same 1.18B architecture reaches 44. The RL agents that made the data also outscore Gato. It is a different protocol from Fig. 8, so it is never on the same chart.
- Not used on screen: "over 450 of 604 tasks above 50%" (c32). 604 includes 8 vision and language datasets that have no expert score (c15), and Fig. 5 plots 542 tasks, 254 of them DM Lab (`tables.py`).
- Limitation, kept in the storyboard: per-domain scores run from 93% (BabyAI) to 31% (Atari) and 26% (DM Control from pixels) (c33, v3). Chat is often superficial or wrong (c27). Pretraining gave no benefit on held-out boxing (c34). On the real arm with held-out shapes it scored 50.2% against 49% for BC-IMP (c26, Table 2, a different protocol). It is offline imitation of specialists' data (c28, c29).

## The loop

The first and last frames are the same picture: four worlds around one ring inside a dial of twenty ticks, beads on the threads, and the arm reaching toward the square block. The last frame (890) differs from frame 0 by 0.14 grey levels on average, which is one frame of bead and ball motion. Ring rotation, bead phase and the bouncing dot all have whole periods over the rendered length.
- First viewing: one ring connected to four unrelated worlds, with an ornamental dial.
- Last viewing: the ring is one set of weights, held to a size that can answer a real robot twenty times a second. The dial is that second. The arm's reach is the motion the closing twenty actions produced, one step per tick, so the loop continues in motion as well as in the picture.

## Beats and generators

Everything is Remotion and Three.js in one renderer (`studio/world.tsx`). Each frame packs all lines into one segment buffer and all soft points into one point buffer: two additive draw calls, about 14k segments at most. No Manim, MuJoCo or Blender: a simulated arm would read as the paper's experiment.

- **Hook (0 to 4.5 s).** The mandala. Beads flow both ways on the threads. Each world brightens as it is named: Atari, captions, chat, robot arm. The arm grasps and lifts the square.
- **Problem (4.5 to 7.47 s).** The ring divides into four small rings, and each world's tokens circle its own ring. No label: the caption carries the line.
- **Core (7.47 to 18.28 s).** The four rings fold into a rosette and become one ring, which sinks. The worlds step into a row, each keeping its side, so none crosses the ring. The id ruler draws to scale. Tokens rain onto their ids as emission lines: words across the range, the arm's bins crowd the band, button presses land at the far left, and patches fall through with no line. Labels: "32,000 subwords" and "1,024 bins for continuous values". The arm's context writes itself under the ring, with a gold bracket over the prompt, and fine lines carry it up into the ring.
  - Cue 2: rays give every id a probability, the glow gathers in the band, and two action tokens fall into the context.
  - Cue 3: the context becomes a chat. The light travels back and spreads over the subwords, a word is written, and the chat bubble gains a capsule. The arm's context returns ("Prompt: a demonstration"), the light gathers again, the last action token is written, and the arm places the block.
  - The drawing is gone 0.04 s before the tag changes.
- **Evidence (18.28 to 25.21 s).** Fig. 8 as three bars on a scale from "0, random" to "100%, expert", with its footnote. Then the Atari chart: two grids of 51 games. Value labels never touch.
- **Implication (25.21 to 29.70 s).** The mandala returns once the chart has gone. On "Why not bigger?" the ring swells against its dial, which brightens, and settles. On "twenty actions a second" the ticks light once around in exactly one second, each sending an action bead to the arm. Label: "One second, 20 actions".

Every world element and chart line ends above 1250 px; the lowest drawn row on the review stills is 1244. The caption band starts at 1346.

## Styleframes (`studio/styleframes.tsx`)

Stills are in `reels/studio/out/gato/style-{a,b,c,d}.png` (tiled in `styles.png`). Render them with `stills.sh style-a`.

- **A, mandala.** Chosen as the language. It is the only frame that states the paper's claim as a picture: one set of weights, four worlds. It holds the ring that becomes the clock, so the opening and closing can be one image read twice. The string-art ring is the most beautiful object of the four.
- **B, ruler.** The same line-art language, rearranged into the mechanism. It is too busy as a still: four labels, a magnifier and a stream, with rays crossing everything. Kept, simplified, as the core. The magnifier was dropped. The context moved under the ring so the input lines and the output rays never cross, and the bins became a spike, not a lens.
- **C, braid.** Four strands braided into one cable entering the ring, in perspective. Striking, but it misstates the method. Gato does not interleave tasks into one sequence: each sequence is one episode or document, and batches mix domains (Fig. 2). Dropped.
- **D, spectra** (added in this pass, since A and B share one language). Each world's tokens appear as emission lines on one shared id axis, plates stacked like spectrograms. The arm's lines crowd a bright column at the right edge, and patches run as a dim strip because they have no id. The clearest picture of "one vocabulary", but there is no ring, so no "one set of weights" and no loop. Its emission lines are what the core's rain leaves on the ruler.

## What changed from the inherited draft

- Narration: "Usually, each task gets its own weights." The old "every task trains its own weights" was ungrammatical. "Bigger scored higher: on average, about 65% of expert." The old "up to about 65%" read as a ceiling; it is a cross-domain average.
- The evidence is now two charts in sequence, each with its own tag, instead of Fig. 8 bars with the Atari counts in a footnote. Chart head: "Control tasks seen in training", in the paper's own framing (an earlier draft of this pass said "Simulated", an inference, and was corrected).
- `read_fig8.py`: the x-axis calibration picked up the axis title and the y label, and reported the curves ending at 10.4e11 tokens. It now reads 5.25e11, consistent with the run's length of 1M steps × 512 × 1,024 tokens. The y readings are unchanged.
- Composition written from the skeleton: `Reel.tsx`, the core layout and timing, the context row, the next-token glow (spiky for words, a peak in the band for bins, travelling between the two), the merge and regroup paths, the arm drawing, the loop, the poster and the honesty-tag split.
- Removed an unsourced detail from my own first pass: button presses were drawn at "ids 0 to 17" for an Atari action count the paper does not state. They now use the paper's range of 0 to 1,023.
- Title: "A word or a torque" (was "One stream, every task", which overclaims "every").

## Catalog issues (not edited)

- `data/sources/reed2022gato.ts` lists 5 of the 20 printed authors, without diacritics ("Zolna", "Gomez Colmenarejo"; the paper prints Żołna, Gómez Colmenarejo).
- `data/models/gato.ts`:
  - The `gpt-2` inspired-by edge cites §2.3, but no version of the paper mentions GPT-2. §6 names GPT-3, Gopher and Flamingo as inspirations.
  - The `decision-transformer` edge cites §2; Decision Transformer appears only in §6, Related Work.
  - The summary says images become "discrete tokens"; image patches are embedded by a ResNet block, not discretized (§2.2, c8).

## Open questions

- That Fig. 8 aggregates only the simulated domains is an inference (evidence notes), consistent with Table 8's mean; §5.1 says "each domain listed in Table 1". It is kept off screen.
- Fig. 8 values are pixel readings, good to about one point. Only the ordering is in the text.
- The Atari counts come from different rollout budgets (50 per game for Gato, 500 for the specialist). Both are counts of games whose mean reaches the average human. Not shown on screen.
- The shared Frame draws the honesty tag at 22 px, below the 24 px floor asked for tags in this pass. That is shared code, not changed here.
- The 1.2B "operating point" is the authors' design statement (c23). The paper reports no experiment with a larger model on the robot, and the swelling ring is labelled as an illustration.
