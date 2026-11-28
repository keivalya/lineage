import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'rh20t-human',
  name: 'RH20T-Human',
  aliases: ['RH20T human demonstrations'],
  types: ['human-video-egocentric'],
  access: 'public',
  summary:
    'The human demonstration videos that RH20T pairs with its robot sequences; GR00T N1 uses them as egocentric human video of fine-grained hand-object manipulation.',
  size: {},
  links: { paper: 'https://arxiv.org/abs/2307.00595', project: 'https://rh20t.github.io' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
