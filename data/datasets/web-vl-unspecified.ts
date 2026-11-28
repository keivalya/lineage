import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'web-vl-unspecified',
  name: 'Web vision-language data (unspecified)',
  aliases: ['unnamed web VL data'],
  types: ['web-vl'],
  access: 'private',
  summary:
    'Placeholder for web image-text or vision-language data that a model’s authors describe without naming the corpus.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
