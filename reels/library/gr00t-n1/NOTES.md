# GR00T N1 reel: notes

## The one idea

Human video shows hands at work but records no motor commands (c1): 2,517 hours of it in GR00T N1's pretraining (c2), against 88 hours of the humanoid's own teleoperation (c5). GR00T N1 labels the video anyway. A separate model (a VQ-VAE) reads a frame and the frame a fixed window later and must squeeze them into a code from which its decoder, given the earlier frame, can redraw the later one (c8, c9). The code is forced to hold what changed, so after training the encoder serves as an inverse dynamics model and its continuous embedding is used as the action label (c10). Fig. 4 retrieves similar codes for the same move made by robots and by human hands (c12). The video is then trained as one more body, the "LAPA" embodiment, through its own encoder beside the robots' (c11, c16, c17). So the action was there all along, between the frames.

Credit: latent actions from frame pairs come from LAPA (Ye et al., 2025). The paper's contribution is training one humanoid model on human, generated, simulated and real robot data together with them.

## Prediction and how it breaks

The viewer's guess: a robot can only imitate data that records its commands, and video has none, so video is useless. The hook shows a gold code between two frames, then removes every code ("Not one motor command"). The problem beat makes the guess look right: only the humanoid's own short strip carries recorded (blue) actions. The core breaks it: the change between two frames becomes the code.

## Evidence

Table 3, real Fourier GR-1, 13 tabletop tasks in four categories, average success with partial credit, 10 trials per task (5 for machinery packing) (c20, c21, c24, c26). Post-trained on a tenth of each task's demos (c22): GR00T N1 42.6%, Diffusion Policy trained only on those demos 10.2%; on all the demos, 76.8% and 46.4%. The averages are means over the 13 tasks of Table 5 (recomputed in `reels/studio/out/gr00t-n1/table3.py`: 42.62, 10.23, 76.76, 46.45). On-screen caveat: different models, not an ablation; the gap is pretraining and architecture together (c23). GR00T N1 is in flow orange (its action family on the site), Diffusion Policy in slate; the all-demos group is drawn quieter because it is context, not narrated. The reel never says that human video or latent actions caused the gain: no experiment isolates them. The only inferred-action ablation (Fig. 9, generated videos with inverse-dynamics labels in post-training, c28) is preliminary and changed between arXiv versions, and stays in the material limitation.

## The loop

Frame 0 and the last frame (881) are the same picture: two frames of a hand carrying an apple to the left, a gold code between them, the edges of the neighbouring strips. SSIM 0.998 at 1080×1920 (mean grey difference 0.11; the residue is the playheads' last 1/30 s). First viewing: a decorative mark that goes out on "Not one motor command". Second viewing: an action inferred from the change between two frames. Playheads, sway and every periodic motion repeat with the reel's length.

## Beats and generators (one renderer: Remotion + Three.js, `studio/world.tsx`)

All geometry is projected on the CPU into seven packed buffers (ribbons, hairlines, soft dots, ground fills), one draw call each, so the keep-out bands are exact in pixels: nothing reaches past 1296 px, and labels stop at 1280.

- **Hook (0–4.0 s).** Close over the hero strip; the camera rises over lanes of film, hands at work in every frame; on "Not one motor command" every code goes out, leaving dashed empty rules.
- **Problem (4.0–7.6 s).** Tilt up the lanes to their far edge: the humanoid's own strip, three frames turned crosswise, blue recorded bars in its gaps, rising through a blue ring into the humanoid. Labels: "Human video: 2,517 hours", "Humanoid demos: 88 hours". The only drawn proportion is this one: lanes that run off into the dark against three frames.
- **Core (7.6–18.0 s).** Tilt down to the pair; everything else recedes; the strip parts at the gap. String art: faint threads from a grid across both whole pictures and bright ones from the moving hand close onto one point between the frames (the encoder). The point unfolds into the code. A dashed gold copy of the earlier hand, driven by the code, slides into the later frame and lands on the hand (the decoder). A robot-arm strip slides in over the next lane, the same move with a gripper and recorded actions; its hourglass closes onto a similar code (visibly close, not identical), joined by a dotted line. Label: "Similar codes, hand or gripper". Pull back: a wave of codes runs through every human gap, the arm strip unrolls, a gold ring draws beside the two blue ones, and the video's codes rise through it into the humanoid.
- **Evidence (18.0–24.5 s).** The drawing has faded out before the tag changes. Custom chart, two groups on one 0–100% scale, values beside every bar, footnote.
- **Implication (24.5–29.4 s).** The far end returns once the chart has gone; on "between the frames" the camera descends the lanes; the arm strip slides away, the far end fades as it leaves the frame, and the camera settles on the opening frame.
- Manim, MuJoCo and Blender are not used. A simulated robot would read as the paper's experiment, and the idea is about pictures, which line drawings carry.

## Styleframes (`studio/styleframes.tsx`; stills `reels/studio/out/gr00t-n1/style-{a,b,c}.png`, entry `reels/studio/out/gr00t-n1/entry.tsx`)

- **A, floor of film.** Chosen. It holds the whole explanation in one language: video as frames, the action as the thing in the gap (empty, recorded or inferred, told apart by dash, bars and colour), the encoder as a string-art hourglass that literally squeezes two pictures to one point between them, and two bodies with similar codes side by side. The same floor scales up to "thousands of hours" and out to the humanoid without a cut, and the loop is free: the opening close-up is a gap with a code in it.
- **B, chronophotograph.** One plate per body, the move as superimposed poses, the change as gold trajectories. Striking, and it rhymes hand with gripper, but it has no frames and no gap, so "between the frames" loses its picture, and point trajectories suggest pose tracking, which the latent action model does not do. Dropped.
- **C, constellation.** The latent space as luminous clusters of tiny frame pairs, coloured by body, grouped by move (Fig. 4's two latent actions). The most abstract, but its glyphs are illegible at phone size, the cluster layout is pure invention and it loses the physical anchor. Dropped; its finding lives in A as the similar codes.

## What changed from the inherited draft

- Dropped the stepped data pyramid. Drawn with terraces of decreasing size it claimed that human video outweighs robot data, but Table 7 has real-robot data as the largest pretraining category (3,288.8 h, 88.4 h of it the GR-1's). The paper's Fig. 1 ordering holds only with the web data behind the VLM, which GR00T N1 does not sample.
- Narration: "Every source becomes another body" became "Video becomes one more body". Robots already are bodies; the paper treats action-less video as additional embodiments (c16).
- New labels with Table 7 hours cite c2 and c5. c27 is cited by the evidence beat and the material limitation. Claims no longer used on screen (c6, c7 pyramid; c13 generated hours; c15, c29 simulation) were removed from the ledger. c14 is cited for "infers the rest".
- Rebuilt `geometry.ts` and `world.tsx` (new layout, new hand, gripper and robot-hand drawings, code glyphs, string-art encoder, decoder redraw, rings and rising actions); `gl.tsx` kept. Wrote `sheet.json`, `Reel.tsx`, `styleframes.tsx`, this file.
- Chart: the subhead now states the 5 trials for machinery packing.

## Open questions and data issues (not edited)

- `data/models/gr00t-n1.ts`, the 76.8 and 42.6 evals: their claims say the model "averages … across four GR-1 tabletop task categories". Table 3's average is the mean over the 13 tasks of Table 5, not over the four category columns (that mean would be 76.4 and 44.5). The values are right; the wording needs a sourced fix by the record's owner.
- `data/sources/nvidia2025gr00t.ts` follows the arXiv metadata ("Xingye Da"); App. A of the PDF spells "Xinye (Dennis) Da". Not wrong for arXiv; worth a note.
- "From scratch" for the real-robot Diffusion Policy is inferred from §4.3 and §4.4 (c23, inferred, high).
- The hand and gripper codes are drawn similar, not identical, because Fig. 4 shows similar latent actions ("consistent") with no measure of how close; the drawn difference is not to scale.
- The hand is a stylised line drawing; it reads as a pinch, not an anatomical study.
- Pace: 64 words over 25.5 s of speech, about 151 wpm; 29.4 s in all.
