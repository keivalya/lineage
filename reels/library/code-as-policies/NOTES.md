# Code as Policies reel notes

## The one idea

The language model does not pick a skill; it writes the policy, as code (c3, c4). Code can hold what a plan in words cannot: a call that asks perception where something is, arithmetic that turns "a bit" into a number, and one general control call that does the moving. Shown a prompt whose example wrote "toward the left" as `+ [-0.3, 0]` (c5), Codex wrote "a bit to the right" as `+ [0.1, 0]` (c6, c7): opposite sign, smaller magnitude. Nothing is trained for the new instruction (c19).

## Prediction and break

Hook: "Move the red block a bit to the right. How far is a bit?" A fan of ghost destinations shows the vagueness. The viewer expects a robot to need a skill for this, and the problem beat confirms it for word plans: "Move a bit right" has no trained skill to land on (c1, c2). The break: the model writes two lines instead, and every part of them executes on the table (perception probe, one-cell offset, pick-and-place arc).

## Evidence

Table III, unseen attributes and unseen instructions, long-horizon family, simulated tabletop, 50 trials per task: CaP 80%, NL planner 64%, CLIPort (30k demos) 0% (c14). Note on screen: CLIPort reached 79% on seen tasks (c18), so the 0% reads as no generalisation, not a broken baseline. The chart says "simulated": the real robots were demonstrated, not measured (c20). The narration voices code against words only; the CLIPort row is read on the chart with its caveat beside it.

## Loop

First and last frame: the block one grid cell right of its dashed outline, the comment and two code lines above it, fine threads from `get_pos`, `0.1` and `put_first_on_second` down to the crosshair, the offset and the arc. First viewing: a block and some code. Last viewing, after "The policy was written.": that code is the robot's entire policy for the sentence.

## Generators per beat

All Remotion: Three.js through the shared FlatStage (projected fine lines, additive light, bloom) and HTML typography in Roboto Flex. No Manim, MuJoCo or Blender: the world is a table, four objects and a suction tool, and the mechanism is typography meeting geometry.

- hook: projected table and objects; ghost fan (noise lavender); code dims, block rewinds.
- problem: word plan typeset; three threads to skill slots, one frays.
- core: prompt in muted type; the answer types token by token; each token fires its own geometry (cyan probe, mint offset, ember arc).
- evidence: shared Chart, drawing faded out.
- implication: threads re-form into the opening frame.

## Open questions

- The paper never states the unit of 0.1 (the 5 cm example uses 0.05, so metres is likely). The reel shows no unit.
- The §III-B example is a printed model output; the paper does not say it ran on a robot. The robot that executes it is drawn and tagged as illustration.
- Table III's UA UI spatial-geometric CLIPort cell (0.01) disagrees with Table VI (1.3); that family is not charted.
- Hierarchical code generation (the abstract's "central" method, Table I 81 to 95 on RoboCodeGen) is left for another reel.

## Styleframes (studio/styleframes.tsx; stills in reels/studio/out/code-as-policies/style-A/B/C.png)

- A, threads: string-art bundles of fine light leave each code token and land on what it means on the table (cyan from `get_pos` to the block, mint from `0.1` to the offset, ember from `put_first_on_second` to the arc). Perspective table, objects as luminous edges on dark bodies.
- B, blueprint: plan view, hairline grid and ruler, dimension lines; the code annotates the drawing through orthogonal leaders. The written 0.1 and the example's 0.3 sit on one scale.
- C, tree: the two lines parsed into an expression tree that hangs above the table; leaves drop threads to the world.

Chosen: A as the language, because the light that runs from a token to the world is the paper's idea itself (code that grounds words in percepts and actions), and it is the most beautiful of the three. From B it borrows the dimension lines, the ruler and the 0.3 against 0.1 comparison, and the camera tilts toward B's plan view only while the numbers are compared. C dropped: the tree hides the code line the viewer must read, and its drops tangle.
