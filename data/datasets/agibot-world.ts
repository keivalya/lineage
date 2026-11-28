import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('bu2025agibot', locator, quote)

export default defineDataset({
  id: 'agibot-world',
  name: 'AgiBot World',
  aliases: ['AgiBot World Colosseo', 'AgiBot-World'],
  org: ['agibot'],
  date: reported('2025-03-09', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Teleoperated dual-arm manipulation data from more than 100 AgiBot G1 robots in five deployment scenarios, with human-in-the-loop review and failure annotations.',
  embodiments: reported(['agibot-g1'], P('§III', 'Based on the hardware platform developed by us, AgiBot G1')),
  size: {
    trajectories: reported(1_001_552, P('§III', 'The latest version contains 1,001,552 trajectories'), {
      note: 'Figure from arXiv v5 (2026-10-20), which calls it the latest version.',
    }),
    hours: reported(2976.4, P('§III', 'with a total duration of 2976.4 hours')),
    tasks: reported(217, P('§III', 'covering 217 specific tasks, 87 skills, and 106 scenes')),
    scenes: reported(106, P('§III', 'covering 217 specific tasks, 87 skills, and 106 scenes')),
  },
  license: reported('CC-BY-NC-SA-4.0', P('§III', 'The dataset is available under the CC BY-NC-SA 4.0 license')),
  links: {
    paper: 'https://arxiv.org/abs/2503.06669',
    project: 'https://agibot-world.com/',
  },
  tier: 'B',
  lastVerified: '2026-11-28',
})
