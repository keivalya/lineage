import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('zheng2025xvla', locator)

export default defineModel({
  id: 'x-vla',
  name: 'X-VLA',
  aliases: ['XVLA'],
  org: ['tsinghua'],
  date: reported('2025-10-11', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('§3')),
  },
  summary: 'Scalable cross-embodiment flow-matching VLA introducing learnable embodiment-specific soft prompts to unify heterogeneous robot platforms.',
  lineage: [{ parent: 'pi0', relation: 'inspired-by', delta: 'Adds embodiment-specific soft prompts to a flow-matching VLA transformer.', sources: [P('§2')] }],
  links: { paper: 'https://arxiv.org/abs/2510.10274' },
  lastVerified: '2026-11-28',
})
