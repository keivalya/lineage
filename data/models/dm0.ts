import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('dexmal2026dm0', locator)

export default defineModel({
  id: 'dm0',
  name: 'DM0',
  aliases: ['Dexmal DM0'],
  org: ['dexmal'],
  date: reported('2026-02-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen3-1.7B', ref: 'qwen3-1-7b' }, P('§3')),
  },
  summary: 'Embodied reasoning VLA pairing a Qwen3-1.7B language base and perception encoder with a flow-matching action expert.',
  links: { paper: 'https://arxiv.org/abs/2602.14974' },
  lastVerified: '2026-11-28',
})
