import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('wen2025dexvla', locator, quote)

export default defineModel({
  id: 'dexvla',
  name: 'DexVLA',
  aliases: [],
  org: ['east-china-normal-university'],
  date: reported('2025-02-09', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2-VL' }, P('§3')),
    reasoning: reported(['embodied-cot'], P('§3')),
  },
  summary: 'Pairs a VLM backbone emitting embodiment-agnostic sub-step reasoning with a billion-scale plug-in diffusion action expert for bimanual dexterous control.',
  lineage: [
    { parent: 'tinyvla', relation: 'successor', delta: 'Scales the diffusion action expert to 1B parameters and adds embodiment-curriculum sub-step reasoning.', sources: [P('§1, §3')] },
    { parent: 'diffusion-policy', relation: 'built-on', delta: 'Uses a plug-in diffusion expert for continuous action chunk generation.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2502.05855',
  },
  lastVerified: '2026-11-28',
})
