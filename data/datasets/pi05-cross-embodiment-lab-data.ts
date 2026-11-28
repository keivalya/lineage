import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)

export default defineDataset({
  id: 'pi05-cross-embodiment-lab-data',
  name: 'Cross-Embodiment laboratory data (CE)',
  aliases: ['π0.5 CE data', 'pi05 cross-embodiment data'],
  org: ['physical-intelligence'],
  date: reported('2025-04-22', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'partial',
  summary:
    'Laboratory tabletop data from single- and dual-arm, static and mobile robots plus Open X-Embodiment; π0.5 calls it an extended version of the π0 training data.',
  includes: ['pi-dataset', 'open-x-embodiment'],
  size: {},
  links: { paper: 'https://arxiv.org/abs/2504.16054' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
