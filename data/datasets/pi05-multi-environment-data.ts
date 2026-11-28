import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)

export default defineDataset({
  id: 'pi05-multi-environment-data',
  name: 'Diverse Multi-Environment non-mobile robot data (ME)',
  aliases: ['π0.5 ME data', 'pi05 multi-environment data'],
  org: ['physical-intelligence'],
  date: reported('2025-04-22', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'Single- and two-arm robots fixed to surfaces or mounts, collected in a wider range of homes than the mobile data because the arms are easier to transport.',
  size: {},
  links: { paper: 'https://arxiv.org/abs/2504.16054' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
