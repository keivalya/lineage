import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liu2026rdt2', locator, quote)
const M = (locator: string, quote?: string) => src('rdt2025rdt2vqcard', locator, quote)
const C = (locator: string, quote?: string) => src('thuml2025rdt2repo', locator, quote)

export default defineModel({
  id: 'rdt2-vq',
  name: 'RDT2-VQ',
  aliases: ['RDT2 VQ', 'RDT2'],
  org: ['tsinghua'],
  date: reported('2026-02-03', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'vq-tokens', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-7B', ref: 'qwen2-5-vl-7b' }, P('§3')),
  },
  summary: 'Qwen2.5-VL-7B VLA trained on 10,000+ hours of UMI data using residual vector-quantized action tokens for cross-embodiment transfer.',
  delta: 'Replaces the T5+SigLIP diffusion transformer of RDT-1B with a Qwen2.5-VL-7B backbone trained on UMI demonstrations.',
  lineage: [{ parent: 'rdt-1b', relation: 'successor', delta: 'Moves from T5+SigLIP diffusion to Qwen2.5-VL-7B with UMI scaling.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(8_292_166_656, [M('safetensors metadata: total'), P('Fig. 5', '7B VLM (Total 8.29B)')], {
      note: 'The Qwen2.5-VL-7B backbone including its vision encoder; the paper labels the model 7B (Fig. 7). The RVQ action tokenizer ships as a separate repository.',
    }),
  },
  inference: {
    controlHz: reported(30, [
      C('deploy/inference_real_vq.py: --frequency', 'default=30, type=float, help="Control frequency in Hz."'),
      M('Quickstart (inference)', 'our action_chunk predicts the future 0.8s in fps=30, i.e. 24 frames'),
    ], { note: 'The UMI data-collection camera was configured to 30 Hz (paper App. A.1).' }),
    chunk: reported(32, P('App. D.3', 'For deployment and real-robot evaluations, we adjust the action chunk size to Ta = 32'), {
      confidence: 'medium',
      note: 'The released checkpoint and its deploy script use 24-step chunks at 30 Hz (model card: "24 steps, 20 dims/step"; deploy/inference_real_vq.py: --steps_per_inference default 24).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2602.03310',
    code: 'https://github.com/thu-ml/RDT2',
    weights: 'https://huggingface.co/robotics-diffusion-transformer/RDT2-VQ',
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
