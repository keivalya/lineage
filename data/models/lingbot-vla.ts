import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('robbyant2026lingbotvla', locator)

export default defineModel({
  id: 'lingbot-vla',
  name: 'LingBot-VLA',
  aliases: ['LingBot VLA'],
  org: ['robbyant'],
  date: reported('2026-01-26', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§3')),
  },
  summary: 'Pragmatic generalist VLA trained on 20,000 hours across 9 robot platforms using Qwen2.5-VL-3B and a flow-matching action expert.',
  lineage: [{ parent: 'pi0', relation: 'inspired-by', delta: 'Scales a Qwen2.5-VL-3B plus flow-matching VLA across 20k hours and 9 platforms.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2601.18692' },
  lastVerified: '2026-11-28',
})
