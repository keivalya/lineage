import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2024lapa', locator, quote)
const M = (locator: string, quote?: string) => src('ye2024lapa7bopenxcard', locator, quote)

export default defineModel({
  id: 'lapa',
  name: 'LAPA',
  aliases: ['Latent Action Pretraining'],
  org: ['uc-berkeley', 'microsoft'],
  date: reported('2024-10-15', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'latent-action', also: ['vla'] },
    actionRep: reported({ primary: 'latent-actions', also: [] }, P('§3')),
    backbone: reported({ family: 'unified-multimodal', name: 'LWM-Chat-1M (7B)', ref: 'lwm-7b' }, P('§4.2')),
  },
  summary: 'Unsupervised latent action pretraining from internet human videos using a VQ-VAE latent action tokenizer and a 7B Large World Model backbone.',
  lineage: [{ parent: 'openvla', relation: 'inspired-by', delta: 'Pretrains VLA policies on unlabeled human videos via discrete latent actions.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(7e9, [
      P('§4.2', 'This model has a comparable number of parameters to LAPA (7B).'),
      M('Training: Model, Architecture', 'LAPA has 7B parameters'),
    ], {
      asReported: '7B',
      note: 'Built on the 7B Large World Model (LWM-Chat-1M). The released JAX checkpoint has no safetensors count; the latent action quantization model (300M, App. F) is separate.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2410.11758',
    project: 'https://latentactionpretraining.github.io/',
    code: 'https://github.com/LatentActionPretraining/LAPA',
    weights: 'https://huggingface.co/latent-action-pretraining/LAPA-7B-openx',
    license: reported('MIT', M('model card: license', 'license: mit')),
    video: {
      url: "https://www.youtube.com/watch?v=gx039E-R2s8",
      title: "Latent Action Pretraining from Videos",
      channel: "AIDAS Lab",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
