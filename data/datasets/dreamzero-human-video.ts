import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026world', locator, quote)

export default defineDataset({
  id: 'dreamzero-human-video',
  name: 'DreamZero human egocentric transfer demonstrations',
  aliases: [],
  org: ['nvidia'],
  types: ['human-video-egocentric'],
  access: 'private',
  summary:
    'Egocentric human demonstrations of nine AgiBot unseen tasks, about 12 minutes, used by DreamZero as video-only data for human-to-robot transfer.',
  size: {
    trajectories: reported(72, P('§5.1 Q4', 'we collect 72 multi-view trajectories of the 9 unseen tasks')),
    tasks: reported(9, P('§5.1 Q4', 'we collect 72 multi-view trajectories of the 9 unseen tasks')),
  },
  links: { paper: 'https://arxiv.org/abs/2602.15922' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
