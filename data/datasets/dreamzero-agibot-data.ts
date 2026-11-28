import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026world', locator, quote)

export default defineDataset({
  id: 'dreamzero-agibot-data',
  name: 'DreamZero AgiBot G1 pretraining data',
  aliases: ['DreamZero AgiBot data', 'AgiBot diverse teleoperation data'],
  org: ['nvidia'],
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'Diverse, non-repetitive AgiBot G1 teleoperation across 22 real environments such as homes, restaurants and offices; episodes chain three coarse tasks and average about 42 subtasks.',
  embodiments: reported(['agibot-g1'], P('§4.1')),
  size: {
    hours: reported(500, P('§4.1', 'we collect approximately 500 hours of teleoperation data across 22 unique environments'), {
      asReported: 'approximately 500 hours',
      qualifier: 'about',
    }),
    episodes: reported(7200, P('Fig. 6'), { asReported: '7.2K', qualifier: 'about' }),
  },
  links: { paper: 'https://arxiv.org/abs/2602.15922', project: 'https://dreamzero0.github.io' },
  tier: 'B',
  lastVerified: '2026-11-28',
})
