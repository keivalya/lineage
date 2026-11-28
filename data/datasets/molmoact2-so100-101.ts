import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('fang2026molmoact2', locator, quote)

export default defineDataset({
  id: 'molmoact2-so100-101',
  name: 'MolmoAct2-SO100/101',
  aliases: ['MolmoAct2-SO100/101 Dataset', 'MolmoAct2 SO-100 data'],
  org: ['allenai'],
  date: reported('2026-05-04', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'public',
  summary: 'Quality-filtered SO-100 and SO-101 demonstrations curated from 1,222 community LeRobot datasets for MolmoAct2.',
  size: {
    episodes: reported(38059, P('§3.2', 'This corpus contains 38,059 robot demonstration episodes')),
    frames: reported(19_800_000, P('§3.2', '19.8M frames'), { asReported: '19.8M' }),
    hours: reported(184, P('§3.2', 'approximately 184 hours of interaction data'), { qualifier: 'about' }),
  },
  links: { paper: 'https://arxiv.org/abs/2605.02881' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
