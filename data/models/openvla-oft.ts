import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('kim2025openvlaoft', locator, quote)
const C = (locator: string, quote?: string) => src('kim2025openvlaoftcode', locator, quote)
const M = (locator: string, quote?: string) => src('kim2025openvlaoftliberospatialcard', locator, quote)

export default defineModel({
  id: 'openvla-oft',
  name: 'OpenVLA-OFT',
  aliases: ['OpenVLA OFT'],
  org: ['stanford'],
  date: reported('2025-02-27', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§IV-B', 'trained to minimize the mean L1 difference between predicted and ground-truth actions')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§III', 'a 7B-parameter manipulation policy created by fine-tuning the Prismatic VLM')),
  },
  summary: 'Optimized fine-tuning recipe on OpenVLA combining parallel decoding with action chunking, continuous actions, and an L1 regression objective.',
  delta: 'Replaces autoregressive discrete token decoding in OpenVLA with parallel continuous action-chunk regression.',
  lineage: [
    { parent: 'openvla', relation: 'built-on', delta: 'Replaces autoregressive action bins with parallel decoding and continuous L1 action chunks.', sources: [P('§IV-B', 'replace the causal attention mask with bidirectional attention'), P('§V-E', 'combines three key components')] },
    { parent: 'lora', relation: 'built-on', delta: 'Fine-tunes the Prismatic-7B VLA backbone using LoRA adapters.', sources: [P('§IV-A', 'adapting it via LoRA fine-tuning'), src('hu2021lora', '§4')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(7.5e9, [P('§VI-D', 'while OpenVLA has 7.5B parameters'), M('safetensors metadata: total')], {
      asReported: '7.5B',
      confidence: 'medium',
      note: 'The paper gives 7.5B for the OpenVLA backbone. The LIBERO-Spatial checkpoint holds 7,541,237,184 parameters in safetensors; the separate L1 action head (151M) and proprio projector (17M) in Table IV add about 0.17B.',
    }),
  },
  inference: {
    chunk: reported(8, [
      P('Table IV', '8 steps (predict 8, execute all 8 open-loop at test time)'),
      C('prismatic/vla/constants.py: LIBERO_CONSTANTS.NUM_ACTIONS_CHUNK', '"NUM_ACTIONS_CHUNK": 8'),
    ], { note: 'LIBERO setup, which the released checkpoints use. The ALOHA OFT+ setup predicts 25-step chunks (Table V); the code also sets 5 for Bridge.' }),
    executeSteps: reported(8, P('Table IV', '8 steps (predict 8, execute all 8 open-loop at test time)'), {
      note: 'On ALOHA the full 25-step chunk is executed before requerying (§VI-A).',
    }),
    controlHz: reported(25, [P('§VI-A', 'It operates at 25 Hz'), C('experiments/robot/aloha/constants.py: DT', 'DT = 0.04')], {
      confidence: 'medium',
      note: 'Real ALOHA setup with the OFT+ recipe and 25-step chunks, reduced from the original 50 Hz. Neither the paper nor the code gives a rate for the LIBERO setup that the chunk value describes.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2502.19645',
    project: 'https://openvla-oft.github.io/',
    code: 'https://github.com/moojink/openvla-oft',
    weights: 'https://huggingface.co/moojink/openvla-7b-oft-finetuned-libero-spatial',
    license: reported('MIT', [M('model card: license', 'license: mit'), C('LICENSE', 'MIT License')]),
    video: {
      url: "https://www.youtube.com/watch?v=T3Zkkr_NTSA",
      title: "Optimized Fine-Tuning Recipe for VLAs (OpenVLA-OFT) Summary Video",
      channel: "Moo Jin Kim",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
