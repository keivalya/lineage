import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'dreamzero-fruit-packing',
  name: 'DreamZero fruit packing post-training data',
  aliases: [],
  org: ['nvidia'],
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'AgiBot G1 demonstrations of packing ten fruits from a table into a bag, with randomized fruits and positions.',
  embodiments: reported(['agibot-g1'], src('ye2026world', '§4.2')),
  size: {
    hours: reported(12, src('ye2026world', '§4.2', 'Fruit packing (12 hrs)')),
  },
  links: { paper: 'https://arxiv.org/abs/2602.15922' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
