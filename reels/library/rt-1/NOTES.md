# RT-1 reel: handoff notes

## The one idea

Breadth beats bulk. In RT-1's real-world ablation (Table 7, §6.5), capping every task at 200 demos kept every task but cut 49% of the data. Generalization fell from 73% to 50%. Dropping the 25% of tasks with the least data cut only 3% of the data, and generalization fell to 54%, which the paper calls "equivalent". New instructions recombine skills and objects seen in training (Table 8). Each dropped task is one less crossing to learn from (§1, "well-connected").

## Prediction and break

Viewers expect losing half the demos to hurt more than losing 3%. Both cuts end nearly level; the tiny cut took a quarter of the tasks.

## Loop

First and last frame: a luminous skills-by-objects lattice of demo columns, faint empty cells (held-out tasks) between them. On the first view the eye goes to the tall columns, the bulk. On the second it goes to the floor: the gaps are where new tasks live, and the stubs are bridges.

## Metaphors (illustration unless noted)

1. **Particle columns.** One glowing particle column per task; height is demos. `tower_heights.json` keeps the volumes true to all four §6.5 fractions. The cap is a glass plane, and half of all the light drifts off above it as dust. The narrow cut collapses the 13 faintest columns, and their nodes go dark.
2. **Crossing streamlines.** White skill filaments along a row and coral object filaments along a column flow into the dashed cell "place pepsi can upright". Dropped tasks break filaments.
3. **Two trajectories (reported, Table 7).** The full-data point splits. One path travels far left (51% of data) and falls to 50%. The other barely moves (97%) and falls to 54%. They end level.

## Generators

- Hook, problem, core, implication: Three.js.
- Evidence: Manim or vector Remotion, for an exact chart.
- MuJoCo: none. A simulated arm would read as the paper's experiment.

## Open questions

- No trial counts or error bars; "nearly equal" relies on the paper's "equivalent".
- The dropped tasks are unlisted, so lattice positions are invented.
- Seen-task success diverges (86% narrow vs 71% capped), so the claim covers generalization only.
- Task count and object coverage are confounded.
- Evaluation counts conflict in the paper (21 vs 53 unseen); none are shown.
- Per-task counts are unpublished; the heights are a constrained invention.
