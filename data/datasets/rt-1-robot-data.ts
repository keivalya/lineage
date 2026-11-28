import { defineDataset, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('brohan2022rt1', locator, quote)
const OXE = (locator: string, quote?: string) => src('gdm2024oxerepo', locator, quote)

export default defineDataset({
  id: 'rt-1-robot-data',
  name: 'RT-1 robot data',
  aliases: ['RT-1 dataset', 'fractal20220817_data', 'RT-1 Robot Action'],
  org: ['google', 'everyday-robots'],
  date: reported('2022-12-13', P('arXiv v1'), {
    note: 'Date of the RT-1 paper that describes the data; the data is distributed as the fractal20220817_data entry of Open X-Embodiment.',
  }),
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Teleoperated demonstrations collected over 17 months with 13 Everyday Robots mobile manipulators in office-kitchen settings, used to train RT-1.',
  embodiments: reported(['google-robot'], P('§4', 'We use mobile manipulators from Everyday Robots')),
  size: {
    episodes: reported(130_000, P('§1', 'containing ∼130k episodes and over 700 tasks'), {
      asReported: '~130k',
      qualifier: 'about',
      note: 'The Open X-Embodiment dataset spreadsheet lists 73,499 episodes for its RT-1 Robot Action entry (fractal20220817_data).',
      confidence: 'medium',
    }),
    tasks: reported(744, P('Model card: Training Data', 'Trained on 130k tele-operation demonstrations over 13 robots and 744 tasks'), {
      note: '§5.2 counts tasks as language instructions and says over 700.',
    }),
  },
  license: undisclosed({
    checked: [P('§7'), OXE('README: License and Disclaimer')],
    note: 'The OXE README licenses its non-software materials under CC-BY 4.0 but does not name individual datasets.',
  }),
  links: {
    paper: 'https://arxiv.org/abs/2212.06817',
    project: 'https://robotics-transformer1.github.io',
  },
  tier: 'B',
  lastVerified: '2026-11-28',
})
