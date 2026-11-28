import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026world', locator, quote)

export default defineDataset({
  id: 'dreamzero-yam-video',
  name: 'DreamZero YAM transfer demonstrations',
  aliases: [],
  org: ['nvidia'],
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'Teleoperated multi-view YAM demonstrations of nine AgiBot unseen tasks, about 20 minutes, used by DreamZero as video-only data without actions.',
  embodiments: reported(['yam'], P('§5.1 Q4')),
  size: {
    trajectories: reported(72, P('§5.1 Q4', 'we collect 72 multi-view trajectories of the 9 unseen tasks')),
    tasks: reported(9, P('§5.1 Q4', 'we collect 72 multi-view trajectories of the 9 unseen tasks')),
  },
  links: { paper: 'https://arxiv.org/abs/2602.15922' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
