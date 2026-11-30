# Decision Transformer reel notes

## The one idea

Offline reinforcement learning without a value function. Every step of every logged run is tagged with its return-to-go, the reward that actually followed it (c2). The run is read as a sentence of return, state and action tokens (c3) and a causal Transformer is trained only to predict the action (c6, c7). At test time the desired return is the first token, for example 1 for success (c4), and it is reduced by each reward received (c5). The reward is no longer something the learner maximizes. It is a prompt (c19).

Pinned to arXiv v1, the version the Lineage record dates. v2 changes the Atari numbers. Every number in the reel (Tables 2 and 6) and every quote is identical in both versions (source.json, `compare.py`, `check_quotes.py`).

## Prediction and how it breaks

Key-to-Door (c10): the only reward is at the door, and it is paid only if the key was picked up two rooms earlier. The datasets are random-action runs only (c11). The viewer expects that random data teaches random behavior: cloning all runs gets 1.6%, below the random policy's 3.1%. Or the viewer expects that RL must carry the reward back to the key. The paper says Bellman backups propagate slowly (c8), and CQL cannot carry Q-values over this horizon: 13.3% (c13). Decision Transformer reaches 94.6% (c12).

Said plainly on screen and in the narration: cloning only the successful runs (%BC) does as well, 95.1% (c14). With one binary reward, asking for 1 amounts to imitating the runs that succeeded. The chart is ordered by value, so %BC sits above Decision Transformer. Its footnote adds that CQL scores higher on 5 of 12 Gym datasets (Table 2, counted by `tables.py`).

Changing the requested return (§5.2, Fig. 4) is tested on Atari and D4RL, not Key-to-Door. The curves are not read, so the reel never shows an agent asked for anything but success (c18).

## The loop

The first and last frame is the overhead view: three rooms, a tangle of lavender random walks, a few gold threads, one white path straight to the key and on to the door, and a small gold 1 at its start.
- First viewing: a purposeful path among scribbles ("It learned this from ten thousand random runs").
- Last viewing: the gold threads are the runs tagged 1, floating at height 1 (invisible from above). The white path is the sentence written after asking for 1.

Measured: f0 and f884 differ by 0.008 grey levels on average (max 31, on thread aliasing). The camera sway only acts while tilted and has the reel's period.

## Generators per beat

Everything is Remotion and Three.js in one renderer (`studio/world.tsx`). No Manim, MuJoCo or Blender.

All 800 runs share one static line buffer (about 100k segments, built once). A vertex shader projects it with the reel's camera and animates it from uniforms: height, gold, the cyan value light, the highlighted run. The rooms, glyphs and walkers use small per-frame buffers, and the path uses GlowLine.

- **Hook.** The closing picture, overhead. Walkers (one dot per run) replay the dataset from the key room's entry. The path un-writes and the gold cools.
- **Problem.** A few walkers carry the key to the door and flash gold: the only reward. A cyan light then steps back from the door along those runs, about 12 steps a second and 7.5% dimmer per step. It dies in the empty room. Label: "Passed back one step per update".
- **Core.** Every successful run turns gold and rises to height 1 at once, the hindsight label, in contrast with the slow crawl. The camera tilts into perspective and a 0/1 scale appears. One run is lit while its sentence writes itself across the band (gold 1, lavender cell, white arrow). The band clears and a big gold 1 is written. The path is generated arrow by arrow on the upper layer: to the key (it glints), dashed jumps between rooms, to the door. It falls to 0 and the band ends in 0. Label: "No value function, no policy gradient".
- **Evidence.** The drawing is gone 0.4 s before the tag changes. Custom five-row chart from Table 6's 10K row, ordered by value, with random actions as a hollow reference bar. The Table 2 caveat sits in the footnote.
- **Implication.** The drawing returns tilted. The camera eases back overhead, the band fades, and the 1 brightens on "what you ask for".

The world stays above 1311 px on every frame (`keepout.ts`; the caption band starts at 1346).

## Styleframes (`studio/styleframes.tsx`)

Stills are in `reels/studio/out/decision-transformer/style-{a,b,c}.png`. Render them with `stills.sh style-a`, which passes `--props='{"styleframe":"a"}'`.

- **A, strata.** Chosen. It keeps the rooms, the key, the door and the distance between them, which is the problem. It turns the return-to-go into height, and for this task the height is exact, 1 or 0. The tilt from overhead to perspective is the reveal, and it makes the first and last frames the same picture read two ways.
- **B, manuscript.** The dataset as a page of token sentences. It makes "like a sentence" literal but reads as a table and loses the space. Kept as the band in A.
- **C, unrolled time.** Each run as a thread over time at the height of its return-to-go, with a sparse band at 1 that falls at the door. The plainest picture of return-to-go, but abstract: no key, no door, no rooms. Its insight, the fall to 0 at the door, survives in A as the gold drops.

## Open questions and catalog issues (not edited)

- `data/models/decision-transformer.ts` gives backbone GPT-2 at §3.2. The paper has no §3.2 and never says GPT-2. It cites "the GPT architecture [9]" (Radford et al., 2018), builds on minGPT for Atari and on the Huggingface Transformers library for Gym. The models are small and trained here: 3 layers, 1 head, 128-d for Gym; 6 layers, 8 heads for Atari. No pretrained language model is mentioned, so the family `llm` is doubtful too.
- The same record lists orgs uc-berkeley and google. The paper's affiliations are UC Berkeley, Facebook AI Research and Google Brain.
- The same record lists actionRep `also: discrete-bins`. Atari actions are the game's native discrete actions trained with cross-entropy (§3), not binned continuous actions. `class: generalist-policy` is also questionable: one model is trained per dataset.
- Table 2 prints the BC averages swapped (computed: 47.7 without Reacher, 46.4 over all settings). Not used.
- Table 6 gives no seed count or spread. The chart says so.
- The drawn world is illustrative: room size, entry cells and walk lengths are not given in the paper. About 3% of the drawn runs succeed, matching Table 6's random-policy column; the dataset's own share is an inference.
- The narration rounds CQL's 13.3% to 13%. The chart shows 13.3%.
