# RT-2 reel notes

## The one idea

RT-2 writes each robot action as eight integers (stop flag, six end-effector deltas, gripper), each continuous axis in 256 uniform bins. For RT-2-PaLI-X each bin is a token the model already has (c6–c8). One model, co-fine-tuned on robot and web data with shared weights (c10, c11), so a web-learned concept, like what a 3 looks like, can steer a robot-learned skill.

## Prediction and break

Instruction: "move coke can near 3" (Table 3). Its robot data never contained a 3 (c2), so the viewer predicts failure. It succeeds: real-robot symbol tasks, RT-2-PaLI-X-55B 82% vs RT-1 16% on the same robot data (Table 5, c14). Then the narrowing: no new motions (c16); only where to aim them came from the web.

## Loop

First and last image: the can behind the 3 card, gripper just opened, and above it `1 128 128 128 128 128 128 198`. First viewing: meaningless numbers. Last viewing: the release action, answering "what action should the robot take to move coke can near 3?"

## Visual metaphors

1. Web knowledge as a vast particle cloud, a constellation forming around "3"; robot experience as a thin filament of trajectories; actions as a narrow token stream drawn from the same cloud (one vocabulary).
2. Quantisation as filigree: a motion streamline snapped by a 256-tooth comb; the chosen cell lights and becomes a token.
3. Exploded view of one action: eight token-labelled parts reassembling into one closed-loop step.

Keep the filament narrow (no new motions); the cloud must not imply specific dataset contents.

## Scene generators

- Hook, implication: MuJoCo pick-and-place, lit in Three.js.
- Problem: Three.js (cloud; word tokens failing to move the arm).
- Core: Manim (bin zoom, token typing), Three.js (cloud to stream), MuJoCo (arm stepping per line).
- Evidence: Remotion typography, no illustration.

## Open questions

- Per-axis bin ranges are not given; token values are illustrative.
- The stop flag's meaning is unclear (always 1 in Fig. 7). The §3.2 example has seven numbers for eight fields.
- Which web data shows numbers is not stated (c4, medium confidence).
- Symbol 1 (the hook's group) reads 93% vs 27% over only three instructions; we use the three-group average.
- "A word it already knows" holds for PaLI-X only; PaLM-E repurposes rare tokens.
- Real control runs at 1–3 Hz (c18).
