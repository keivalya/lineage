# DreamZero reel notes

## The one idea

DreamZero is a video model that has been taught to move. A 14B image-to-video diffusion model (Wan2.1-I2V-14B-480P, c2), pretrained on web-scale video (c3), is fine-tuned on about 500 hours of AgiBot G1 teleoperation (c24) to denoise the next 1.6 s of video and the robot's 48 actions per arm together, from Gaussian noise, at one shared noise level (c4 to c8). After the chunk is executed, the real camera frames replace the predicted ones in the model's cache and it predicts again (c10). The paper's own framing: video prediction is an implicit visual planner that guides action generation (c31), trained as one model instead of a video model plus a separate inverse-dynamics model (c30).

The difference from SuSIE (the reference reel) is the point of this one. SuSIE imagines a picture and hands it to a separate policy that has to reach it. DreamZero has no second step: the motion is part of what it imagines. The reel's ending says so: "It doesn't dream, then decide. Acting is part of the dream."

The evidence is the test the title names, zero-shot: real AgiBot G1 robots, 10 tasks whose motion is absent from the robot data (c17, c18), in unseen rooms with unseen objects (c16), run out of the box with no task data (c15), 8 rollouts per task on 4 robots (c19). DreamZero reached 39.5% average task progress, the best VLA baseline 16.3% (pi0.5 from its cross-embodiment checkpoint), VLAs from image-text models only under 1% (c20 to c22). Both headline values reproduce from Fig. 9's printed per-task labels (39.49, 16.31; verify_quotes.py).

What zero-shot means here, kept straight on screen: unseen tasks and environments on the same robot it was trained on. It never means a new robot (YAM needed 30 minutes of its own data, §5.1 Q5), and the reel shows neither the cross-embodiment video experiment (Table 2, 10 to 20 minutes of video of the evaluated tasks) nor post-training (Fig. 10). Speed is not claimed: 7 Hz needs the one-step DreamZero-Flash on two GB200 GPUs, and a naive single-GPU run takes about 5.7 s per chunk (c33). That is in the material limitation.

## Prediction and how it breaks

Hook: "Untie the shoelace. Its robot data never showed this motion." The viewer's guess: a policy cannot do what it never practised. The problem beat shows what the paper observed pretrained VLAs doing on these tasks, reaching toward objects and attempting to grasp regardless of the instruction (c14): the dream above the present falls back to noise, the grippers back off, and the right one follows a slate path to the shoe and lifts it, bow still tied. The core answers with the mechanism: the motion comes from a model that has learned how things move, predicted together with the future frames. The evidence then puts the guess to the test, with the drawn task's own score under the chart (Untie Shoelaces, averaged over its four setups including a shoe: DreamZero 28.1%, pi0.5 9.4%; c27) so the illustrated untying is not read as typical, and the footnote that task progress gives partial credit and is not a success rate (c25).

## The loop

The first and last frames are the same picture (mean absolute difference 0.083 grey levels at 1080 x 1920, f0 against f895): the present on dark glass, a shoe with a coral bow and two grippers just short of the loops; above it eight pink frames stacked by time, the last one a whole picture in a dashed border; two orange worldlines threaded through them; "now" and "+1.6 s"; the instruction in quotes. On first viewing it is a scene with a glowing column above it. On the second, the column is one prediction that holds both the future pictures and the motion: the orange threads were the actions, dreamed with the frames.

## Beats and generators (all Remotion and Three.js, one renderer: `studio/world.tsx`)

- **Hook.** The opening frame. A twinkle runs up the beads on "never showed this motion"; the worldlines are the motion.
- **Problem.** The predicted block re-noises and dissolves (the baseline predicts actions only). Push in. The grippers back off to the start; a slate dashed path takes the right gripper to the shoe's side; it closes and lifts the shoe off the table, its outline left behind; the bow stays tied. Label: "Pretrained VLAs: reach and grasp".
- **Core.** The camera rises and pulls back; braids of lavender worldlines light from the floor up around the tower, each braid one thing turning, swaying or circling through time (motion of the kind a video model learns; drawn, not data). Label: "Wan2.1 video model, 14B parameters". Noise fills the next 1.6 s; the camera returns and the braids dim. One dial turns through 16 steps and frames (wobbling line art) and worldlines (scattered beads settling onto curves) sharpen together; the thread between beads appears only once they have nearly settled. Label: "Frames and actions, one noise level". Then the block descends into the present: the real grippers ride the worldlines where they cross it, and each frame that arrives is replaced by the real picture, the present's edge lighting as it does. Label: "Real frames replace the predicted ones". A new block condenses fast from the real frames, the loops pulled through, and the robot starts on it as the stage fades.
- **Evidence.** The drawing is gone before the tag changes. Custom chart on one 0 to 100% scale: the baselines grow first, then DreamZero on "39.5%"; three footnotes and the untying values.
- **Implication.** A new attempt: noise above the present condenses once more; on "Acting is part of the dream" the worldlines brighten and settle; the opening frame.
- MuJoCo, Blender, Manim: not used. A simulated arm would read as the paper's experiment; the drawn scene is original line art.

Every sixth bead lies in a frame's plane (30 Hz actions against 5 frames per second, c8, c9), so each frame is pierced exactly where it draws its gripper: the alignment the paper argues for, made visible without a label.

GPU cost per frame: two Ink layers (triangles, hairlines, soft points; three draw calls each) and one occluder quad under the present, seven draw calls however many lines and beads a frame holds. The busiest frames (braids plus noise) stay under 20k segments and 1.3k points, well inside the buffer caps (90k segments, 40k triangle vertices, 12k points).

## Styleframes (`studio/styleframes.tsx`, stills `reels/studio/out/dreamzero/style-{a,a2,b,c}.png`)

Render with `npx remotion still src/index.ts dreamzero out/dreamzero/style-a.png --props='{"styleframe":"a"}' --public-dir=../library/dreamzero/out --gl=angle`.

- **A, tower of time (chosen).** Height is time: pictures lie flat at their moments and the actions are worldlines through the block of predicted frames. It is the only one of the three in which "the actions are inside the dream" is a spatial fact rather than a caption: the worldlines pass through the frames, and the predicted block can descend into the present, which turns re-anchoring on real frames into a visible event. It also separates the paper from SuSIE's corridor, where pictures stand apart and a thread runs between them. A2 is the same language mid-core, with the braids behind and the block half condensed.
- **B, score.** An editorial timeline: a strip of eight frames above two beaded action traces, six beads under each frame, one dial for both. The clearest statement of the 5 Hz to 30 Hz alignment, but flat and diagram-like, and the thumbnails are too small to read on a phone. Kept as an idea: the aligned beads in A.
- **C, chronophotograph.** One picture face on with the future laid over it as a multiple exposure. The most legible shoe, but the stacked grippers clutter, and it is close to SuSIE's onion-skin frame and to "imagine a picture" framing. Dropped.

The inherited draft had these three; this pass rebuilt A: a higher camera (25 degrees) so the present and frames read, a taller and narrower block, no braids in the opening frame, braids rebuilt as distinct bundles rather than a curtain of hairlines, smooth noise instead of zigzags, the sole removed from intermediate frames, and on-frame beads marked.

## Stills checked

`reels/studio/out/dreamzero/f{0,100,175,225,280,330,400,446,490,535,640,700,790,850,895}.png` and `poster.png` (tiles `r1.png` to `r4.png`). No lit world pixel is below row 1284 in any of them (caption band starts at 1346); the forest braids fade out between 1256 and 1288. At most one explanatory label at the top and one in the scene, plus the "now" and "+1.6 s" tags (27 px).

## Changes from the inherited draft

- Narration: "just reach and grasp" became "often reach and grasp", the paper's word (c14), as one caption cue so the boundary is a real pause. "It doesn't dream, then act" became "It doesn't dream, then decide": DreamZero does execute after predicting, but it does not derive the actions in a second step. 63 words, 29.88 s measured.
- Labels: "VLA baselines" became "Pretrained VLAs", as §5.1 Q2 observes.
- Chart: rows renamed so each says what was trained on what; the three footnotes simplified; GR00T N1.6 pretrained stays off the chart (its printed AVG, 5, does not reproduce from its per-task labels, 4.38; it is below pi0.5 either way).
- Storyboard visual descriptions, simplifications and takeaway rewritten to match what is drawn; the memory-below-the-present idea was dropped (it hides under the present's glass), and its simplification with it.
- Studio: Reel.tsx written; world.tsx and geometry.ts reworked (lifted shoe in the problem beat, larger grippers, sagging laces once pulled through, braids, smooth noise, dashed thick path, replacement flash); keep-out tightened to 1256 to 1288 px.

## Open questions

- `data/models/dreamzero.ts`, eval 39.5: the note says "Pretrained VLA baselines: 16.3%". Fig. 9 gives 16.3% for pi0.5 (pretrained) alone; GR00T N1.6 (pretrained) is 5% printed (4.38 from its task labels). The note echoes the paper's plural sentence; worth a sourced precision fix by the record's owner (not made here).
- `data/models/dreamzero.ts`, summary: "running closed-loop at about 7 Hz" holds for DreamZero-Flash at one denoising step with every optimisation on two GB200s (Table 1, Table 3, §6); four-step DreamZero takes about 350 ms per chunk (Table 3). The record's inference notes say this; the one-line summary does not.
- The paper does not say which variant, step count or hardware ran the Fig. 9 evaluations.
- The Untie Shoelaces row of Table 6 has four setups (a shoe, a ribbon on a box, the knot of a box, the knot of a package), so 28.1% is over all four, not shoes alone. The reel draws a shoe; the footnote names the task as the paper does and says it averages four setups.
- Fig. 9 draws error bars on the averages but prints no values; per-task results are 8 rollouts each.
- Pretrained baselines "may have encountered some of these tasks" in cross-embodiment pretraining (§5.1 Q2); not on screen, since it only strengthens the comparison.
- Audio has been checked by measurement only (about 146 wpm while speaking, 2.1 words per second of reel); nobody has listened to narration, score and sound design together.
- Running `check` regenerates `reels/studio/src/generated/reels.ts`.
