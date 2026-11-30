# OpenVLA-OFT reel: notes

## The one idea

OpenVLA writes each action as seven discrete tokens, one decoder pass per token, each token fed back before the next (c1, c8). Planning eight steps ahead that way costs 8 x 7 = 56 passes in a row, which is why the original model never chunked (c3). OFT gives the decoder 56 empty slots that differ only in position, lets them attend to each other in both directions, fills them all in one pass and reads each out as a continuous value trained by L1 distance (c5 to c9). The surprise: the change that removed the wait also raised success. With the same inputs on LIBERO (simulation), parallel decoding with chunking took average success from 76.5% to 90.2% and throughput from 4.2 to 108.8 actions per second; continuous L1 actions added the rest, 95.3% at 109.7 per second (c10 to c16, c30).

Which choice matters most: parallel decoding with chunking, evaluated together (+13.7 points, LIBERO-Long +32.8, and all of the speed). Continuous L1 adds 5.1 points at no speed cost. Diffusion instead of L1 gives 95.4%, the same within 0.1 (c15). This reel follows OpenVLA's (LoRA): OFT still fine-tunes with LoRA, rank 32 (c25), and the reel does not explain it again.

## Version

Pinned to arXiv v1 (2025-02-27), the version the Lineage records date. v2 (RSS camera-ready) changes Table II's diffusion row (10.1 Hz, 0.792 s to 4.2 Hz, 1.907 s) and regroups Table I. Everything the reel uses is identical in both (source.json). Quotes are checked against both texts with `reels/studio/out/openvla-oft/quotes.py`.

## Prediction and how it breaks

Filling every slot at once, without each token seeing the one before, looks like it should be cruder (the authors say it may be less expressive in theory, c20). The chart breaks that: the one-pass recipe was faster and more successful, in the same simulated protocol.

## The loop

First and last frame: the plan face-on (8 steps x 7 numbers as mint curves), the gripper at the start of its lit eight-point path, the coral object on the table line. Measured difference f0 against f882: 0.02 grey levels mean, 1 max. First viewing: a finished plan, about to be spelled out token by token, which the turn then shows was 56 passes deep. Last viewing: the same picture, seen at an angle just before, one plane, one pass. A single pass flash at the border on "in one pass" rhymes with the hook's seven flashes for one step.

## Beats and generators (all Remotion + Three.js, one renderer: `studio/world.tsx` on FlatStage)

The world is projected on the CPU (orthographic, a turn and a tilt, `geometry.ts`) into three buffers per frame (`gl.tsx`: hairlines, mitred strokes, soft points), so the filaments (1540 arcs) and the corridor (56 frames) cost three draw calls. A keep-out fade (1286 to 1316 px) and a CSS mask keep the world out of the caption band.
- **Hook.** Frame 0 is the plan. It drains; seven blue tokens are spelled into the first column, each chosen from a small bin histogram, each with its own pass flash and a tick.
- **Problem.** The camera turns: every token sits one pass deeper, inside a corridor of 56 frames. The remaining 49 tokens are written, accelerating, the feedback thread zig-zagging column to column; the gripper waits.
- **Core.** The corridor folds flat into 56 empty mint rings. Filaments between every pair rise off the plane into a string-art shell (each slot sees every other). One pass frame sweeps through; all slots fill at once (reveal) and the path lights. The first answer's errors are graded against a dashed demonstration (L1 segments shrink). The gripper runs the eight steps without waiting.
- **Evidence.** The drawing has gone. Three rows, one protocol (LIBERO, four suites, the same inputs): success bars on 0 to 100% and measured actions per second per row; footnotes for trials, the baseline row's source and the per-query decomposition of the speed.
- **Implication.** The flat plan returns at an angle, one pass sweeps through it, and the camera turns face-on into frame 0.
- MuJoCo, Blender, Manim: not used. A simulated LIBERO arm would read as the paper's experiment.

## Styleframes (`studio/styleframes.tsx`, stills in `reels/studio/out/openvla-oft/style-{A,B,C,L}.png`)

Render with `--props='{"styleframe":"A"}'` (B, C; L is the loop frame).
- **A, corridor of passes.** Chosen as the language. Depth counting sequential passes makes the cost of token-by-token decoding visible in one image (the zig-zag thread through 56 frames is "each waiting on the last"), it carries the gripper and the plan in the same space, and it gives the loop its double reading (face-on, a deep corridor and a flat plane look the same).
- **B, score.** Seven staves, eight beats, every note joined to every other by string-art chords. The most beautiful frame, but it cannot show the sequential cost. Its chords became the core's filaments, lifted off the plane into a shell.
- **C, coil.** A pass as one turn of a coil (56 turns) against a single ring. Clean and true, but abstract, with no link to actions or motion. Dropped.

## Numbers kept off screen, and why

- The abstract pairs 26x with 97.1%. 97.1% adds a wrist camera and robot state and runs at 71.4 Hz, 17x (c26). The reel pairs 26x with 95.3%, the variant it was measured on, with the baseline's inputs.
- 56 passes to 1 is a count, not the speedup; the measured gain is 26x (a query 0.240 s to 0.073 s that returns 8 actions instead of 1). The footnote shows the decomposition.
- §III's 0.33 s per action disagrees with Table II's 0.240 s; neither is narrated.
- The 76.5% baseline row comes from the OpenVLA paper, not a rerun (c19); the footnote says so.
- The narration rounds 76.5% to 77 and 95.3% to 95; the chart shows the table's values.
- Real-robot ALOHA results use OFT+ (with FiLM), rubric scores and 10 to 24 trials per task (c27): the limitation, not the chart.

## Open questions

- data/models/openvla-oft.ts cites '§3' for actionRep (continuous regression), the backbone and the lineage deltas. In the paper §III (Preliminaries) describes the original OpenVLA's discrete tokens and the cost of chunking; parallel decoding, continuous actions and L1 are §IV-B, and the recipe is §V-E. Locator fix for the record's owner.
- The same record's summary lists proprioception as part of the recipe; §V-E names three components (parallel decoding with chunking, continuous actions, L1). Robot state is an additional input of the full LIBERO configuration (Table IV, §V-D).
- data/sources/kim2025openvlaoft.ts gives venue 'arXiv'; the arXiv comment on v2 says accepted to RSS 2025. Not wrong for v1, worth a note.
- The paper gives 7B (§III) and 7.5B (§VI-D) for OpenVLA; the record uses 7.5B with a note. The reel uses neither.
- The drawing's plan values, errors and demonstration are illustrative; the paper shows no per-slot outputs.
- Pace: 64 words over 25.4 s of speech, about 151 wpm. The storyboard's planned core window is 14 s so the measured core keeps 10.5 s of picture (scene length is at least 75% of the planned window); measured shares are 13.7, 15.2, 35.7, 23.3 and 12.1%.
