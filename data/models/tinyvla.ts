import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('wen2024tinyvla', locator, quote)

export default defineModel({
  id: 'tinyvla',
  name: 'TinyVLA',
  aliases: [],
  org: ['east-china-normal-university'],
  date: reported('2024-09-19', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Compact multimodal VLM (<1B)' }, P('§3')),
  },
  summary: 'Compact sub-billion-parameter VLA combining a fast VLM backbone with a diffusion policy decoder for high-frequency data-efficient control without robotic pretraining.',
  lineage: [
    { parent: 'diffusion-policy', relation: 'built-on', delta: 'Attaches a diffusion policy action head to a compact VLM backbone.', sources: [P('§3')] },
    { parent: 'openvla', relation: 'inspired-by', delta: 'Targets fast, low-compute inference compared to 7B autoregressive VLAs.', sources: [P('§1–2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2409.12514',
  },
  lastVerified: '2026-11-28',
})
