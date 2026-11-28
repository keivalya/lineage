import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('walke2023bridgedata', locator, quote)

export default defineDataset({
  id: 'bridge-v2',
  name: 'BridgeData V2',
  aliases: ['Bridge V2', 'BridgeV2', 'Bridge Data V2', 'Berkeley Bridge'],
  org: ['uc-berkeley'],
  date: reported('2023-08-24', P('arXiv v1')),
  types: ['robot-teleop', 'robot-autonomous'],
  access: 'public',
  summary:
    'Low-cost WidowX 250 manipulation data with language labels: teleoperated demonstrations plus scripted pick-and-place rollouts across 24 environments, mostly toy kitchens.',
  embodiments: reported(['widowx-250'], P('§3.1, Fig. 2', 'showing the WidowX 250 robot arm and various cameras')),
  size: {
    trajectories: reported(60_096, P('Abstract', 'BridgeData V2 contains 60,096 trajectories collected across 24 environments'), {
      note: '50,365 teleoperated demonstrations plus 9,731 trajectories from a scripted pick-and-place policy (§3.3). The Open X-Embodiment spreadsheet lists 25,460 episodes for its Berkeley Bridge entry.',
    }),
    scenes: reported(24, P('Abstract', 'BridgeData V2 contains 60,096 trajectories collected across 24 environments'), {
      note: 'The paper calls these environments; it also counts 13 skills (§3.3).',
    }),
  },
  license: reported('CC-BY-4.0', src('rail2023bridgedatasite', 'page footer', 'All data is provided under the Creative Commons Attribution 4.0 International License')),
  links: {
    paper: 'https://arxiv.org/abs/2308.12952',
    project: 'https://rail-berkeley.github.io/bridgedata/',
    data: 'https://rail.eecs.berkeley.edu/datasets/bridge_release/data/',
  },
  tier: 'B',
  lastVerified: '2026-11-28',
})
