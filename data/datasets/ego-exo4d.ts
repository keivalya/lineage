import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'ego-exo4d',
  name: 'Ego-Exo4D',
  aliases: ['EgoExo4D', 'Ego Exo 4D'],
  types: ['human-video-egocentric', 'human-video-other'],
  access: 'public',
  summary:
    'Human activity video that pairs first-person recordings with complementary exocentric third-person views.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
