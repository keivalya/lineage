import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'human-video-unspecified',
  name: 'Human video (unspecified)',
  aliases: ['unnamed human video'],
  types: ['human-video-egocentric', 'human-video-other'],
  access: 'private',
  summary:
    'Placeholder for egocentric or other human activity video that a model’s authors describe without naming the corpus.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
