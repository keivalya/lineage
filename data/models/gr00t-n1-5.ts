import { defineModel, reported, src } from '@/schema/define'

const C = (locator: string, quote?: string) => src('nvidia2025gr00tn15', locator, quote)
const GH = (locator: string, quote?: string) => src('nvidia2025isaacgr00treleases', locator, quote)

export default defineModel({
  id: 'gr00t-n1-5',
  name: 'GR00T N1.5',
  aliases: ['Isaac GR00T N1.5', 'GR00T-N1.5-3B'],
  org: ['nvidia'],
  date: reported('2025-06-05', C('Model Card')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, C('Architecture')),
    backbone: reported({ family: 'vlm', name: 'NVIDIA Eagle-2.5 VLM', ref: 'eagle-2-5' }, C('Architecture')),
  },
  summary: 'Updated 3B open humanoid VLA freezing an Eagle-2.5 VLM backbone and adding future latent alignment (FLARE).',
  delta: 'Upgrades System 2 from Eagle-2 to a frozen Eagle-2.5 VLM and introduces FLARE latent alignment.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(2724163520, C('safetensors metadata: total'), {
      note: 'Exact count for the released BF16 checkpoint. The repository name and the Isaac-GR00T README model table (n1.6-release) round it to "3B parameters".',
    }),
  },
  inference: {
    controlHz: reported(50, GH('n1.5-release: examples/SO-100/eval_lerobot.py: eval loop', 'time.sleep(0.02)  # Implicitly wait for the action to be executed'), {
      qualifier: 'at-most',
      confidence: 'medium',
      note: 'SO-100 real-robot example: it sends each action and then sleeps 0.02 s, so at most 50 Hz. NVIDIA reports no control rate for its own N1.5 robot experiments.',
    }),
    chunk: reported(16, C('config.json: action_horizon', '"action_horizon": 16'), {
      note: 'Every embodiment data config at n1.5-release (gr00t/experiment/data_config.py) also uses action_indices = list(range(16)).',
    }),
    executeSteps: reported(8, GH('n1.5-release: examples/SO-100/eval_lerobot.py: EvalConfig.action_horizon', 'action_horizon: int = 8  # number of actions to execute from the action chunk'), {
      confidence: 'medium',
      note: 'Default of the SO-100 example, which executes 8 of the 16 predicted actions per query.',
    }),
  },
  lineage: [{ parent: 'gr00t-n1', relation: 'successor', delta: 'Upgrades to Eagle-2.5 VLM, freezes the backbone, and adds FLARE alignment.', sources: [C('Model Card')] }],
  links: {
    code: 'https://github.com/NVIDIA/Isaac-GR00T/tree/n1.5-release',
    weights: 'https://huggingface.co/nvidia/GR00T-N1.5-3B',
    license: reported('NVIDIA License, non-commercial (weights); Apache-2.0 (code)', [
      C('LICENSE §3.3', 'only may be used or intended for use non-commercially'),
      GH('n1.5-release: LICENSE', 'Apache License'),
    ]),
    video: {
      url: "https://www.youtube.com/watch?v=GuSbLBifzvc",
      title: "Evaluating & Deploying Isaac GR00T N1.5 with LeRobot & Hugging Face | Robotics Office Hours",
      channel: "NVIDIA Omniverse",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
