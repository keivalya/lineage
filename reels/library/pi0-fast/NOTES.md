# FAST (π0-FAST) reel: notes

## The one idea

Next-token prediction learns from what the earlier tokens do not already say (c5). Bin a finely sampled motion step by step and each token nearly repeats the last, so guessing a copy already scores well (c6) and, in the paper's case study, the model ends up copying the first action (c3). FAST compresses each one-second chunk first (c7): a cosine transform per joint (c8, c10), scale and round so most coefficients become zero (c11, c16), low frequencies first with the joints alternating (c12), then byte-pair merging (c13). The tokens then follow the motion, not the sampling rate (c22). π0-FAST is π0 trained on these tokens (c31, c26).

## Prediction and how it breaks

"Sample a motion more finely, and the model gets worse." The viewer expects more detail to help. The beads multiply from 50 to 800 a second (the case study's range is 25 to 800 per sequence, c4) and the predicted line sags to a flat copy of the first value; the arm stops. The problem beat opens twelve tokens of the drawn elbow at 800 a second: 233 233 234 234 234 235 ... and the copy guess rings true on 8 of 11.

## The loop

First and last frame: the arm mid-gesture, one second of the elbow threaded with 50 beads, the ember prediction on it, seven pale-cyan capsules, "Samples per second: 50". First viewing: a sampled curve and some tokens. Last viewing: the whole second held by a few tokens, whatever the clock; the implication sweeps the beads from 800 back to 50 while the capsules stay. Measured: f0 and f887 differ by a mean 0.42 grey levels (one frame of the arm's motion; frame 888 would be frame 0).

## Generators per beat

All Remotion and Three.js on one FlatStage with CPU projection (`studio/world.tsx`): no Manim, MuJoCo or Blender. Geometry is packed into four buffers (occluding fills, depth-tested strands, top lines, sprites) plus seven Line2 strokes for the arm. Every number inside the drawing is computed in `studio/geometry.ts` from the drawn motion (256 bins; orthonormal DCT-II at 800 samples, scale 10, round).
- Hook: rate sweep, tape of bin ticks (a tick is bright only where its token differs from the last, so redundancy is visible), collapse of the prediction, frozen arm.
- Problem: twelve ticks open into numerals with a fan from their samples; copy ghosts slide one place; rings under correct guesses.
- Core: the motion glows and the view tilts; it peels into 40 cosine lanes (frequency j/2 of joint j%2, so front to back is the flattening order; shoulder lanes dotted); rounding darkens every lane past the first eleven, far to near; survivors rise as integers (−6 6 −80 104 60 20 −24 −16 12 6 −6, then 0 0 0 …) and fold into seven capsules; the capsules are read one by one and the ember line converges coarse to fine, leaving each partial sum as filigree; the arm moves again.
- Evidence: drawing absent before the tag changes; Table I as four pairs of bars on one linear scale; Fig. 6 as a separated footnote.
- Implication: drawing returns; beads 800 to 50; the opening frame.

## Styleframes (`studio/styleframes.tsx`, stills in `reels/studio/out/pi0-fast/style-{a,b,c}.png`)

- **A, spectral waterfall.** Chosen. The motion peeled into its cosines with honest amplitudes reads at once as "a few frequencies matter": a harp with most strings still. Its depth order is exactly FAST's low-first, joint-interleaved order, so the flatten step is just reading the waterfall front to back, and rounding is visible as lanes going dark. The string-art density at the horizon comes from the math, not decoration.
- **C, convergent filigree.** Used inside the core's decode (partial sums as fading ember filigree). As a frame on its own the gripper path was a thin crescent and did not say what a frequency is.
- **B, coefficient field.** Dropped. The oblique pin matrix is exact but reads as a chart, and it needs labels to mean anything.

Render them with the scratch entry `reels/studio/out/pi0-fast/entry.tsx` (stills `fast-style-a|b|c`).

## Open questions

- No training-cost headline is used. The abstract's "up to 5x" and §VI-F's "5x fewer GPU hours" cannot be reproduced: GPU hours are never tabulated and Fig. 1 plots unlabelled points against train iterations. §VI-E's "3x fewer training steps" has no figure of steps. Evidence notes give the details.
- The diffusion comparison (Fig. 11, c26) is kept off screen: "matches" is an overall claim, the per-task bars differ (toast is lower for π0-FAST), and it comes with 7x slower inference (c27, c28). It is in the material limitation.
- data/models/pi0-fast.ts, first eval: the claim says π0-FAST "matches diffusion π0 on bussing, shirt folding, grocery bagging, toast and laundry folding", task by task. The paper says it matches "overall", and Fig. 11's toast bars are clearly apart. The record's summary also repeats "5x fewer training GPU hours", which is the paper's sentence but not reproducible from its figures. Worth a sourced rewording by the record's owner; not edited here.
- §VI-F calls the generalist comparison "zero-shot", yet laundry folding was fine-tuned (App. E).
- The drawn capsule count (seven) is the drawing's, not a measurement; the closing keeps it fixed while the rate changes, a simplification of Table I's "largely independent" (c22).
- Pace 155 wpm, 65 words, 29.6 s (implication planned at 5.0 s so its window holds 3.75 s for the loop).
