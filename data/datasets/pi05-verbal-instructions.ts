import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('pi2025pi05', locator, quote)

export default defineDataset({
  id: 'pi05-verbal-instructions',
  name: 'Verbal instruction demonstrations (VI)',
  aliases: ['π0.5 VI data', 'pi05 verbal instructions'],
  org: ['physical-intelligence'],
  date: reported('2025-04-22', P('arXiv v1')),
  types: ['robot-autonomous'],
  access: 'private',
  summary:
    'Experts command a learned low-level policy step by step with subtask language, giving demonstrations of good high-level subtask outputs for π0.5 post-training.',
  embodiments: reported(['pi05-mobile-manipulator'], P('§IV-D', 'to command the robot to perform mobile manipulation tasks step by step')),
  size: {},
  links: { paper: 'https://arxiv.org/abs/2504.16054' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
