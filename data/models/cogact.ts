import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('li2024cogact', locator)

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
  lineage: [{ parent: 'openvla', relation: 'inspired-by', delta: 'Replaces discrete OpenVLA action tokens with a decoupled DiT diffusion action module.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2411.19650' },
  lastVerified: '2026-11-28',
})
