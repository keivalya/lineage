# Reel engine: architecture and status

This file is the working state of the reel engine, for anyone who picks the work up. The standards are `STYLE.md` (feel), `ART.md` (art direction) and `CONTRACT.md` (production and checks).

## Architecture

```
storyboard.json + evidence.json        research and story (checked by `pnpm reels check`)
        │
Python pipeline (reels/lineage_reels)  narration → measured timing → named events → music, sound design, mix
        │  writes out/props.json, out/mix.wav
        ▼
Remotion studio (reels/studio)         composes every frame: Lineage frame (header, honesty tag, captions),
        │                              reel scene (library/<id>/studio/*.tsx), Three.js (@remotion/three),
        │                              optional clips from Manim, MuJoCo or Blender (out/clips/)
        ▼  renders out/video.mp4 (silent)
Python pipeline                        mux with mix.wav → reel.mp4 (master) → validate → web copy, poster → manifest → registry
```

- **One source of truth for timing.** The narration is measured, cues come from its pauses, and named events (`sheet.json`, anchored to cues) drive both the animation and the sound design.
- **Per-reel code stays with its research.** Remotion scenes live in `library/<id>/studio/`. The studio's webpack config resolves their imports to its own React, Three.js and Remotion.
- **Generators are optional.** A straightforward paper can be pure Remotion and Three.js. Manim, MuJoCo or Blender clips are rendered first and placed in `out/clips/`, which Remotion reads through `--public-dir out`.
- **Rendering** happens on Northeastern Explorer (account `cs7180.202630`, owner-approved) inside an Apptainer image built from the Playwright container, which already has Chrome's system libraries. Each job runs from an immutable snapshot of the code. A CPU dry run on `short` comes before any GPU job.

## Status (2026-11-29)

- [x] Python pipeline: checks, narration (Kokoro), measured timing, music, sound design, mix, validation, renditions, manifest, registry, deploy fetch step
- [x] Research handoffs: `act`, `bet`, `rt-1` and `rt-2` each have evidence.json, a storyboard that passes `check`, and NOTES.md (the creative direction for the new engine)
- [x] `diffusion-policy`: first made in Manim (validated, score 88); superseded by the Remotion version, and the Manim scene was retired when the storyboard changed
- [x] Remotion studio installed (4.0.543; free license for individuals, confirmed in node_modules/remotion/LICENSE.md)
- [x] Studio skeleton: Lineage frame, captions, timeline helpers, font loading, bloom (custom PostFX: @react-three/postprocessing's composer renders blank under @remotion/three because frame 0 is drawn before its passes mount)
- [x] Three styleframes for Diffusion Policy (`library/diffusion-policy/studio/styleframes.tsx`): A score field, B energy terrain, C filigree. Chosen: A as the language, C as the closing image that loops back to the opening. B dropped: cluttered, monolith dominates
- [x] Explorer: container, snapshot sync, CPU dry run (job 12242211, 78 s), GPU render job (12242289: V100, WebGL hardware accelerated, 127 s for the 29 s reel, 4.8 GB RSS; jobs now sized 1 GPU, 4 CPU, 8 GB, 30 min)
- [x] Diffusion Policy rendered on GPU and validated (loop SSIM 0.995); to be re-rendered in the batch with the caption-reveal tweak
- [x] ACT, BeT, RT-1 and RT-2 composed in the new engine (reviewed; RT-1 fairness fix, RT-2 caption-band fix)
- [x] Five-reel GPU batch (job 12243516, 12 min on one V100) with frame-integrity repair (19 corrupted frames re-rendered in patch job 12243895); reviews 85–91; registered; site built; screenshots
- [x] Pushed; PR #37; assets in the `reel-assets` pre-release
- [ ] Owner review and merge (deploys)
- [ ] Register all five; site build; screenshots; owner review

## Known issues

- `data/models/bet.ts` lists the backbone as GPT-2, but the BeT paper says minGPT (found by the BeT producer). Needs a sourced data fix.
- The old Manim header puts credit and honesty tag on one line; long credits overlap. The Remotion frame stacks them.

## Diffusion Policy, new-engine story (decided 2026-11-29)

- hook: the two demo paths as fine light around the T; ghost particles travel both.
- problem: the light of both paths migrates to their mean (mint), which drives into the block.
- core: noise fills the stage and flows along the learned score field; the field splits along the mean (the pulls cancel there). One 16-step sequence emerges from noise and follows the field onto one path, then new noise onto the other. A camera inset appears for "guided by what it sees".
- evidence: field fades; Table V bars as clean luminous editorial bars.
- implication: hundreds of sampled sequences bloom into two braided bundles (filigree), then thin back to the two paths: the opening frame, now read as a distribution.
