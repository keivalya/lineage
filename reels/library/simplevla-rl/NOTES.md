# SimpleVLA-RL reel: notes

## The one idea

The reward carries one bit per try: 1 if the task was completed, 0 otherwise, given to every action token of the try (c9, c10). The policy samples a group of eight tries from one start (c7) at a raised temperature, 1.6 (c8), from the action-token distributions the authors rebuilt OpenVLA-OFT to output (c4, c5). Each try is compared with its own group: reward minus the group's mean, over the group's spread (Eq. 8, c12). Tries above the average become more likely, the rest less (c13). Groups that all succeed or all fail carry no signal and are skipped (c14). There is no value model and no KL term.

The surprise: that bit is enough. On simulated LIBERO-Long, the paper's model imitating one demonstration per task reaches 17.3%. After SimpleVLA-RL it reaches 91.7%, above the same model imitating all fifty per task, 86.5%. That model reaches 98.5% after RL (Table 5, c15, c16). And because the bit never says how, the policy can succeed in ways no demonstration showed: in RoboTwin 2.0 simulation it learned to push the can instead of grasping it (c22, c23). This reel follows OpenVLA-OFT's. It does not explain parallel decoding or chunking again; it says only that this version outputs action tokens.

Pinned to arXiv v1 (2025-09-11), the only version on arXiv at access (source.json). Quotes are checked page by page against the pypdf text by `reels/studio/out/simplevla-rl/quotes.py` (26 of 26 found, locator pages agree).

## Prediction and how it breaks

"Eight tries. Two succeed. What should it learn?" The viewer expects a learner to need to be shown how. Imitation is shown how, and with one demonstration per task it mostly misses: the imitation bundle hugs the demonstration and spreads at the placement, and most endings land outside the ring. The prediction is that one bit per try, which never says how, is too little. The chart breaks it: one demonstration plus practice beats fifty demonstrations copied, in one table, under one protocol.

## The loop

The first and last frame are the same picture: the table on a diagonal, the gripper above the can, the faint dashed demonstration, and group 1's eight tries. Six end in slate outside the ring (two close on air beside the can, four set it down off target). Two end in gold inside the ring: one lifted along the demonstration, one slid along the table. The rendered f0 and f890 are identical (mean and max difference 0).
- First viewing: some attempts, two of which worked.
- Last viewing: a GRPO group compared with itself. The two gold tries are the ones above the average that will be made more likely. The low gold one is the push, the way nobody showed it, already among the successes of the first group of practice.

## Beats and generators (all Remotion + Three.js, one renderer: `studio/world.tsx` on FlatStage)

The world is projected on the CPU (`geometry.ts`, a perspective camera orbiting the scene) into three additive buffers per frame (`gl.tsx`: hairlines, mitred strokes, soft points). The cloud (150 possible tries), the montage (up to about 15 groups of hairlines) and the eight drawn tries cost three draw calls. A vertex fade and a CSS mask (1262 to 1292 px) keep the world out of the caption band; measured on every still, nothing is drawn below 1290 px. The strip (`strip.tsx`) and the chart are SVG and HTML overlays.

- **Hook.** Frame 0 is the loop frame. Heads retrace the eight tries, each carrying a faint can. On "two succeed" the two endings flash and a ripple spreads from the ring. On the question the failures dim.
- **Problem.** The tries fade. The gripper carries the can along the demonstration, now solid blue. The imitation policy's possible tries (the toy policy after imitation, temperature 1) grow along it. Their endings appear: a few gold in the ring, most slate around it.
- **Core.** The camera pulls back. The cloud loosens to temperature 1.6 and the demonstration falls back to dashes. Group 1 is traced in warm white: unscored tries have no colour. Each ending is judged (gold 1, slate 0, a ripple) and the colour floods back along the whole try. The bits fly up into the strip, the dashed average is drawn and the bars re-hang from it (+ above, − below). The successes thicken, the failures thin and the cloud shifts by one update. Groups 2 to 40 then flicker past faster and faster: each group's bits in the strip, the average climbing, the cloud gathering into two bundles (a lifted arc and a slide).
- **Evidence.** The drawing is gone 0.04 s before the scene and its tag change. Table 5 is shown as four rows in two pairs (one demonstration, fifty) on one 0 to 100% scale. The footnotes give the model variant, the four-suite averages and the starting-success requirement, attributed to RoboTwin 2.0, Table 7.
- **Implication.** The bundles return. A ripple: both earn the same 1 ("told only whether"). The dashed demonstration brightens over the lifted bundle only ("never how"). The push brightens while the lift dims, labelled "Pushing: never in the demonstrations" and "Observed separately, in RoboTwin 2.0 simulation". The cloud thins away and group 1 returns: the opening frame.
- MuJoCo, Blender and Manim are not used. A simulated LIBERO or RoboTwin arm would read as the paper's experiment.

The drawn training is real on a toy policy (`geometry.ts`): four tokens per try, groups of 8 at temperature 1.6, 0/1 rewards from a geometric check, Eq. 8 advantages, one policy-gradient step per group, dynamic sampling, no KL. Seeds (4, 170) are fixed so that group 1 has exactly one lifted and one pushed success. `stats.ts` prints the run. The toy's imitation success at temperature 1 is 17.5%, close to Table 5's 17.3% by construction. Nothing on screen states it, and the toy ends near certain success, so it is not to scale.

## Styleframes (`studio/styleframes.tsx`, stills in `reels/studio/out/simplevla-rl/style-{a,b,c}.png`)

Render with `--props='{"styleframe":"a"}'` (b, c).
- **A, rollouts.** Chosen as the language. It keeps the physical task (can, ring, pot, gripper), so success and failure are places a try ends, not abstractions. It shows a group as eight things that happened from one start. It gives the strip a world to take its bits from and give its verdict back to. And it lets the push be seen as a different shape of success, so the opening frame can carry the closing meaning.
- **B, strata.** The eight tries unrolled over task progress, each lifted to the height of its advantage above a sheet at the group's average. True to Eq. 8, but in the render the heights barely read and the task disappears. Dropped; its idea (heights from the average) survives as the strip's re-hang.
- **C, landscape.** The carry token's distribution after every group, as ridgelines receding in depth, with the push bin rising from almost nothing. The most beautiful frame and an honest picture of discovery in the toy, but abstract (one token's odds, no task), and it cannot share the loop frame. Dropped. A candidate for a longer cut.

## Numbers kept off screen, and why

- The contribution list (p. 4) says 17.1%; Table 5, §5.1 and Fig. 1 say 17.3%. The reel uses 17.3.
- Relative gains (Fig. 1's +430.1%, RoboTwin 2.0's 80%) reproduce but are not used. The reel gives rates.
- The narration rounds 91.7 to 92 and 86.5 to 87; the chart shows the table's values.
- Real-robot results (Table 6: 17.5% to 38.5% average over four tasks, sim-to-real, 50 trials per task) are in the material limitation, not the chart. §5.3's prose disagrees with Table 6 on one task name and two values (evidence notes).
- The push has no reported frequency, and the paper does not say which SFT size those runs started from. It is drawn only in the illustration and labelled as a separate RoboTwin 2.0 observation.
- The strip's numbers are the drawn group's own (average 0.25, advantages +1.73 and −0.58). They are shown as heights and signs, never as numerals.

## What changed from the inherited draft

- Narration: "Imitating a few demos" became "Copying one demo per task", so the demonstration count matches the evidence ("one demo plus practice") and pairs with "Fifty demos, copied". The duration went from 29.47 s to 29.71 s.
- Evidence and storyboard: "trained from scratch" became "SFT redone from scratch" (the paper fine-tunes from scratch with the official data and hyperparameters, not the official checkpoints), and "third-person image" became "single-view image" (the paper's words). A note now records §5.2's 0% original model. The chart sub "one starting model" was wrong (the rows have two SFT starting points) and was replaced. Row labels now name SimpleVLA-RL.
- Composition: the start pose moved from far back-left to above the can. The old one drew a giant V that dominated every frame. The cameras became orbits fitted to the content (a diagonal view, the scene centred for the hook and close, pulled back for the strip).
- Colour semantics: unscored tries are warm white, and the reward gives them their colour (gold or slate). Failures are darker. The faint demonstration is dashed, so it never reads as a try.
- New: the gripper carries a can along the demonstration; bits fly from endings into the strip; ripples on success; the montage of 39 later groups; the strip re-hangs from a fixed average line, with signs instead of toy numerals.
- An inherited type error in `geometry.ts` (reward typed as 0 | 1) was fixed.

## Errors found in data/ (not edited)

- `data/models/simplevla-rl.ts` gives backbone `Prismatic-7B` at '§3'. This paper never names Prismatic. §4.1 (p. 10) says OpenVLA-OFT uses "vision encoders and LLaMA2-7B as the backbone", and §3 does not discuss the backbone.
- The same record cites '§3' for the `built-on openvla-oft` lineage. §3 never names OpenVLA-OFT; §4.1 (p. 10) does ("We apply SimpleVLA-RL to OpenVLA-OFT").
- The same lineage delta says it "post-trains OpenVLA-OFT". The paper post-trains its own variant: action tokens with cross-entropy instead of the official MLP and L1, single-view input, SFT redone because the official checkpoints cannot be used (§4.1). Worth a note in the record.
- `org` lists Tsinghua and Shanghai AI Lab. The paper's affiliations also include Shanghai Jiao Tong University, Peking University and The University of Hong Kong.
- The summary's "dramatic" is promotional wording.

## Open questions

- The paper does not say how many RL steps or scenarios the One-Trajectory runs used.
- Pace: 62 words over 24.83 s of speech, about 150 wpm. Measured beat shares: 10.7, 14.2, 37.9, 21.3 and 16.0%.
- The core is tight (11.25 s, the storyboard minimum). Group 1's verdict gets about 5 s, the montage about 1.1 s and the converged picture about 0.4 s before the fade. If the narration ever shortens, give the convergence more time.
- 19 sound events; consider dropping the `avg` tick if the mix feels busy.
- Not yet rendered as video or reviewed (no review.json). The stills are in `reels/studio/out/simplevla-rl/` (`final.png` tiles 14 frames across the reel; `poster.png`).
