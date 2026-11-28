import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'assembly-101',
  name: 'Assembly101',
  aliases: ['Assembly-101'],
  types: ['human-video-egocentric', 'human-video-other'],
  access: 'public',
  summary:
    'Multi-view video of people assembling objects step by step, including egocentric views.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
