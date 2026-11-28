import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liu2026mmadavla', locator, quote)

export default defineModel({
  id: 'mmada-vla',
  name: 'MMaDA-VLA',
  aliases: [],
  org: ['westlake-university', 'hkust-gz'],
  date: reported('2026-03-26', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'unified-multimodal', name: 'Multimodal masked diffusion LLM' }, P('§3')),
  },
  summary: 'Unified multimodal discrete-diffusion VLA that jointly models text, visual understanding, and masked-diffusion action chunks in one backbone.',
  lineage: [
    { parent: 'discrete-diffusion-vla', relation: 'inspired-by', delta: 'Extends masked discrete-diffusion action decoding into a unified multimodal diffusion foundation model.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2603.25406',
  },
  lastVerified: '2026-11-28',
})
