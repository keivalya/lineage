import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2024cogact', locator, quote)
const M = (locator: string, quote?: string) => src('cogact2024cogactbasecard', locator, quote)

export default defineModel({
  id: 'cogact',
  name: 'CogACT',
  aliases: ['CogACT-Base', 'CogACT-Large'],
  org: ['microsoft', 'tsinghua'],
  date: reported('2024-11-29', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3.1')),
  },
  summary: 'Componentized VLA pairing a Prismatic-7B VLM with a separate Diffusion Action Transformer for continuous action chunks.',
  delta: 'Decouples action generation from the OpenVLA-style VLM via a dedicated DiT diffusion action module.',
  lineage: [
    { parent: 'openvla', relation: 'inspired-by', delta: 'Replaces discrete OpenVLA action tokens with a decoupled DiT diffusion action module.', sources: [P('§1')] },
    { parent: 'dit', relation: 'built-on', delta: 'Uses a Diffusion Transformer (DiT) conditioned on VLM cognition tokens to emit action chunks.', sources: [P('§3.2')] },
    { parent: 'ddim', relation: 'built-on', delta: 'Uses DDIM sampling to accelerate continuous action chunk denoising.', sources: [P('§3.2'), src('song2020ddim', '§4.2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(7.6e9, P('§4.1', 'with 7.6B parameters compared to RT-2-X that has 55B parameters'), {
      asReported: '7.6B',
      note: 'Default CogACT with the DiT-Base action module (§4). The released checkpoints are .pt files, so Hugging Face gives no safetensors count.',
    }),
  },
  inference: {
    chunk: reported(16, [
      M('Uses', 'predicts the next 16 normalized robot actions'),
      P('§3.2', 'We enforce the action model to predict not only the current action'),
    ], { note: 'The current action plus N = 15 future actions (§3.2); config.json sets future_action_window_size 15.' }),
    controlHz: reported(5, P('App. A.2', 'the Realman robot data is randomly subsampled to 5 Hz'), {
      confidence: 'medium',
      note: 'Rate of the Realman fine-tuning data, not a stated execution rate; Franka data were used as recorded at 5 to 6 Hz (App. A.2). The paper gives no rate for its SIMPLER evaluations.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2411.19650',
    project: 'https://cogact.github.io/',
    code: 'https://github.com/microsoft/CogACT',
    weights: 'https://huggingface.co/CogACT/CogACT-Base',
    license: reported('MIT', M('model card: license', 'license: mit')),
  },
  lastVerified: '2026-11-28',
})
