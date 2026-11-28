import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhou2025chatvla', locator, quote)

export default defineModel({
  id: 'chatvla',
  name: 'ChatVLA',
  aliases: [],
  org: ['east-china-normal-university'],
  date: reported('2025-02-20', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2-VL' }, P('§3')),
  },
  summary: 'Unified VLA using a Mixture-of-Experts architecture and phased alignment to retain general VLM conversation and VQA abilities alongside robot control.',
  lineage: [
    { parent: 'tinyvla', relation: 'successor', delta: 'Introduces phased alignment and MoE separation to preserve multimodal conversation during robot training.', sources: [P('§1, §3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2502.14420',
  },
  lastVerified: '2026-11-28',
})
