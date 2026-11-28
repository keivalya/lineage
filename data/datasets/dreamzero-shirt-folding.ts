import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'dreamzero-shirt-folding',
  name: 'DreamZero shirt folding post-training data',
  aliases: [],
  org: ['nvidia'],
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'AgiBot G1 demonstrations of folding a flattened t-shirt through five stages, with randomized position across two shirt types.',
  embodiments: reported(['agibot-g1'], src('ye2026world', '§4.2')),
  size: {
    hours: reported(33, src('ye2026world', '§4.2', 'Shirt folding (33 hrs)')),
  },
  links: { paper: 'https://arxiv.org/abs/2602.15922' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
