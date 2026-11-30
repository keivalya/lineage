# Reels contract

Lineage reels are 15–30 second vertical videos that explain one research insight: a problem, the idea that solves it, and the evidence. They are visual abstracts that teach, not paper summaries. This file is the production standard for every reel, whoever or whatever produces it. It sits on top of the repo's working rules and data conventions and the research protocol (`research-logs/CONTRACT.md`).

The creative standard is `STYLE.md`. A reel has worked when a viewer forgets they watched an animation and remembers the idea. They should leave thinking "oh, that's how it works", "I hadn't thought about it that way" and "I wonder whether this could work for…".

Scientific accuracy is a hard constraint. Engagement never justifies a misleading frame.

## Commands

Run from the repo root (`pnpm reels <command> <id>`) or from `reels/` (`uv run python -m lineage_reels <command> <id>`).

| Command | Does |
|---|---|
| `check` | Validates `source.json`, `evidence.json` and `storyboard.json` against the schemas and the cross-checks below, synthesises narration, writes `out/timing.json`, `captions.vtt`, `captions.srt`, `narration.txt` |
| `render` | Low-resolution preview, `out/preview.mp4` (540×960) |
| `final` | Poster, then the 1080×1920 reel with narration and music, then `validate` |
| `validate` | Inspects `out/reel.mp4` and writes `out/validation.json`, `out/contact_sheet.png` and one frame per caption cue in `out/frames/` |
| `manifest` | Writes `manifest.json` (the site reads it) from the plan, validation and `review.json` |
| `renditions` | Rebuilds the web copy (720×1280, ≤ 3 MB) and poster from the archived master |
| `register` | Copies a shown reel's content-hashed assets into `public/reels/<id>/` and refreshes `registry.json` |
| `upload` | Sends master, web copy and poster to the storage release (dry run unless `--yes`) |
| `index` / `status` | Regenerate `registry.json`; show the `plan.json` board |

Add `--silent` to `check`, `render` or `final` for a captions-only reel. Tests: `cd reels && uv run pytest`.

Setup, once: `cd reels && uv sync`, then download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-onnx model release](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) into `reels/.cache/voice/`. The pipeline checks both files against pinned SHA-256 sums. Fonts are cut from the site's own Roboto Flex files on first run. Rendering is CPU-only: a final reel takes about 10 minutes on a laptop.

## Engines

There are two paths through the same pipeline:
- **Remotion (default for new reels).** A reel with `library/<id>/studio/Reel.tsx` is composed by the Remotion studio in `reels/studio/` and rendered on a Northeastern Explorer GPU. See `ENGINE.md`.
  - `sheet.json` names the events, anchored to measured cues. Python resolves them into `out/props.json` and derives the sound design from the same events.
  - `pnpm reels final <id>` (or `pnpm reels batch <id> <id> …` for one GPU job) snapshots the code to /scratch, renders, fetches, muxes the audio, builds the renditions and validates. `pnpm reels finish <id>` re-muxes from an already fetched render.
  - Spot-check compositions with local stills: `cd reels/studio && npx remotion still src/index.ts <id> out/<id>/f<N>.png --frame=<N> --public-dir=../library/<id>/out --gl=angle`.
- **Manim (fallback).** A reel with only `scene.py` renders locally with Manim as before.

The cluster rules come from the owner's global instructions:
- a CPU dry run (`hpc/setup.sbatch`) before any GPU job
- 1 GPU, 4 CPUs, 8 GB and 30 minutes per batch, sized from a measured run
- account `cs7180.202630`
- jobs run from immutable snapshots
- check `seff` after each job (the pipeline prints it)

## Files per reel

```
reels/library/<id>/    id = the Lineage model, method or concept id it explains
  source.json          paper record, versions checked, links; must match data/sources/<source_id>.ts
  evidence.json        claim ledger: every factual claim, with source, locator and a quote of 15 words or fewer
  storyboard.json      thesis, hooks, narration, scenes, key result, limitation, simplifications
  scene.py             Manim code for this reel only (one ReelScene/ReelScene3D subclass, one *Poster scene)
  review.json          rubric scores, hard gates and persona critiques for one exact render (by sha256)
  manifest.json        written by the pipeline; what the site reads
  captions.vtt/.srt, narration.txt   written by the pipeline from the timing plan
  out/                 renders, frames, audio, reports (gitignored)
```

Shared code lives in `lineage_reels/`: `design/` (colour roles, frame geometry, fonts), `primitives/` (reusable scientific objects), `audio/` (voice, music, mix), `pipeline/` (plan checks, timing, render, validation, manifest), `scene_base.py` (the frame every reel is drawn in). Paper-specific storytelling never goes into shared code.

## Workflow

Run these in order. Don't write animation code before the ledger and storyboard pass `check`.

1. **Source.** Open the primary paper (pin the version) and any supplement, project page or code. Record every version you checked in `source.json`.
2. **Analyse.** Identify the research question, the prior approach and its limitation, the contribution, the mechanism, the most informative result, the evaluation conditions, the most consequential limitation and the paper's verified relation to earlier work. Separate what the authors propose, what they demonstrate, what can reasonably be inferred and what stays open.
3. **Ledger.** Write `evidence.json`. Every spoken or on-screen fact maps to a claim with a locator. Distinguish simulation from real world, zero-shot from fine-tuned, relative improvement from percentage points, and benchmark success from deployment reliability. If a number's meaning is ambiguous in the paper, don't use it (note why in `notes`).
4. **Find the centre.** Complete "The surprising thing about this paper is that…" and "Instead of…, the researchers…, which allows… under… conditions." Pick one thesis. If a paper has two independent discoveries, make two reels.
5. **Archetype.** Pick the storytelling pattern from the table below. Don't force every paper into boxes and arrows.
6. **Hooks.** Write at least five, score them (curiosity, visual clarity, relevance, specificity, truthfulness, 1–5), and pick one the reel resolves. It needs a truthfulness score of 5. The first frame already carries meaningful content: no logo, title card or author list.
7. **Script.** Write the narration the way a researcher explains a discovery to a colleague: precise, calm, curious, never promotional. Use about 2–2.6 words per second of reel and 135–165 wpm when spoken. Split it into caption cues at punctuation, so cue boundaries fall on audible pauses.
8. **Storyboard.** Use the five beats with the timing shares below. For each scene, give its purpose, visuals, labels, cited claims, the viewer's question and what they should now understand. List every simplification of the method.
9. **Check**, then **preview**. Inspect the contact sheet and frames. Fix science first, then clarity, then layout, then polish.
10. **Final**, **review**, **manifest**, **register**. A person reviews the pull request before the reel reaches `main`, which is the site.

| Paper type | Pattern |
|---|---|
| Vision-language-action models | observation → instruction → internal representation → action |
| World models | present state → imagined futures → action selection |
| Reinforcement learning | behaviour → feedback → policy improvement |
| Imitation learning | demonstrations → learned distribution → execution |
| Interpretability | behaviour → internal intervention → changed behaviour |
| Sim-to-real | simulation → domain gap → transfer mechanism → real-world test |
| Mechanics and control | constraint or disturbance → mechanism or feedback → motion or stability |
| Benchmarks | apparent competence → new test → exposed weakness |
| Datasets | missing experience → collection → enabled capability |
| Negative results | assumption → counterexample → revised understanding |
| Scaling studies | more resources → trend → bottleneck |

| Beat | Share | Job |
|---|---|---|
| hook | 6–16% | a puzzle, behaviour or contradiction, visible with the sound off |
| problem | 10–22% | make the prior approach's limitation visible |
| core | 32–50% | animate how the idea works; the longest beat |
| evidence | 14–26% | one verified result with its evaluation context |
| implication | 10–20% | resolve the hook; a takeaway worth remembering; return to the opening picture when it fits |

## Hard rules

- **No invented science.** Never invent results, baselines, metrics, capabilities, dataset sizes, training details, equations, architecture parts, demonstrations or lineage. If only the abstract is available, stop at an abstract-level draft marked `needs_review`.
- **Visual honesty.** Every scene declares `honesty`: `illustration` (drawn to explain) or `reported` (a sourced result). The frame shows the matching tag ("Conceptual illustration" or "Reported result, Table V"). An illustration is never on screen at the same time as a reported result, so the two can't be mistaken for each other.
- **One protocol per chart.** Never rank or plot results across protocols. State the task, metric and variant on screen.
- **No fiction as evidence.** A drawn robot or task is never presented as the paper's experiment.
- **Material caveats.** If a caveat changes the claim, it goes on screen. The main limitation goes in the manifest and on the site.
- **Licensing.** Everything is generated: programmatic visuals, a synthesised narrator, procedural music. Never copy a figure, logo, footage or music from a paper or company. Never imitate an identifiable person's voice.
- **Repo rules still apply:** sentence case, no all-caps labels, no monospace data labels, no middle-dot meta strings, no emoji, no gradient washes or glows, colour never the only encoding.

## Visual language

- **Frame.** 1080×1920 at 30 fps, Manim units 9×16 (120 px per unit). The top 10% and bottom 20% stay clear, plus 120 px each side. Bands inside the safe area: header (title, attribution, honesty tag), stage, captions. See `design/layout.py`.
- **Colour** (`design/theme.py`). A deep navy ground, flat, never a gradient. Each hue has one job across every reel:
  - sky blue: demonstrations
  - coral: physical objects
  - lavender grey: noise
  - indigo to sky: density landscapes (valley to ridge)
  - action-family colours from the site: diffusion gold, regression mint, flow orange, tokens blue, video pink, latent yellow
  - a neutral slate: baselines in charts

  Reinforce colour with shape, dash, position or a label.
- **Type.** Roboto Flex instances cut from the site's files: text, strong, condensed labels and wide display. Captions are 38 pt, labels 30 pt. Use 2–7 words per label and at most two explanatory labels at once (the layout report enforces this).
- **3D** (`ReelScene3D`). Use it when depth carries meaning, such as a density landscape, a robot in space or a world-model rollout, never for decoration. Camera moves are slow and motivated: tilt to reveal relief, turn to show a second path. Text, insets and charts are fixed to the screen. World objects go through `ReelCamera`, which orbits the table centre but draws it at a screen offset and keeps a correct draw order (`set_layer`: floor, lines, solid-top).
- **Motion.** Each animation shows motion, cause and effect, comparison, information flow or transformation. Keep objects on screen while they change state (object permanence). Give each beat one focal point. Introduce one element at a time. Equations appear only when essential, and only after the intuition.
- **Primitives available:**
  - `arm` (`RobotArm`: a 3D arm with real forward and inverse kinematics, a gripper, joint-space and Cartesian motion)
  - `planar` (2D table pieces, paths, chevrons, viewfinder)
  - `world` (floor grid, extruded blocks, pucks, floor paths, density landscapes)
  - `diffusion` (an exact two-mode DDPM sampler, `ActionSequence`)
  - `charts` (`ResultBars`)
  - `text` (styled text, measured wrapping)

  Planned as papers need them: robot arms with forward kinematics, token grids, world-model rollouts, sim-to-real pairs, state transitions. Add a primitive only when a reel needs it, and keep it paper-agnostic.

## Storage and registry

- Each reel's folder holds text only: plan, ledger, storyboard, scene code, review and manifest. Renders go to `out/` (gitignored).
- Binaries (master, web copy, poster) go to one GitHub release, tag `reel-assets`, under content-hashed names (`<id>--web-<sha8>.mp4`). Video never enters git history.
- `registry.json` (generated, committed) is the index the site and the deploy read. The deploy runs `pnpm reels:fetch`, which downloads every shown reel's web copy and poster into `public/reels/<id>/` and verifies their sha256 before building. GitHub Pages then serves them from the site's own origin.
- Budget: web copy ≤ 3 MB and poster ≤ 250 KB, so 130 reels need about 300 MB of the 1 GB Pages limit. Masters (about 6 MB each) live only in the release.
- `plan.json` lists the papers by batch; `pnpm reels status` derives each one's stage from disk.

## Audio

- **Narrator.** Kokoro-82M (Apache-2.0 weights) through kokoro-onnx (MIT), run locally, voice `af_heart` at speed 1.03 (`audio/voice.py`). One clip per scene keeps the prosody natural. Caption cues are located at the pauses measured in that clip, never estimated from word counts. `audio/lexicon.json` holds shared pronunciations, and `library/<id>/lexicon.json` adds a reel's own: the captions show "T-block", the voice says "tee block".
- **Music.** An original ambient score generated in code (`audio/music.py`). Chords change on the story beats and the music swells in and rings out. It ducks under the voice and sits at least 6 dB below it before ducking.
- **Sound design.** Scenes mark events with `self.sfx(kind)`, and `audio/sfx.py` synthesises them on that frame. The kinds are pop, tick, whoosh, slide, rise, settle, collide, reveal and shimmer. Keep it sparse: one sound per meaningful change. A `reveal` also gives the music an accent (a swell and a low root).
- **A score per paper.** The storyboard's `music` block sets a transposition, tempo, seed and chords per beat (chord names in `audio/music.py`). Every reel shares Lineage's timbre, and each paper gets its own key and progression.
- **Mix.** EBU R128, −16 LUFS integrated, −1.5 dBTP, AAC 160 kb/s.

## Quality gates

`validate` checks automatically:
- H.264, yuv420p, 1080×1920, 30 fps; duration 15–30 s and matching the timing plan
- audio present exactly when narrated; audio length matches the video
- loudness in range; voice above music; every caption cue within 0.2 s of speech onset
- clean decode; no empty frames; first frame has content
- captions well-formed and identical to the narration
- layout report clean: no text outside the safe area, overlapping other text, covering a keep-clear graphic, or more than two labels at once
- Lineage fonts used; poster present

`check` covers the plan:
- contiguous timings; beat shares; narration budget
- every factual scene cites a claim; quotes of 15 words or fewer; no low-confidence claims
- key result demonstrated, with its context; the selected hook is resolved and truthful

A render that passes is not yet a good reel. Look at the contact sheet and frames as:
- a robotics researcher: is it fair to the paper?
- a curious student: is the mechanism clear?
- a phone viewer with the sound off: is it readable, and does it work without audio?
- a motion designer: does every move serve a purpose?

Score `review.json` out of 100:

| Dimension | Points |
|---|---|
| Accuracy | 25 |
| Clarity | 25 |
| Visual storytelling | 15 |
| Hook | 10 |
| Retention | 10 |
| Design | 10 |
| Narration and sync | 5 |

Below 85, or any hard gate (unsupported claim, misrepresented result, fiction as evidence, omitted material caveat, unresolved hook, unintelligible mechanism, unreadable text, wrong attribution, render or sync failure), the manifest status stays `needs_review`. The score is a review heuristic, not a measure of what viewers understand.

**Statuses:**
- `draft`: no passing validation
- `render_failed`
- `needs_review`
- `validated`: passes validation and review for this exact render
- `published`: set by a person after the deploy that carries it is live

The site shows `validated` and `published` reels that are registered in `public/reels/`. Merging to `main` publishes, so the pull request is the human review.

## Final test

- Would someone stop scrolling on the first frame?
- Is the contribution unmistakable?
- Does every change on screen teach something?
- Does it work muted?
- Would the paper's authors call it fair?
- Could a viewer explain the idea in their own words?
- Is the last frame satisfying?
- Is there still a reason to open the paper?

## Per-reel brief

```
Make a Lineage reel for <paper title> (<url>), Lineage id <id>, about 25 seconds,
for robotics researchers, engineers, students and technical enthusiasts.
Follow reels/CONTRACT.md: verify the paper, find its most interesting contribution,
write the ledger and storyboard, pass `check`, preview, critique, revise, render the final,
review it, and register it only if every gate passes.
```
