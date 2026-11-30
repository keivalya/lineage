# SayCan reel notes

## The one idea

SayCan asks every skill the robot has two questions and multiplies the answers: the language model's probability that the skill's text is a useful next step (say, c2) and the skill's affordance, a value function's probability of succeeding from the current state (can, c3, c4). The largest product runs, the step is appended, and both are asked again (c1, c9). The surprise: the value function, trained only to predict success under a 0/1 reward, already is the answer to "can I do this from here?", so grounding needs no change to the language model.

## Prediction and break

"Bring me an apple" (the paper's own example, p. 4, c6). The viewer's guess is the language model's: pick it up (the pattern of Fig. 3, c7). The arm closes on air; the apple is out of reach, and the model never sees the room (c5). Multiplying by can drops the pick to the floor (Fig. 2c, c22) and "find an apple" wins.

## Loop

First and last frame: the request, the four-step plan, four numbered points on the woven surface joined by a thread, the robot holding out the apple. First viewing: a list and a constellation. Last viewing: each point is the tallest say times can at its step. Measured: f0 and f868 differ by 0.12 grey levels on average (thread aliasing from the camera sway).

## Generators per beat

All Remotion and Three.js (FlatStage, CPU-projected 3D, one camera): no Manim, MuJoCo or Blender. The surface z = say x can is doubly ruled, so it is drawn with straight threads only.
- Hook: rewind of the plan; camera rises; the square folds into one warm line (the language model alone, every skill as if certain).
- Problem: failed reach and dashed ghost apple; warm fan from the words; no can.
- Core: the line unfolds into the square; warm fan (say); cool fan from the camera, beads fall (can); tilt reveals height = product; ring on the tallest.
- Evidence: custom two-group chart on one scale (Table 2), execution in the footnote; drawing fully absent, gone before the tag changes.
- Implication: three quick decisions with beads moving between states; ends on the opening frame.

## Styleframes (studio/styleframes.tsx)

- A, woven surface: product as height on a string-art saddle. Chosen. One rule anyone can read (the tallest wins), real depth, and it contains C: seen from straight above it is C's square, and its contour lines are C's curves of equal area. That lets the reel go 1D (say) to 2D (say, can) to 3D (say times can) in one continuous camera move.
- B, two filters: light through a say pane then a can pane. Clear, but reads as a bar chart with glass; least beautiful.
- C, area: rectangles of width say and height can. Exact, but flat and busy; used as the reel's top view instead.

Render them with the scratch entry `reels/studio/out/saycan/entry.tsx` (stills `sc-style-a|b|c`).

## Open questions

- data/sources/ichter2022saycan.ts lists seven authors starting with Brian Ichter; the paper lists 45 authors alphabetically, first Michael Ahn (source.json follows the paper; attribution "Ahn et al., 2022"). The catalog record needs a sourced fix by its owner.
- data/models/saycan.ts gives actionRep continuous-regression (§3) and the arXiv v1 date with a PaLM 540B backbone; PaLM arrived in v2 (v1 used FLAN). Worth checking.
- The No VF and Generative columns of Table 2 name no kitchen; we compare them with the mock-kitchen 84% as the paper does.
- Every say and can value is illustrative. Only pick skills use learned value functions in the experiments; navigation, place and done use fixed or distance-based scores (App. D.2).
- The v2 intro's "nearly doubles" is a v1 leftover; not used.
