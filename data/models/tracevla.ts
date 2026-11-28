import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zheng2024tracevla', locator, quote)

export default defineModel({
  id: 'tracevla',
  name: 'TraceVLA',
  aliases: [],
  org: ['university-of-maryland', 'microsoft'],
  date: reported('2024-12-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
    reasoning: reported(['visual-subgoal'], P('§3')),
  },
  summary: 'Overlays historical point-trajectory visual traces onto RGB inputs to give OpenVLA spatial-temporal awareness for manipulation.',
  lineage: [
    { parent: 'openvla', relation: 'built-on', delta: 'Augments OpenVLA observations with overlaid point-track visual trace prompts.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2412.10345',
  },
  lastVerified: '2026-11-28',
})
