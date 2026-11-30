# OpenVLA reel notes

## The one idea

Adapting OpenVLA to a new robot does not need all 7.2 billion weights retrained, but every layer, vision included, has to move a little. LoRA freezes the weights and gives each linear layer two thin trainable matrices whose product is as large as the layer (c5, c6). On real Franka-Tabletop tasks it matched full fine-tuning, 68.2% vs 69.7%, with 1.4% as many trained parameters, while training everything except the vision encoder (94% of the weights) reached 47.0% and the last layer alone 30.3% (Table 1, 33 rollouts per strategy; c8, c9).

Candidates weighed against the text:
- **7B open beats 55B closed.** The abstract's 16.5 points pools 230 rollouts over two robots and two task suites. Per suite: WidowX 70.6% vs 50.6% (Table 4); Google robot 85.0% vs 78.3%, comparable (Table 6). RT-2-X wins semantic generalization, and App. C attributes part of the WidowX gap to RT-2-X's uncleaned Bridge data (it was queried for its second-most-likely action). Too many caveats for a thesis; kept in the evidence notes.
- **Fused DINOv2 + SigLIP.** The ablation gives 5 points on 8 tasks and the authors say it helps "in only some cases" (Table 9), against 30 points for OpenX data. Not the centre.
- **Efficient adaptation.** One table, one protocol, a real robot, a result with a structure that surprises (parameter count does not predict success; reaching the vision encoder does), and the paper's own first for VLAs. Chosen. Quantization (Table 2) is a separate result and is left out.

Parameter counts: OpenVLA 7B (Abstract), 7,188.1M trained in full fine-tuning (Table 1), 600M vision encoder plus 7B Llama 2 (§3.1); RT-2-X 55B, Octo 93M, RT-1-X 35M (§5.1); LoRA r=32 97.6M, r=64 195.2M (Table 1).

## Prediction and break

"How many must change?" Viewers guess all of them, or just the top. Full retraining is the expensive answer; the chart breaks the cheap guess (last layer only, 30.3%) and the "most of it" guess (all but vision, 47.0%), while 1.4% spread through every layer matches the full retrain.

## The loop

First and last frame: the exploded tower of weight planes, each with two thin ember strips on its edges and a smooth swell across it, a robot and its scene below, seven token cells above. First viewing: a model. Last viewing: the 1.4% that adapts every layer, vision planes included.

## Styleframes

`studio/styleframes.tsx`, rendered through the reel composition with `--props='{"styleframe":"A"}'` (B, C).
- **A, exploded tower.** Weight planes stacked over the robot's table, vision planes at the bottom, tokens on top; each plane with its two thin matrices on its front edges and their product as a smooth swell. Chosen: it is the only frame that shows the whole claim at once (every layer, vision included, from camera to action), the axonometric view keeps it precise, like an exploded watch, and its first state doubles as the loop frame.
- **B, weave.** One layer, frontal, as cloth, with the two thin strips at its margins. The clearest picture of "two thin matrices, one full-size product", but it cannot show "every layer". Its margin-strip idea went into A: the thin matrices are drawn as thin grid ribbons beside each plane's grid.
- **C, signal flow.** Light rising from the camera through seven layer gates to the tokens. The most cinematic, but it invents a signal path, and its gate bends do not correspond to a low-rank structure. Dropped.

## Generators per beat

All Remotion and Three.js (FlatStage, an axonometric world in one rotated group, so labels project exactly).
- Hook: tower relaxes from adapted to pretrained; the arm brightens; a scan climbs.
- Problem: rough full-rank relief and ember heat on every plane.
- Core: freeze; close on one plane; strip B and strip A draw in; their product sweeps the plane; pull back; every plane, vision last.
- Evidence: tower gone; custom five-row chart with trained-parameter counts and the variant footnote.
- Implication: frozen tower returns; strips light everywhere at once; settles into frame 0.

## Open questions

- Table 1 tests a SigLIP-only variant pretrained on Octo's mixture (footnote 4), not the released checkpoint. On screen as a footnote.
- Standard errors are about 7 points; LoRA and full fine-tuning overlap. Per task, frozen vision beat full fine-tuning on one out-of-distribution condition (Table 8).
- "All linear layers of the model" is read as including the vision encoder's layers; the paper does not list them.
- The abstract's "fine-tuned on consumer GPUs" is not backed by Table 1 (59.7 GB at batch 16, a single A100 for 10-15 h). The reel claims neither.
