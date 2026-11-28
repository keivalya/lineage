import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('fang2026molmoact2', locator, quote)

export default defineDataset({
  id: 'molmoact2-bimanual-yam',
  name: 'MolmoAct2-BimanualYAM',
  aliases: ['MolmoAct2-BimanualYAM Dataset', 'MolmoAct2 YAM data'],
  org: ['allenai'],
  date: reported('2026-05-04', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'public',
  summary: 'Teleoperated bimanual YAM demonstrations across 28 household, factory and coffee-shop tasks, released with MolmoAct2.',
  embodiments: reported(['yam'], P('§3.1', 'All data is collected on our custom bimanual YAM')),
  size: {
    episodes: reported(34500, P('§3.1', 'the dataset comprises 34.5k robot demonstrations totaling over 720 hours'), { asReported: '34.5k' }),
    hours: reported(720, P('§3.1', 'the dataset comprises 34.5k robot demonstrations totaling over 720 hours'), { qualifier: 'at-least' }),
    tasks: reported(28, P('§3.1', 'It contains over 28 unique real-world tasks'), { qualifier: 'at-least' }),
  },
  links: { paper: 'https://arxiv.org/abs/2605.02881' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
