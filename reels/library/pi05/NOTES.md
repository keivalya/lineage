# π0.5 reel: notes

## The one idea

A home robot cannot practise in every home, so π0.5 learns mostly elsewhere. 97.6% of its first-phase training examples do not come from mobile manipulators doing household tasks (c7). Other robots, in homes and in labs, supply the low level, how to move (c9, c27). Web captions, questions and object boxes, hand-labelled subtasks and people coaching it in words supply the high level: what things are and what comes next (c10 to c13, c28 to c31). One model then writes the next step as text and produces the motion for it (c14 to c16, c36). The surprise is in Fig. 8. In mock homes it had never seen, a model trained in 104 other homes did about as well as one trained with the test homes. Without pre-training on the other robots' data, both scored far lower (c20, c21).

How it differs from SayCan (that reel explains scoring a fixed skill list with a language model and value functions): here the same network writes the subtask token by token and then acts on it. There is no list to choose from and no separate planner. The paper itself contrasts this with "two separate models" and cites SayCan as reference [2] (c15, c36). The last core label says it in six words: "No separate planner, no skill list". The action expert, flow matching and FAST tokens are not drawn, because the π0 and FAST reels explain them.

## Prediction and how it breaks

The hook is "This robot has never seen this kitchen" (c1, c2). The viewer expects that to work, a robot would have to have practised in kitchens like this one, so more data from the robot itself is the obvious fix. The problem beat shows why that fails. The camera rises until the kitchen is one dark tile in a lattice of homes that runs past every edge of the frame, and only 104 tiles light, the homes in its mobile robots' data (c5). The core then shows most of the knowledge coming from elsewhere. The evidence settles it: training elsewhere matched training there, but only with the other robots' data.

## Evidence (Fig. 8, p. 9)

- One study, one protocol: four tasks (dishes in sink, items in drawer, laundry basket, make bed) in mock test homes, scored as average task progress (share of rubric points; App. B, c24 to c26).
- Two groups of bars on one 0 to 100% scale:
  - First pre-trained on other robots' data: 104 other homes 86%; with the test homes 83%.
  - No pre-training: 104 other homes 5%; with the test homes 39%. Both groups use the same row order, so 86 against 5 and 83 against 39 line up.
- Values come from the embedded raster, re-measured independently for this handoff. Gridlines put 0% at px 847 and 100% at px 32. Readings: line point at 104 locations 86.5% (band 80.7 to 92.3); bars 83.0 (79.2 to 86.7), 38.9 (32.4 to 45.4) and 5.0 (1.6 to 8.3). They match evidence.json.
- The subtitle says "read from Fig. 8". The footnote says it is one study with a reduced recipe; that all four tasks were in training (App. B) and the test homes were unseen except by the two "with the test homes" models (§V-B, Fig. 8 caption); that 86% is a line point and the rest are bars; and that the paper defines neither band nor whiskers. It does not claim equal samples for every row, because the paper states that only for the location splits (c18).
- The 86% is drawn with an outlined box for the figure's shaded band, and the bars with whiskers, so the two interval types look different.
- The narration's subject is the training data ("training elsewhere matched training there"), not π0.5, because Fig. 8 is a study variant (c17, c18).
- Fig. 10, Fig. 13 and the real-home results (Fig. 7b, 65% to 94% per task) are not on screen: one chart per reel, and no mixing of experiments. They are in the ledger and the material limitation.

## The loop

The first and last frames are the same picture. The plate is over the sink, the orange path is complete, "put plate in the sink" sits beside the ring, the command is quoted at the top, and faint cyan and white threads arrive from above with no visible origin. On the first viewing the threads are decoration. On the second, they are the other robots, the web and people's labels, which the closing beat has just drawn down into the ring. Measured: f0 and f889 differ by a mean of 0.057 grey levels (the camera sway's period is the rendered length).

## Beats and generators

Everything is Remotion with Three.js, using one renderer (`studio/world.tsx`) on a FlatStage with CPU projection. Each frame packs into three buffers (additive segments, sprites, occluding quads) plus about eight Line2 strokes for the arms, paths and ring. The atlas frame has about 31k segments (counted), the core an estimated 25k, against a 70k buffer. No Manim, MuJoCo or Blender: a simulated robot would read as the paper's experiment.

- **Hook.** The opening frame, with the 50-bead orange action chunk. The task rewinds along its two chunks.
- **Problem.** The camera rises in log distance from 17.5 m to 2.5 km. The kitchen fades as it shrinks to a tile. The lattice has 61 × 61 floor plans, and 104 of them light in a soft cloud with every one on screen. A dashed ring marks the kitchen's own unlit tile.
- **Core.**
  - A light lifts off each lit home and flies into the home cluster of a band of sources, while the camera returns.
  - The band holds homes (104 glyphs), other robots, web frames and phrases. 1,084 threads run into the ring, and the home bundle is 26 of them (2.4%).
  - As each source is named, its threads pulse through the ring. The cyan bundle goes to the arm, which flexes. The white bundles go to the plate (a box closes and a "plate" tag appears) and to the words.
  - The ring writes "pick up plate", the arm picks the plate along chunk A, then the ring writes "put plate in the sink" and the arm carries it along chunk B.
  - The drawing fades out before the honesty tag changes.
- **Evidence.** There is a beat of empty ground, then the custom grouped chart (`Evidence` in Reel.tsx). It checks its rows against `FIG8` in geometry.ts.
- **Implication.** The drawing returns with the band. On "Its knowledge is borrowed" every glyph slides down into the ring and the threads thin to the opening's.

## Styleframes (`studio/styleframes.tsx`; stills `reels/studio/out/pi05/style-{a,b,c}.png`, entry `reels/studio/out/pi05/entry.tsx`)

- **A, borrowed light.** Chosen as the language. One vertical picture holds the whole argument:
  - where the knowledge comes from (the band), its proportions (the home bundle is 2.4% of the threads), one model (the ring), words then motion (subtask text, then the orange chunk), and a physical task in a kitchen.
  - It reads with the sound off, and its faint-thread version makes the loop work.
- **B, atlas of homes.** Used as the problem beat. Its scale makes "practising in every home is impossible" visible without a word, and it is the most striking of the three. On its own it cannot show the mechanism.
- **C, two staves.** Dropped. Subtasks on an upper staff and action chunks on a lower one is an exact description of hierarchical inference, but it reads as a chart, its labels wrap, and it loses the kitchen and the sources' proportions.

## Changes from the inherited draft

- **Problem label.** "About 100 homes in its training" became "Mobile robot data: about 100 homes". The non-mobile arms (ME) were recorded in "a wider range of homes" (§IV-C), so its training covers more than about 100 homes (c5).
- **Evidence narration.** "it matched a model trained there" became "training elsewhere matched training there". "It" read as π0.5, but Fig. 8 is a reduced-recipe study. "both performed far worse" became "both scored far lower", which also gives a two-line caption with no orphan word.
- **Core labels.**
  - "Mobile robots in homes: 2.4% of pre-training" became "Pre-training: 2.4% from mobile robots in homes".
  - "Arms in other homes and labs" became "Other robots, in homes and labs", because CE includes mobile bases.
  - "Words first, then motion" became "No separate planner, no skill list", the SayCan contrast. New claim c36 (autoregressive subtask decoding, p. 5); c15 now notes that SayCan is the paper's reference [2].
- **Chart.** The 86% is marked as a line point with its band. The footnote is rewritten so it is true for every row, and appears with the first group, not the second. The second group now has the same row order as the first. Bars grow on the matching words (bars1 at evidence.0+1.45, bars2 at evidence.1+0.15).
- **Caption band.**
  - Before, the island ran to px 1519 and was cut by a fade that reached px 1320. Now the keep-out fade runs from px 1200 to zero at px 1288, 58 px above CAPTION.top.
  - The camera is raised (elevation 22°, shift −1.0) and the floor grid is shortened.
  - Measured: rows 1290 to 1345 hold only ground and glow (max 19 of 255) in every spot-check.
- **Arm kinematics.** The drawn arm could not reach the plate: the target was 1.19 m away with 0.97 m of links, so the forearm stretched. The robot now stands closer and the plate sits nearer the sink (reach at most 0.87 m). The idle arm is folded in front of the body, so on screen it no longer converges with the picking arm.
- **Atlas.** The camera was at 1.25 km, and about half of the 104 lit tiles were off screen or clipped. Now it is at 2.5 km with a 61 × 61 lattice, and the 104 lit tiles all fall inside a soft ellipse of the stage. The tiny kitchen no longer smudges at the centre: it fades, and the output bundles are gated by the ring. The lattice appears earlier in the rise.
- **Timing.** The implication's planned window is 4.9 s, so the measured reel is 29.68 s with the longer evidence line. The pace is about 159 wpm spoken and 133 wpm over the reel.
- **Storyboard.** Descriptions now match what is drawn. The problem beat has no thread bundle, and the implication returns in the end state.

## Open questions

- Fig. 8 gives no trial count. App. B's default is 10 evaluations per task. The band and whiskers are undefined.
- The baselines "do not use any of the other co-training tasks in the pre-training phase". The study's pre-training is "robot action prediction data without mobile manipulation data", which the reel reads as other robots' action data (ME, CE). If that mixture also held non-action tasks, "other robots' data" would be narrower than the paper's wording.
- Fig. 8 says "locations". The reel says "homes" because the mobile data is from about 100 home environments (§IV-C).
- The band merges the two training phases. VI joins only in post-training and CE leaves (c8, c11). The simplifications list this.
- The drawn routing (cyan to motion, white to words and the plate) is the paper's framing (c9, c10), only partly borne out by its ablations. Web data made no significant end-to-end difference in Fig. 10 but did in Figs. 11 and 13 (evidence notes). In the network everything trains one set of weights.

## Data errors (not edited)

- `data/models/pi05.ts`, second eval (Fig. 8): the claim reads "Trained on about 100 locations, π0.5 performs about as well in unseen mock homes as a baseline trained on those test homes." The Fig. 8 models are a reduced study recipe, not π0.5 (pre-trained without mobile manipulation data, then 40k post-training steps; §V-B, p. 8). The claim should name the study variant.
- `data/models/pi05.ts`, the evals with `setting: 'zero-shot'` (real homes, Fig. 8, Fig. 12): the homes are unseen, but the four evaluated tasks are in the training data (App. B, p. 17). "Zero-shot" may read as unseen tasks. Worth a note or a different setting by the record's owner.

## Shared-code suggestions (not made)

- `Frame.tsx` captions: balanced line breaks (`text-wrap: balance`) would stop single-word second lines. One cue here had to be reworded to avoid "behind." alone on a line.
- `Frame.tsx` honesty tag: it is 22 px, below the 24 px minimum the brief sets for tags.
- `layout.ts`: a shared world keep-out (for example, zero at px 1288) with a smooth fade helper. Each reel's `gl.tsx` currently re-implements it with different bounds.
- `overlays.tsx` `Chart`: grouped rows, whiskers or bands, value labels clear of the interval, and a footnote slot. π0.5, π0 and SayCan all hand-roll this.
