import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('oneill2023open', locator, quote)
const R = (locator: string, quote?: string) => src('gdm2024oxerepo', locator, quote)

export default defineDataset({
  id: 'open-x-embodiment',
  name: 'Open X-Embodiment',
  aliases: ['OXE', 'Open X-Embodiment Dataset', 'Open-X'],
  org: ['open-x-embodiment-collaboration'],
  date: reported('2023-10-13', P('arXiv v1')),
  types: ['robot-teleop', 'robot-autonomous'],
  access: 'public',
  summary:
    'A pooled set of 60 existing robot datasets from 22 embodiments, converted to one RLDS format by a 21-institution collaboration.',
  embodiments: reported(['franka-panda', 'google-robot', 'widowx-250'], P('Fig. 2(a)'), {
    note: 'Fig. 2(a) names 22 embodiments (Franka, xArm, Sawyer, Google Robot, Kuka iiwa, UR5, WidowX, Hello Stretch, PR2 and others); only the three with registry entries are listed here.',
    confidence: 'medium',
  }),
  size: {
    trajectories: reported(1_000_000, P('§III-A', 'The Open X-Embodiment Dataset contains 1M+ real robot trajectories'), {
      asReported: '1M+',
      qualifier: 'at-least',
      note: 'Paper figure for the 60-dataset release. The dataset spreadsheet linked from the repository README now totals 2,419,193 episodes, including later additions such as DROID (v1.1).',
      confidence: 'medium',
    }),
    tasks: reported(160_266, P('Abstract', 'demonstrating 527 skills (160266 tasks)'), {
      note: 'The paper also counts 527 skills.',
    }),
    scenes: reported(300, src('khazatsky2024droid', '§II', 'totalling around 300 scenes at the time of writing'), {
      qualifier: 'about',
      note: 'Figure from the DROID paper; the OXE paper gives no scene count.',
      confidence: 'medium',
    }),
  },
  includes: ['rt-1-robot-data', 'bridge-v2', 'droid', 'language-table', 'roboset', 'mutex', 'plex'],
  license: reported('CC-BY-4.0', R('README: License and Disclaimer', 'All other materials are licensed under the Creative Commons Attribution 4.0 International License'), {
    note: 'The README licenses software under Apache 2.0 and all other materials under CC-BY 4.0; it asks users to also cite each constituent dataset.',
    confidence: 'medium',
  }),
  links: {
    paper: 'https://arxiv.org/abs/2310.08864',
    project: 'https://robotics-transformer-x.github.io',
    data: 'https://github.com/google-deepmind/open_x_embodiment',
  },
  tier: 'B',
  lastVerified: '2026-11-28',
})
