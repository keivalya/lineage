# PerAct reel: notes

## The one idea

PerAct turns acting into detecting. The next keyframe position is one voxel of a 100³ grid of the scene (c2, c3, c12), and it is scored by a Perceiver Transformer that reads all 8000 voxel patches and the instruction's words at once (c4, c5, c6). What makes the right voxel findable is not looking closer but looking at everything. Three identical drawer handles can only be told apart by a model that sees the whole cabinet together with the word "middle" (c8, c16).

Credit where it is due: voxelized keyframe actions come from C2FARM (c7). PerAct's contribution is the Transformer's global view, language conditioning and one multi-task agent.

## Prediction and how it breaks

"Open the middle drawer." The viewer expects a detector to find the handle by looking at handles. Up close the three crops are voxel for voxel the same, so a local view can only guess. Fig. 4 bears this out: seven C2FARM-BC variants with limited receptive fields stay at chance (about 33%), and PerAct is the only agent above 70% (c9 to c11). The chance level is the problem beat's own picture, three equal lights.

## The loop

The first and last frames match (SSIM 0.9989 at 1080×1920): the lattice, the cabinet, the gripper waiting and one blue voxel with crosshairs at the middle handle, under the quoted instruction. On the first viewing it is a point of light. On the second it is the action, found because the whole scene and the words were read together. The closing wave runs through every patch and converges on that voxel ("Seen whole, it lights up").

## Beats and generators (all Remotion + Three.js, one renderer: `studio/world.tsx`)

- **Hook.** The lattice (20³ patch centres, the real count), the cube frame, a cabinet of shaded coral cells. One lit voxel divides into three equal lights.
- **Problem.** Push in. A wire window closes around each handle. The crops move out toward the viewer, then up into a row: identical. Label credits earlier voxel agents.
- **Core.** Rise and pull back. Filigree runs from 1300 sampled patches and from the four word tokens into a ring of 256 latents, the ring turns, and the lines fall back to every patch. A blue score cloud condenses (all handles lit, the middle strongest). The brightest voxel lights up and a planner path takes the gripper to it. The cloud re-forms in empty space (c21) and the drawer slides out to it.
- **Evidence.** The drawing has gone. Fig. 4 as two bars with chance marked. PerAct's bar is open-ended past 70% because the paper gives a threshold. On-screen caveat: one task, thresholds, not exact values.
- **Implication.** The drawer closes, the camera returns, the cube frame flashes, the wave converges and the score condenses, then everything collapses to the opening frame.
- MuJoCo or Blender: not used. A simulated arm would read as the paper's experiment.

## Styleframes (`studio/styleframes.tsx`, stills in `reels/studio/out/peract/style-{a,b,c}.png`)

- **A, luminous lattice.** Chosen as the language. It keeps the physical scene, the identical handles and the action as a coordinate (crosshairs to the grid's faces), which is the explanation.
- **C, attention filigree.** Used inside the core for the Perceiver read. It is the most beautiful way to show "all at once", and it needs the cabinet underneath to mean anything.
- **B, tomography.** Dropped. The exploded slices are the most striking graphic of the three, but they dissolve the cabinet and the handle puzzle, and would need a second scene language.

## Open questions

- Fig. 4 numbers are thresholds from the text. The figure's curves are not read.
- Fig. 4 agents may be single-task or multi-task; the paper does not say.
- The headline multipliers (34x, 2.8x, 1.33x, 2.83x) and "25/36" do not reproduce from Table 1 (evidence notes; `reels/studio/out/peract/table1.py`). None are shown.
- Few demos, verified but kept off screen: 10 or 100 per task in simulation; 53 in total for 7 real tasks, 20% to 90% success over 10 trials, with no baseline (c18). That is the material limitation.
- Only translation is drawn; rotation, gripper and collision outputs are named in the simplifications.
- The pace is about 162 wpm. The narration was rephrased to bring pace and wpm into the contract range (69 words, 29.4 s).
