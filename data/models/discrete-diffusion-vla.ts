import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('liang2025discretediffusionvla', locator)

export default defineModel({
  id: 'discrete-diffusion-vla',
  name: 'Discrete Diffusion VLA',
  aliases: ['DD-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-08-27', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Replaces left-to-right action token decoding with iterative masked discrete diffusion over quantized action chunks inside a unified VLM.',
  lineage: [{ parent: 'openvla', relation: 'built-on', delta: 'Swaps autoregressive action decoding for parallel masked discrete diffusion.', sources: [P('§3')] }],
  links: { paper: 'https://arxiv.org/abs/2508.20072' },
  lastVerified: '2026-11-28',
})
