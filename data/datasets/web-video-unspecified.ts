import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'web-video-unspecified',
  name: 'Web video (unspecified)',
  aliases: ['unnamed web video'],
  types: ['web-video'],
  access: 'private',
  summary: 'Placeholder for internet video that a model’s authors describe without naming the corpus.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
