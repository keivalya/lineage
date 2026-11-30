import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liu2026rdt2', locator, quote)
const M = (locator: string, quote?: string) => src('rdt2025rdt2fmcard', locator, quote)
const C = (locator: string, quote?: string) => src('thuml2025rdt2repo', locator, quote)

export default defineModel({
  id: 'rdt2-fm',
  name: 'RDT2-FM',
  aliases: ['RDT2 FM', 'RDT2 Flow Matching'],
  org: ['tsinghua'],
  date: reported('2026-02-03', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-7B', ref: 'qwen2-5-vl-7b' }, P('§3')),
  },
  summary: 'Flow-matching RDT2 variant pairing Qwen2.5-VL-7B KV states with a ~400M continuous action expert.',
  delta: 'Replaces residual VQ action tokens in RDT2-VQ with a continuous flow-matching action expert.',
  lineage: [{ parent: 'rdt2-vq', relation: 'variant', delta: 'Swaps residual VQ action tokens for a continuous flow-matching action expert.', sources: [P('§3')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(8.69e9, [P('Fig. 5', '7B VLM (Total 8.29B)'), P('§5.2', 'This expert, a 400M parameter variant of RDT-1B'), P('App. C.5, Table 9')], {
      asReported: '8.29B + ∼400M',
      confidence: 'medium',
      note: 'Sum of the frozen RDT2-VQ backbone (8.29B with vision encoder) and the ~400M action expert. The RDT2-FM repository holds only the action expert (pytorch_model.bin, no safetensors count).',
    }),
  },
  inference: {
    controlHz: reported(30, [
      C('deploy/inference_real_fm.py: --frequency', 'default=30, type=float, help="Control frequency in Hz."'),
      C('configs/rdt/post_train.yaml: fps', 'fps: 30'),
    ]),
    chunk: reported(32, P('App. D.3', 'For deployment and real-robot evaluations, we adjust the action chunk size to Ta = 32'), {
      confidence: 'medium',
      note: 'The released action expert predicts 24-step chunks (model card: "Output tensor shape: (T=24, D=20)"; configs/rdt/post_train.yaml: action_chunk_size: 24).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2602.03310',
    code: 'https://github.com/thu-ml/RDT2',
    weights: 'https://huggingface.co/robotics-diffusion-transformer/RDT2-FM',
    license: reported('Apache-2.0', [M('model card: license', 'license: apache-2.0'), C('LICENSE', 'Apache License Version 2.0')]),
    video: {
      url: "https://www.youtube.com/watch?v=ot9K0mpbVgg",
      title: "RDT2: Zero-Shot Generalization for Any Robot",
      channel: "AI Research Roundup",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
