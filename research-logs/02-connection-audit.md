# Full Node-by-Node Connection Audit (86 Models + 68 Foundations)

Date: 2026-11-28.
Method: Audited all 86 robot models and 68 foundations against 126 cached primary papers/model cards (`/tmp/lineage-connection-audit/`) and verified every backbone, component initialization, diffusion/flow formulation, and predecessor link.

## 1. Root Causes Found
1. **Missing foundational method/model records**: Diffusion and flow formulations (`ddpm`, `ddim`, `improved-ddpm`, `flow-matching`, `rectified-flow`, `dpm-solver-pp`, `vqgan`) and exact backbone checkpoints (`qwen2-7b`, `siglip-2`, `lwm-7b`) were missing or unlinked from models that explicitly adopt them in their Methods sections.
2. **Version / backbone mismatches**:
   - `molmo-7b` linked to `qwen2-5-7b` instead of `qwen2-7b` + `clip-vit` (Molmo Table 13, §3).
   - `molmoact` linked only to `molmo-7b`, omitting `siglip-2` and `qwen2-5-7b` used by `MolmoAct-7B-D` (§3).
   - `lapa` linked directly to `llama-2-7b`, skipping its actual `LWM-Chat-1M` (`lwm-7b`) backbone (§4.2).
   - `eagle-2` linked to `smollm2` but omitted `siglip-2` (GR00T N1 §2.1).
3. **Isolated robot model nodes**: `gato` and `act` had zero edges in `buildTreeGraph`; both now link to their verified architectural foundations (`transformer-2017` and `resnet`), and `pi0` / `gr00t-n1` now link back to `act` for action chunking.
4. **Graph component filtering (`src/lib/tree/graph.ts`)**: `buildTreeGraph` previously inspected only `component.kind === 'language-model'`, dropping explicit foundation `initFrom.ref` links on `vision-encoder`, `video-backbone`, and `vlm` components.

## 2. Verified Additions & Fixes

### New First-Class Foundations Added
| Foundation | Date | Parents | Primary Source |
|---|---|---|---|
| `ddim` | 2020-10-06 | `ddpm` | `song2020ddim` (arXiv:2010.02502) |
| `vqgan` | 2020-12-17 | `transformer-2017` | `esser2021vqgan` (arXiv:2012.09841) |
| `improved-ddpm` | 2021-02-18 | `ddpm` | `nichol2021improved` (arXiv:2102.09672) |
| `rectified-flow` | 2022-09-07 | `ddpm` | `liu2022rectified` (arXiv:2209.03003) |
| `flow-matching` | 2022-10-06 | `ddpm` | `lipman2022flow` (arXiv:2210.02747) |
| `dpm-solver-pp` | 2022-11-02 | `ddpm` | `lu2022dpmsolverpp` (arXiv:2211.01095) |
| `lwm-7b` | 2024-02-13 | `llama-2-7b`, `vqgan` | `liu2024lwm` (arXiv:2402.08268) |
| `qwen2-7b` | 2024-07-15 | `transformer-2017` | `qwen2024qwen2` (arXiv:2407.10671) |
| `siglip-2` | 2025-02-20 | `siglip-so400m` | `tschannen2025siglip2` (arXiv:2502.14786) |

### Foundation Parent Fixes
- `latent-diffusion`: added `vqgan` (`built-on`, §3.1) alongside `ddpm`.
- `siglip-so400m`: added `vit` (`built-on`, §4.1) and `clip-vit` (`inspired-by`, §2).
- `qwen2-5-7b`: added `qwen2-7b` (`successor`, §1).
- `molmo-7b`: corrected parent from `qwen2-5-7b` → `qwen2-7b` (Table 13) and added `clip-vit` (§3).
- `eagle-2`: added `siglip-2` (`component`, GR00T N1 §2.1) alongside `smollm2`.
- `chameleon-7b`: added `transformer-2017` (§2) and `vqgan` (§2.1).
- `ltx-video`: added `dit` (§3) and `latent-diffusion` (§2).
- `cosmos-predict2-2b`: added `dit` (§3).

### Robot Model Lineage & Backbone Fixes
- `diffusion-policy`: connected to `ddpm` (§2.1–2.3), `ddim` (§3.4), and `improved-ddpm` (§3.3).
- `octo`: connected to `ddpm` (§III-C), `improved-ddpm` (§III-C cosine schedule), and `diffusion-policy` (§III-C).
- `rdt-1b`: connected to `dit` (§3.3), `ddpm` (§3.1), `dpm-solver-pp` (§4), and `siglip-so400m` (§3.2).
- `cogact`: connected to `dit` (§3.2) and `ddim` (§3.2).
- `pi0`: connected to `flow-matching` (§I), `rectified-flow` (§III-B), and `act` (§I action chunking).
- `gr00t-n1`: connected to `flow-matching` (§2), `dit` (§2), `act` (§2.1), and `lapa` (§2.2).
- `smolvla`: connected to `flow-matching` (§3.1) and `rectified-flow` (§3.1).
- `lapa`: corrected backbone from `llama-2-7b` → `lwm-7b` (§4.2).
- `gr-1`: connected to `clip-vit` (§3.1 frozen CLIP text encoder) alongside `mae-vit`.
- `gr-2`: connected to `clip-vit` (§3.1) and `vqgan` (§3.1).
- `molmoact`: corrected `MolmoAct-7B-D` backbone to `qwen2-5-7b` + `siglip-2` (§3), with `molmo-7b` as `inspired-by`.
- `gato`: connected to `transformer-2017` (§2.3).
- `act`: connected to `transformer-2017` (§3) and `resnet` (§3).

## 3. Intentionally Unresolved / Undisclosed Cases
- `helix` / `helix-02`: Figure AI blogs describe a 7B open-weights VLM without naming the exact checkpoint; kept undisclosed rather than guessing.
- `gemini-robotics`, `gemini-robotics-on-device`, `gemini-robotics-2`: Action head formulation is undisclosed by Google DeepMind; kept undisclosed.
- `cosmos-policy`: Uses EDM (Karras et al., 2022) preconditioning on top of `cosmos-predict2-2b`; left without an EDM node until EDM is added as a historical foundation.
