# mini-VLA and pico-WAM

Added 2026-11-28 at the author's request.

## Sources checked
- github.com/keivalya/mini-vla: README, `models/encoders.py`, repository metadata (created 2025-12-02, MIT license).
- github.com/keivalya/pico-wam: README, `CITATION.bib`, repository metadata (created 2026-10-29, MIT license).
- arXiv 2611.01039 abstract page: v1 submitted 31 Oct 2026, single author, Keivalya Pandya.
- keivalya.com/pico-wam: project page (affiliation: Northeastern University; headline results).

## Decisions
- mini-VLA is classed as a generalist policy: every encoder (tiny CNN, GRU, state MLP) is trained from scratch, and the catalog's VLA class requires a pretrained vision-language backbone (PLAN §2.3). Its name is kept as published.
- pico-WAM is a world action model with pattern joint-generation (latents, separate action head): it predicts future latents and physical state, not video; image decoding is off in the paper study.
- pico-WAM's planner is recorded as sample-and-rank with a world-model scorer: 256 candidates over 12 steps, one action executed, then replanning.
- Lineage: pico-WAM is built on mini-VLA (README: "extends mini-VLA with a world model and an external planner"); mini-VLA is inspired by Diffusion Policy (README: "generates action using diffusion policy").

## Verify
- mini-VLA's affiliation: recorded as Northeastern University, which pico-WAM's README and project page give for the same author; the mini-VLA README itself names no affiliation.
- mini-VLA's training amounts (100 episodes, batch 64) come from the README's example commands, not a fixed recipe.

## Evals not entered
- pico-WAM's Push-T results (coverage +12.2 pp with simulator scoring, 95% interval 9.4–15.0; +4.8 pp restart advantage from counterfactual branches, interval 1.5–8.0) are on a custom protocol with no catalogued benchmark.
