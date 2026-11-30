import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('xiaomi2026robotics1', locator, quote)
const C = (locator: string, quote?: string) => src('xiaomi2026robotics1code', locator, quote)
const H = (locator: string, quote?: string) => src('xiaomi2026robotics1card', locator, quote)

export default defineModel({
  id: 'xiaomi-robotics-1',
  name: 'Xiaomi-Robotics-1',
  aliases: ['XR-1', 'Xiaomi Robotics 1', 'Xiaomi-Robotics-1-5B'],
  org: ['xiaomi'],
  date: reported('2026-07-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§2.1', 'the DiT generates the action chunk via flow-matching')),
    backbone: reported({ family: 'vlm', name: 'Qwen3-VL-4B-Instruct', ref: 'qwen3-vl-4b' }, [
      P('§2.1', 'a pre-trained vision-language model (VLM) (i.e., Qwen3-VL [3])'),
      H('README', 'The Qwen3-VL backbone is loaded from'),
    ]),
  },
  summary:
    'Mixture-of-transformers VLA coupling Qwen3-VL with a flow-matching DiT, pre-trained on over 100K hours of auto-labeled UMI trajectories for mobile manipulation.',
  delta: 'Scales pre-training to over 100K hours of auto-labeled UMI trajectories and adds Choice Policies action supervision on the VLM.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(5.1e9, P('Table 1: Xiaomi-Robotics-1-5B, Total Params'), {
      asReported: '5.1B',
      note: 'VLM 4.4B plus DiT 604M. The 2B and 10B variants total 2.6B and 10.5B. The released checkpoint is a model_states.pt file without safetensors metadata.',
    }),
  },
  inference: {
    chunk: reported(30, C('xr1/configs/data/load_washer.yaml: action_length', 'action_length: 30'), {
      confidence: 'medium',
      note: 'From the example post-training data config shipped with the code; the paper gives no chunk length.',
    }),
    denoiseSteps: reported(5, P('§2.1', 'recovered via a 5-step Euler integration')),
  },
  lineage: [
    {
      parent: 'xiaomi-robotics-0',
      relation: 'successor',
      delta: 'Scales pre-training to over 100K hours of auto-labeled UMI trajectories and adds Choice Policies action supervision on the VLM.',
      sources: [P('§2.2.1', 'curated in our previous work [8]'), P('§2.1', 'Similar to [8], we leverage adaptive normalization layers')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2607.15330',
    project: 'https://robotics.xiaomi.com/xiaomi-robotics-1.html',
    code: 'https://github.com/XiaomiRobotics/Xiaomi-Robotics-1',
    weights: 'https://huggingface.co/XiaomiRobotics/Xiaomi-Robotics-1-5B',
    license: reported('Apache-2.0', H('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=ELwK2HGc56E",
      title: "Xiaomi Robotics 1",
      channel: "Vinh Nguyen",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
