import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('bu2025univla', locator, quote)
const C = (locator: string, quote?: string) => src('bu2025univlacode', locator, quote)
const M = (locator: string, quote?: string) => src('bu2025univla7bcard', locator, quote)

export default defineModel({
  id: 'univla',
  name: 'UniVLA',
  aliases: ['Uni-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-05-09', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'latent-action', also: ['vla'] },
    actionRep: reported({ primary: 'latent-actions', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Task-centric latent action VLA trained across human and robot videos on a Prismatic-7B backbone for cross-embodiment transfer.',
  lineage: [
    { parent: 'lapa', relation: 'inspired-by', delta: 'Filters video latent actions into task-centric dynamics for cleaner cross-embodiment transfer.', sources: [P('§2')] },
    { parent: 'openvla', relation: 'built-on', delta: 'Builds on the Prismatic-7B VLA recipe with task-centric latent action pretraining.', sources: [P('§3')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(7541237184, M('safetensors metadata: total'), {
      note: 'Pretrained generalist policy checkpoint; the paper gives no total. The action decoder head (12.6M, §III-C) and the latent action model ship separately.',
    }),
  },
  inference: {
    chunk: reported(12, [
      P('§IV-A3', 'we use a chunk size of 12 in practice'),
      C('experiments/robot/libero/run_libero_eval.py: window_size', 'window_size: int = 12'),
    ]),
    controlHz: reported(10, [
      P('§IV-A3', 'a real-time, closed-loop inference frequency of 10Hz on an NVIDIA RTX 4090 GPU'),
      C('vla-scripts/real_world_deployment.py: ActionDecoder', 'Action chunking with temporal aggregation'),
    ], {
      confidence: 'medium',
      note: 'The paper reports an inference frequency for the real-robot setup; the deployment script blends overlapping chunks and returns one action per call, so we read it as the rate at which actions reach the robot.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2505.06111',
    code: 'https://github.com/OpenDriveLab/UniVLA',
    weights: 'https://huggingface.co/qwbu/univla-7b',
    license: reported('Apache-2.0', M('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=1gY5IM1dYwo",
      title: "UniVLA: Learning to Act Anywhere with Task-centric Latent Actions",
      channel: "Xiaol.x",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
