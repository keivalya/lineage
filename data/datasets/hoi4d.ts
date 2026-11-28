import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'hoi4d',
  name: 'HOI4D',
  aliases: ['HOI-4D'],
  types: ['human-video-egocentric'],
  access: 'public',
  summary:
    'Egocentric 4D human-object interaction video with frame-wise segmentation, hand and object pose, and action annotations.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
