# ACT reel: research handoff

Source: arXiv 2304.13705 v1, the only version. Every quote in `evidence.json` has been checked verbatim against the PDF.

## The one idea

Deciding one step at a time lets small errors compound over hundreds of steps (c1, c2). ACT predicts 100 actions per decision, which cuts the effective horizon a hundredfold (c3–c5). It then re-plans every step anyway and averages the overlapping chunks (c6, c7). In simulation, chunking alone took mean success from 1% (k = 1) to 44% (k = 100), with a slight taper after that (c9–c13, c17).

## Prediction, broken

The viewer expects that deciding every step is the most precise. Instead the per-step trail drifts off the demonstrations and misses. The twist: ACT does decide every step, but each decision is a whole chunk.

## Loop

The first and last image is the peg at the start, the demonstrations ahead and the counter at 0. It first reads as "400 tiny decisions ahead" and finally as "commit to 100 steps, revise every step".

## Visual metaphors

1. **Demonstrations as a streamline field.** The demos form a luminous bundle, and darkness means no data. Compounding error is a noisy particle that leaves the field and accelerates (c1). It's a toy, so label it.
2. **Chunks as filigree.** Each decision emits a 100-bead filament. The ensemble is a comb of filaments, each born one step later, converging at the "now" plane into one point weighted toward the oldest (c7).
3. **Horizon as wireframe terrain.** 400 decision spikes (k = 1) relax into 4 plateaus (k = 100).

Evidence stays plain Fig. 8a columns, and nothing illustrated is on screen with them.

## Generators

- Hook, problem, core and implication: Three.js. MuJoCo only if labelled as our illustration. A Manim inset for the weights is optional.
- Evidence: Manim or a native Remotion chart.

## Open questions

- Fig. 8a's 21%, 42% and 41% come from the figure's embedded data. The text states only 1% and 44%.
- k = 400 is labelled "fully-open-loop" in the figure but "close to open-loop" in the text.
- Why the ensemble avoids compounding error is only hypothesised.
- The sim episode length is unstated, so the 400-step episode is illustrative.
- "ACT" is spoken as letters. Confirm with the owner.
- The CVAE objective is omitted (Fig. 8c).
