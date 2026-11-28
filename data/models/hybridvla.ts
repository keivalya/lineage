import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('liu2025hybridvla', locator)

export default defineModel({
  id: 'hybridvla',
  name: 'HybridVLA',
  aliases: ['Hybrid-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-03-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'diffusion', also: ['discrete-bins'] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Unifies continuous diffusion and autoregressive discrete action prediction inside a single LLM backbone with collaborative ensembling.',
  lineage: [
    { parent: 'openvla', relation: 'inspired-by', delta: 'Combines OpenVLA-style autoregressive tokens with in-backbone action diffusion.', sources: [P('§1')] },
    { parent: 'diffusion-policy', relation: 'inspired-by', delta: 'Integrates continuous action diffusion directly into the VLM transformer.', sources: [P('§2')] },
  ],
  links: { paper: 'https://arxiv.org/abs/2503.10631' },
  lastVerified: '2026-11-28',
})
