# BeT reel: research handoff

## The one idea
BeT rounds each continuous action to its nearest k-means centre (a "stone") and keeps the remainder as an offset. A transformer gives every stone a probability, so two separate modes can both hold probability while the gap between them holds none. It samples one stone and adds that stone's offset, so the action is exact (c1–c7).

## Prediction and break
Viewers expect rounding to lose detail, and one model to pick one answer or average. Regression does average, and its output lands in the empty gap (c8). The rounding is what keeps both modes alive, and the offset brings the precision back (c11, c12).

## Loop
The first and last frames are one picture: glowing particles (demonstrated moves) around the robot, with faint stones among them. The first time, it reads as a cloud of motion. The second time, each particle reads as a stone plus a fine vector, and each cluster as one word in a vocabulary of moves.

## Visual metaphors
1. Particle clusters as k-means bins. Stones fall in and send out ripples, which meet at nearest-stone (Voronoi) walls; Lloyd steps then slide each stone to the mean of its cell.
2. Offsets as filigree vectors. Hairlines run from each stone to its particles; the particles fold in along them, then unfurl back out.
3. Probability as light. Both fork modes light up and the gap stays dark. Regression's average sits alone in that dark.

## Generators
- Hook, problem, implication: Three.js particle field.
- Core: Three.js, fed by `bet_space.py` (real Lloyd k-means, clipped Voronoi edges, ripple arcs, per-stone probabilities), exported as JSON.
- Evidence: Remotion 2D chart, Table 1, column P2 only.
- MuJoCo: not needed. A simulated XArm could be mistaken for the paper's experiment.

`scene.py` and `bet_chart.py` are a superseded Manim prototype.

## New-engine build (Remotion)
- `studio/Reel.tsx` (composition), `studio/geometry.ts` (moves, Lloyd k-means, exact Voronoi walls, ripples, offsets), `studio/gl.tsx` (in-place GL buffers, camera rig, projection for tags). Events in `sheet.json`.
- Drawn data: 226 moves, 8 stones, 3 Lloyd steps. Each fork mode falls in one cell (p 0.483 each); the regression mean lies exactly on the wall between those two cells, 0.65 from the nearest demonstrated move; offset 0.50.
- Camera: overview, push toward the fork, top-down for k-means, into one cell for offsets, low for the shafts, side-on for the sampled offset (so it is not foreshortened), back to the opening pose. Frame 0 and the last frame match (PSNR 48.6 dB; the residue is one frame of drift).
- The stage renders linear light; GL colours are linearised from the palette.

## Open questions
- Resolved: "like next words" became "a vocabulary of moves", placed at the k-means step (c3).
- Baselines are reported as 0 to two decimals. "In squares" paraphrases the paper's "respective squares".
- The Table 3 ablation numbers are unused because their normalisation is ambiguous.
- Mode frequencies differ from the demonstrations (CARLA 0.34 and 0.64 against 0.50 each). This appears in the manifest only.
- `data/models/bet.ts` says GPT-2; the paper says minGPT.
- Resolved in the shared frame: attribution and honesty tag are on separate lines.
