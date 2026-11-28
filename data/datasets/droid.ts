import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('khazatsky2024droid', locator, quote)

export default defineDataset({
  id: 'droid',
  name: 'DROID',
  aliases: ['Distributed Robot Interaction Dataset', 'DROID dataset'],
  org: ['stanford', 'uc-berkeley'],
  date: reported('2024-03-19', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Teleoperated Franka Panda demonstrations collected on one shared hardware setup across 564 scenes and 52 buildings by 13 institutions over 12 months.',
  embodiments: reported(['franka-panda'], P('§III-A', 'We chose the Franka Emika Panda 7 DoF robot arm')),
  size: {
    trajectories: reported(76_000, P('Abstract', '76k demonstration trajectories or 350 hours of interaction data'), {
      asReported: '76k',
      qualifier: 'about',
      note: 'The Open X-Embodiment dataset spreadsheet lists 92,233 episodes for its DROID entry.',
      confidence: 'medium',
    }),
    hours: reported(350, P('Abstract', '76k demonstration trajectories or 350 hours of interaction data')),
    scenes: reported(564, P('§III', 'it contains 76k robot demonstration trajectories, spanning 86 tasks and 564 scenes')),
    tasks: reported(86, P('§III', 'it contains 76k robot demonstration trajectories, spanning 86 tasks and 564 scenes'), {
      note: 'DROID counts tasks as unique verbs extracted from the language instructions (§II, footnote 1).',
    }),
  },
  license: reported('CC-BY-4.0', P('§I', 'We open-source the full DROID dataset under CC-BY 4.0 license')),
  links: {
    paper: 'https://arxiv.org/abs/2403.12945',
    project: 'https://droid-dataset.github.io',
  },
  tier: 'B',
  lastVerified: '2026-11-28',
})
