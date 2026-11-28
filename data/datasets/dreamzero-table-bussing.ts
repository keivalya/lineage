import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'dreamzero-table-bussing',
  name: 'DreamZero table bussing post-training data',
  aliases: [],
  org: ['nvidia'],
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'AgiBot G1 demonstrations of clearing five pieces of trash and five pieces of dishware into separate bins.',
  embodiments: reported(['agibot-g1'], src('ye2026world', '§4.2')),
  size: {
    hours: reported(40, src('ye2026world', '§4.2', 'Table bussing (40 hrs)')),
  },
  links: { paper: 'https://arxiv.org/abs/2602.15922' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
