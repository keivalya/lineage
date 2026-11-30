# Octo reel notes

## The one idea
Missing sensors and new sensors are handled by the same design. Every input becomes a block of tokens, and a block that an example lacks is masked out of attention (c3, c4). Readout tokens read the sequence but nothing reads them (c7), and a small head turns them into actions (c8). After pretraining, a new sensor is new tokens with a light encoder, and a new action space is a new head; the transformer's weights are kept as the starting point and the whole model is then fine-tuned on about 100 demos (c9, c10).

Why this idea and not the others:
- Open X-Embodiment data: Table II's data ablation is on Octo-Small, WidowX only, and it is a scaling story with no mechanism to draw.
- The diffusion head: the Diffusion Policy reel already explains it.
- Modular tokens: the paper's stated primary contribution (c16 context, §I). Table I tests it directly on real robots, and the attention mask itself can be drawn exactly.

## Prediction and break
Viewers expect a pretrained policy to be locked to its inputs, so that a new sensor means rebuilding it. Earlier designs are (c5, c6). Octo's mask lets attention simply skip what is absent, so attaching something new is the same operation run the other way. Evidence: Berkeley Insertion, which adds a force-torque input. Real robot, 100 demos, 20 trials: Octo fine-tuned 70%, ResNet+Transformer from scratch 10%, VC-1 5% (Table I, c12).

## Loop
The first and last frames are pixel-identical: the arc loom with a dark, dashed block where the wrist camera would be. On first viewing it is a missing piece, matched by the question "a sensor that isn't there". On the second, it is room: the place the design leaves for whatever is not there yet.

## Generators per beat (all Remotion and Three.js, FlatStage)
- **Hook.** The loom. A wave of light crosses the arcs and leaps the dark block; a tag names the block.
- **Problem.** The arcs straighten into slate wires fused into one point, inside a bracket of fixed slots with a slate head. An orange force token has no slot; the wiring scatters into lavender noise.
- **Core.** Glyphs (words, image patches, an empty dashed wrist frame) emit tokens. Arcs grow under the mask, and dim would-be arcs to the missing block withdraw. Readouts light, with light running into them. A head with a 7-trace, 4-step chunk appears, then is swapped for a 14-trace head (two arms), which resolves back to the single-arm head as the row opens and force tokens slot in, fed by a small encoder.
- **Evidence.** The loom fades out completely before the tag changes. The chart is the shared Chart plus a footnote stating the shared data and the full fine-tuning.
- **Implication.** The loom returns in the opening state. The dark block brightens; the row breathes open with empty orange sockets and closes; the last frame equals the first.

## Styleframes (`studio/styleframes.tsx`)
Rendered from a scratch entry point (`reels/studio/out/octo/entry.tsx`), not registered in Root.

- **A, arc loom (chosen).** Each permitted pair under the block-wise mask is drawn as a bundle of hairline arcs, so the mask itself is the picture. Sequence order reads left to right, arcs leap over readouts and the masked block, and colour tells who reads whom (cream task, blue camera, gold readout, orange force). It is also the most beautiful: a string-art dome.
- **B, vaults.** The same arcs rising off a reflective floor in perspective. Cinematic, but the depth turns the arcs into a tunnel of rings and hides the rule; the floor also pushed into the caption band.
- **C, mask lattice.** The query-by-key mask as isometric cells. Precise and sculptural, but it needs a matrix explanation the reel has no time for.

## Open questions
- `data/sources/octomodelteam2024octo.ts` omits Ria Doshi, who is listed on both the v1 and v2 PDFs. `source.json` follows the PDF. The data record needs a fix (not made here).
- Berkeley Bimanual trials conflict: 20 per Table I's caption, 10 per App. F-C. It is not charted, and its head swap is only drawn.
- Fig. 2 says inputs and heads can be added "without modifying any pretrained parameters", but the recipe fine-tunes the whole model. The chart footnote says so.
- Fixed after review: the 14-joint head resolves back to the single-arm head before the force tokens arrive, so the force beat matches the single-arm insertion setup in the chart.
- The narration measures 29.89 s, at the 30 s limit. Any rewording must stay shorter.
- Running `check` regenerates `reels/studio/src/generated/reels.ts`, which now includes `octo`.
