# π0 reel: notes

## The one idea

The language model inside π0 never outputs an action. A second, smaller set of transformer weights, the action expert (300M beside the 3B PaliGemma, c8, c9), holds the robot's state and fifty action tokens. Those fifty actions start as Gaussian noise, and ten forward-Euler steps of a learned flow carry them into one chunk: a second of motion at 50 Hz on the two-arm robot (c10, c11, c4). At every step the expert reads the language model's cached view of the images and words through shared attention, and the language model never reads back (c12, c13, c25). So the answer to "how does a language model fold a shirt?" is that it steers a flow.

Credit: action chunking (ACT), flow matching, Transfusion's flow loss and Liu et al.'s separate weights all come from earlier work. π0's claim is the combination (c15).

## Prediction and how it breaks

The viewer's guess is that a language model would write the actions out as words. The problem beat shows that guess as an illustration: tokens arrive one at a time, snapped to bins, while the robot's clock sweeps 700 slots every second. The paper's own claim is that high-frequency chunks and dexterous tasks are a major challenge for autoregressive VLAs, and that OpenVLA does not support chunking or high-frequency control (c3, c5, c6). The token rate drawn there is not measured.

## Evidence

Fig. 7, shirt folding on the bimanual ARX robot. Every model is prompted right after pre-training on a task that is in the pre-training data (c17, c24), with 10 binary trials (c19). The counts: π0 10 of 10, π0-small 5, OpenVLA 0, Octo 0 (c20). The exact values come from the authors' blog chart (Wayback 2026-01-06), and the bar geometry of the paper's vector Fig. 7 decodes to the same values (`reels/studio/out/pi0/fig7.py`). On-screen caveats: the task was seen in pre-training, and the baselines trained for fewer steps, though a 160k-step π0 still beat them (c22). The reel never says zero-shot, because v3 and v4 renamed that evaluation "out-of-box". It also never claims an ablation (c23), and uses no multiplier.

## The loop

Frame 0 and the last frame match (SSIM 0.9986 at 1080x1920): noise in the chunk's fourteen lanes, both stacks dim, the arms waiting over a flat shirt. On the first viewing it is static. On the second it is the next second of motion, about to be steered. The closing beat lights the language model (nothing leaves it), lights the threads and the fan, and lets the curves give way to fresh noise with the same seed as frame 0.

## Beats and generators (all Remotion + Three.js, one renderer: `studio/world.tsx`)

- **Hook.** The opening frame. Ten quick pulses condense the noise; a playhead runs 25 actions and the arms reach. The curves are the drawn arms' joint angles, from inverse kinematics (`geometry.ts`).
- **Problem.** Rewind, the expert fades and 700 empty slots appear. Tokens drop one at a time onto a bin ladder while the playhead sweeps at 50 per second.
- **Core.** Push in to the stacks. The expert assembles beside the language model, with one-way attention threads. A single pass lights the language model and it stays lit (cached). Fifty action tokens send noise down a fan. Ten pulses, a quarter second each, move every value along a straight thread. The camera turns to the side, so flow time recedes as depth (styleframe B): noise at the back, curves at the front.
- **Evidence.** The drawing has gone. Custom chart: one task, trial ticks, counts on every row, and a footnote.
- **Implication.** Back to the opening angle: glow, threads and fan, fresh noise, the opening frame.
- The flow is the exact flow-matching field of a toy distribution (the chunk with a small spread) on π0's linear path, integrated with 10 Euler steps.
- MuJoCo, Blender and Manim are not used. A simulated arm would read as the paper's experiment.

## Styleframes (`studio/styleframes.tsx`; stills `reels/studio/out/pi0/style-{a,b,c}.png`, entry `reels/studio/out/pi0/entry.tsx`)

- **A, motion score.** Chosen as the language. It holds the whole explanation in one vertical picture: understanding (two stacks), the chunk (fourteen lanes) and the body (arms whose joints are the curves). Mid-flow it tangles; resolved it reads like a score.
- **B, flow volume.** Flow time drawn as depth turns every value's path into a straight thread, so each lane becomes a ruled surface. It is the most beautiful of the three and the one most specific to flow matching, but alone it loses the robot and the language model. It is used inside the core as the revelation, and as the poster.
- **C, twin stacks.** An architectural close-up of the expert reading the cached language model. Clear, but on its own a striped wall. Its content lives in A's push-in.

## Open questions and data issues

- `data/models/pi0.ts`, lineage `rectified-flow`: the locator `§III-B` does not exist (§III has no subsections in any version). The linear, optimal-transport path is in §IV, p. 5. Needs a sourced fix by the record's owner.
- `data/sources/black2024pi0.ts` lists the 24 arXiv authors. The RSS 2025 proceedings index lists 25, adding Laura Smith. Not wrong for arXiv; worth a note.
- The values for π0-small, OpenVLA and Octo come from the blog chart, not the paper text; the paper's figure geometry matches them.
- Only the reach toward the sleeves is drawn; the paper does not print the shirt-folding prompt, so none is quoted.
- Pace: 70 words, 29.8 s, about 165 wpm measured by `check`.
