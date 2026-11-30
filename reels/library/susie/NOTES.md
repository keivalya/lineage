# SuSIE reel notes

## The one idea

SuSIE splits a task between two models that meet in a picture. An image-editing diffusion model (InstructPix2Pix, so Internet-scale pretraining) is fine-tuned on robot and human videos to turn the current camera picture and the instruction into a picture of the scene a few steps ahead (c1 to c4, c7: 11 to 14 steps for real-robot data). A goal-reaching policy, trained on robot data only and never given the words (c8 to c10), drives the arm to that picture; after 20 steps a new picture is imagined from wherever the robot is (c11, c12). It never plans a path or a video, only the next picture (c13).

The surprise the reel builds on: the near imagined picture is better guidance than the real final one. Given a real photo of the finished task, the same kind of policy (trained for final goals) grasped the bell pepper in 1 of 20 trials; following SuSIE's imagined pictures, 10 of 20 (Table 3, c22 to c25), even though SuSIE also had to read the instruction (c23).

Why this idea and not the others: the CALVIN result (Table 1) and the RT-2-X comparison (Table 2) show that SuSIE works but not why. Table 3 isolates the mechanism (subgoal guidance), and Scene B also has an unseen background and an unseen bowl, so the zero-shot part is in the same chart.

## Prediction and how it breaks

Hook: "This picture hasn't happened yet." The viewer's natural guess after that is to show the robot the finished scene. The problem beat does exactly that and the grasp fails (c24). The core answers with a picture that is near, not final. The evidence then shows all three real scenes from Table 3, so the large Scene B gap is not read as typical (A: 83 vs 87%, C: 78 vs 88%).

## The loop

The first and last frames are the same picture (mean difference 0.078 grey levels at 1080 x 1920): the present in solid lines, one dotted picture one step up the corridor with the gripper already around the pepper, an ember thread of beads between the two grippers, the instruction in quotes. On first viewing it is a scene and a ghost. On the second it is the robot's entire plan: "Its only plan is the next picture."

## Beats and generators (all Remotion and Three.js, one renderer: `studio/world.tsx`)

- **Hook.** Opening frame; the dotted picture shimmers on "hasn't happened yet".
- **Problem.** The dotted picture dissolves to noise; the camera eases back; a solid picture of the finished task stands far up the corridor; the thread stretches to it; the gripper closes off-centre and the pepper slips and rocks.
- **Core.** A field of 2,200 tiny frames lights far behind (pretraining); strips marked with a gripper or a hand stream to the slot ahead (robot and human videos). A faint copy of the present slides one step up (the editor's input), filaments run from the quoted instruction, and noise condenses into the edited picture in 50 steps. The thread tightens, the gripper reaches its dotted twin, the dots pass in front of the present and settle onto it. Then twice more, fast: gripped and lifted, then in the bowl, which lands just as the stage fades.
- **Evidence.** The drawing is gone before the tag changes. Custom chart on one 0 to 100% scale: Scene B in full (5%, 1 of 20; 50%, 10 of 20), Scenes A and C beneath, footnote on the oracle's training.
- **Implication.** A new attempt: the present at the start, the first picture imagined again from noise, landing on frame 0.
- MuJoCo, Blender, Manim: not used. A simulated arm would read as the paper's experiment; the drawn scene is original line art.

GPU cost per frame: two segment buffers, two point buffers and one occluder quad, so five draw calls however many lines and dots a frame holds (buffer caps 60k segments and 16k points).

## Styleframes (`studio/styleframes.tsx`, stills `reels/studio/out/susie/style-{a,b,c}.png`)

Render with `npx remotion still src/index.ts susie out/susie/style-a.png --props='{"styleframe":"a"}' --public-dir=../library/susie/out --gl=angle`.

- **A, corridor of time (chosen).** Time is depth: each picture stands one subgoal interval further up the corridor. It shows both halves of the method at once (an imagined picture, a policy closing the gap), it makes "near versus final" a visible distance, and the solid-versus-dotted encoding separates real from imagined without relying on colour. It is also the most cinematic: luminous sheets in the dark with a thread of light between them.
- **B, onion skin.** The edit laid over the present with a field of displacement arrows. Precise, but flat and diagram-like; kept as the arrival moment, when the dotted picture settles onto the present.
- **C, denoising bloom.** The imagined picture mid-sampling with every dot's trail. The most luminous, but the trails tangle into a cloud that hides the scene; kept as the edit moment (dots condensing from noise) without trails.

## Stills checked

`reels/studio/out/susie/f{0,100,180,190,200,210,240,330,390,395,400,410,420,470,500,510,515,518,535,560,590,605,700,770,790,830,860,887}.png` and `poster.png`. Nothing in the world is drawn below row 1312 (caption band starts at 1346); at most two explanatory labels at once.

## Open questions

- data/models/susie.ts locators point at §3, §3.1 and §3.2, but in arXiv v1 (the only version) §3 is the problem statement with no subsections; the method is §4 (InstructPix2Pix in §4.1 and §4.3, the diffusion policy in §4.3 and App. A.1.2). Needs a sourced fix by the record's owner (not made here).
- data/models/susie.ts names the backbone "Latent Diffusion (InstructPix2Pix)"; the paper says InstructPix2Pix and never says latent diffusion.
- data/models/susie.ts lists orgs uc-berkeley and stanford; the PDF also lists Google DeepMind (Finn, Kumar, Levine).
- data/models/susie.ts says the UniPi relation is "for faster closed-loop control"; the paper argues that whole videos burden the generator and come out temporally inconsistent (§2), not that SuSIE is faster. wamPattern video-plan-idm may also deserve a look: SuSIE uses a goal-conditioned policy, not an inverse dynamics model.
- Oracle GCBC is the same design but trained for final goals (c22), so Table 3 is not a pure test of the goal image. The chart footnote says so.
- Scene B is 2 tasks of 10 trials. The paper reports no confidence intervals.
- The number of subgoals per task is not reported; the reel draws three.
- Pace is 163.8 wpm, 70 words, 29.59 s measured. Any rewording must stay shorter.
- Running `check` regenerates `reels/studio/src/generated/reels.ts`, which now includes `susie`.
