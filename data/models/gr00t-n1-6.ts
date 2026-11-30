import { defineModel, reported, src } from '@/schema/define'

const R = (locator: string, quote?: string) => src('nvidia2025gr00tn16', locator, quote)
const HF = (locator: string, quote?: string) => src('nvidia2025gr00tn163b', locator, quote)
const GH = (locator: string, quote?: string) => src('nvidia2025isaacgr00treleases', locator, quote)

export default defineModel({
  id: 'gr00t-n1-6',
  name: 'GR00T N1.6',
  aliases: ['Isaac GR00T N1.6'],
  org: ['nvidia'],
  date: reported('2025-12-15', R('Page header', '15 December 2025'), {
    note: 'Earliest dated public artifact found. The Hugging Face repo nvidia/GR00T-N1.6-3B was created 2025-12-01 (a creation date, not proof of public release); the Isaac-GR00T commit "GR00T N1.6 Release (#456)" is dated 2025-12-16 01:18 UTC.',
  }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, R('Architecture')),
    backbone: reported(
      { family: 'vlm', name: 'Internal NVIDIA Cosmos-2B VLM variant (nvidia/Eagle-Block2A-2B-v2)' },
      [
        R('Model and Data Improvements', 'We use an internal NVIDIA Cosmos-2B VLM variant.'),
        HF('config.json: model_name', '"model_name": "nvidia/Eagle-Block2A-2B-v2"'),
      ],
      {
        note: 'Not publicly released on its own, so no foundation entry. The n1.7-release README calls it "the Eagle backbone used in N1.6"; the research page says the top 4 VLM layers are unfrozen during pretraining.',
      },
    ),
  },
  summary: 'Humanoid VLA pairing an internal NVIDIA Cosmos-2B VLM variant with a 32-layer DiT action head for bimanual and whole-body tasks.',
  delta: 'Swaps the frozen Eagle 2.5 VLM for an internal Cosmos-2B VLM variant with its top 4 layers unfrozen, and doubles the DiT to 32 layers.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(3286608832, HF('safetensors metadata: total'), {
      note: 'Exact count for the released BF16 checkpoint; the Isaac-GR00T README model table (n1.6-release) lists it as "3B parameters".',
    }),
  },
  inference: {
    controlHz: reported(30, GH('n1.6-release: gr00t/eval/real_robot/SO100/eval_so100.py: eval loop', 'time.sleep(1.0 / 30 - (toc - tic))'), {
      confidence: 'medium',
      note: 'SO-100 real-robot example; getting_started/real_world_deployment.md also recommends 30 FPS action execution. NVIDIA reports no control rate for its YAM, AgiBot or G1 experiments.',
    }),
    chunk: reported(16, HF('processor_config.json: modality_configs.gr1.action.delta_indices'), {
      confidence: 'medium',
      note: 'GR1, the README quick-start embodiment, predicts 16 actions. config.json sets the head maximum (action_horizon 50); other embodiments use 8 (OXE Google, WidowX), 16 (RoboCasa, LIBERO), 30 (Unitree G1) and 32 (BEHAVIOR R1 Pro, DROID) per processor_config.json and gr00t/configs/data/embodiment_configs.py.',
    }),
    executeSteps: reported(8, GH('n1.6-release: gr00t/eval/real_robot/SO100/eval_so100.py: EvalConfig.action_horizon', 'action_horizon: int = 8'), {
      confidence: 'medium',
      note: 'Default of the SO-100 example; the README inference example also passes --action-horizon 8.',
    }),
  },
  lineage: [{ parent: 'gr00t-n1-5', relation: 'successor', delta: 'Switches System 2 to an internal Cosmos-2B VLM variant with a 32-layer DiT action head.', sources: [R('Model and Data Improvements', 'Uses 2x larger DiT (32 layers vs 16 layers in N1.5).')] }],
  links: {
    project: 'https://research.nvidia.com/labs/gear/gr00t-n1_6',
    code: 'https://github.com/NVIDIA/Isaac-GR00T/tree/n1.6-release',
    weights: 'https://huggingface.co/nvidia/GR00T-N1.6-3B',
    license: reported(
      'NVIDIA License, non-commercial (weights and n1.6-release code)',
      [
        HF('LICENSE §3.3', 'only may be used or intended for use non-commercially'),
        GH('n1.6-release: LICENSE §3.3', 'only may be used or intended for use non-commercially'),
      ],
      {
        confidence: 'medium',
        note: 'The README License section at the same tag prints an Apache-2.0 SPDX header, and the repository main branch is Apache-2.0; the LICENSE file at n1.6-release is the non-commercial NVIDIA License.',
      },
    ),
    video: {
      url: "https://www.youtube.com/watch?v=VF7uTpnLzPo",
      title: "NVIDIA Isaac GR00T N1.6: Building Generalist Humanoid Robots (Full Explainer)",
      channel: "Foundation Models For Robotics",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
