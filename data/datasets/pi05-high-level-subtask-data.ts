import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)

export default defineDataset({
  id: 'pi05-high-level-subtask-data',
  name: 'High-Level subtask prediction (HL)',
  aliases: ['π0.5 HL data', 'pi05 high-level annotations'],
  org: ['physical-intelligence'],
  date: reported('2025-04-22', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'Manual subtask labels and bounding boxes added to multi-subtask MM, ME and CE robot episodes, so π0.5 learns to predict the next subtask as text.',
  includes: ['pi05-mobile-manipulator-data', 'pi05-multi-environment-data', 'pi05-cross-embodiment-lab-data'],
  size: {},
  links: { paper: 'https://arxiv.org/abs/2504.16054' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
