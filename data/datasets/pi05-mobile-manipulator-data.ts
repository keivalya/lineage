import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)

export default defineDataset({
  id: 'pi05-mobile-manipulator-data',
  name: 'Diverse Mobile Manipulator data (MM)',
  aliases: ['π0.5 MM data', 'pi05 mobile manipulator data'],
  org: ['physical-intelligence'],
  date: reported('2025-04-22', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'About 400 hours of mobile manipulators doing household tasks in about 100 homes; the π0.5 data closest to its evaluation tasks.',
  embodiments: reported(['pi05-mobile-manipulator'], P('§IV-C', 'using the robots in Section IV-E')),
  size: {
    hours: reported(400, P('§IV-C', 'We use about 400 hours of data of mobile manipulators'), {
      qualifier: 'about',
      asReported: 'about 400 hours',
    }),
    scenes: reported(100, P('§IV-C', 'in about 100 different home environments'), {
      qualifier: 'about',
      note: 'The scaling study in §V-B trains on data from up to 104 locations.',
    }),
  },
  links: { paper: 'https://arxiv.org/abs/2504.16054' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
