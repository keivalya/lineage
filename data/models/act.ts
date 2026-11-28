import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('zhao2023learning', locator)

export default defineModel({
  id: 'act',
  name: 'ACT',
  aliases: ['Action Chunking with Transformers', 'ALOHA ACT'],
  org: ['stanford', 'uc-berkeley'],
  date: reported('2023-04-23', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'scratch', name: 'CVAE Transformer' }, P('§3')),
  },
  summary: 'Action Chunking with Transformers predicting horizons of continuous bimanual actions with temporal ensembling for fine-grained manipulation.',
  links: { paper: 'https://arxiv.org/abs/2304.13705' },
  lastVerified: '2026-11-28',
})
