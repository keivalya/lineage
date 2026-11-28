import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026world', locator, quote)

export default defineDataset({
  id: 'dreamzero-yam-play',
  name: 'DreamZero YAM play data',
  aliases: [],
  org: ['nvidia'],
  types: ['robot-teleop'],
  access: 'private',
  summary: 'About 30 minutes of YAM play data across 11 tasks, used to adapt DreamZero-AgiBot to a new embodiment.',
  embodiments: reported(['yam'], P('§5.1 Q5')),
  size: {
    trajectories: reported(55, P('§5.1 Q5', 'using only 55 trajectories across 11 unique tasks')),
    tasks: reported(11, P('§5.1 Q5', 'using only 55 trajectories across 11 unique tasks')),
  },
  links: { paper: 'https://arxiv.org/abs/2602.15922', project: 'https://dreamzero0.github.io/yam_gallery/' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
