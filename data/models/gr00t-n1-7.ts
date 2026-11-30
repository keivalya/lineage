import { defineModel, reported, src } from '@/schema/define'

const B = (locator: string, quote?: string) => src('nvidia2026gr00tn17', locator, quote)
const HF = (locator: string, quote?: string) => src('nvidia2026gr00tn173b', locator, quote)
const GH = (locator: string, quote?: string) => src('nvidia2025isaacgr00treleases', locator, quote)

export default defineModel({
  id: 'gr00t-n1-7',
  name: 'GR00T N1.7',
  aliases: ['Isaac GR00T N1.7'],
  org: ['nvidia'],
  date: reported('2026-04-17', B('Release Blog')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, B('Architecture')),
    backbone: reported({ family: 'vlm', name: 'Cosmos-Reason2-2B', ref: 'cosmos-reason2-2b' }, B('Architecture')),
  },
  summary: 'Open humanoid VLA pairing Cosmos-Reason2-2B System 2 with a 32-layer DiT System 1 trained on EgoScale human video.',
  delta: 'Upgrades System 2 to Cosmos-Reason2-2B and adds EgoScale egocentric human video pretraining.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(3e9, B('What is GR00T N1.7?', 'GR00T N1.7 is a 3B-parameter open reasoning Vision-Language-Action (VLA) model'), {
      asReported: '3B',
      confidence: 'medium',
      note: 'The checkpoint safetensors metadata gives 3,144,016,000 parameters. The shard headers hold 3,455,180,928 values; the difference is one 151,936 × 2,048 matrix, the size of both lm_head.weight and embed_tokens.weight, which are stored separately. The model card states 3,000,000,000.',
    }),
  },
  inference: {
    controlHz: reported(30, GH('n1.7-release: gr00t/eval/real_robot/SO100/eval_so100.py: eval loop', 'time.sleep(1.0 / 30 - (toc - tic))'), {
      confidence: 'medium',
      note: 'SO-100 real-robot example; getting_started/real_world_deployment.md also recommends 30 FPS action execution. NVIDIA reports no control rate for its G1, YAM or AgiBot experiments.',
    }),
    chunk: reported(40, [HF('config.json: action_horizon', '"action_horizon": 40'), HF('processor_config.json: max_action_horizon', '"max_action_horizon": 40')], {
      note: 'All eight pretraining embodiment configs in processor_config.json predict 40 actions.',
    }),
    executeSteps: reported(8, GH('n1.7-release: gr00t/eval/real_robot/SO100/eval_so100.py: EvalConfig.action_horizon', 'action_horizon: int = 8'), {
      confidence: 'medium',
      note: 'Default of the SO-100 example; the README inference examples also pass --action-horizon 8.',
    }),
  },
  lineage: [{ parent: 'gr00t-n1-6', relation: 'successor', delta: 'Upgrades to Cosmos-Reason2-2B and scales human egocentric video pretraining.', sources: [B('Release Blog')] }],
  links: {
    project: 'https://huggingface.co/blog/nvidia/gr00t-n1-7',
    code: 'https://github.com/NVIDIA/Isaac-GR00T/tree/n1.7-release',
    weights: 'https://huggingface.co/nvidia/GR00T-N1.7-3B',
    license: reported(
      'NVIDIA Open Model License (weights); Apache-2.0 (code)',
      [HF('model card: license', 'license_name: nvidia-open-model-license'), GH('n1.7-release: README: License; LICENSE', 'Apache License')],
      {
        note: 'The NVIDIA Open Model License permits commercial use. The README overview also says N1.7 is "fully commercially licensable under Apache 2.0".',
      },
    ),
    video: {
      url: "https://www.youtube.com/watch?v=ZioTPoxEihg",
      title: "After MicroDuck | NVIDIA GR00T N1.7 Explained | Isaac Lab, Humanoid Robots & GTC Berlin",
      channel: "D' NanoVerse",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
