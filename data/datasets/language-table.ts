import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'language-table',
  name: 'Language Table',
  aliases: ['language_table', 'Interactive Language'],
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Real-robot tabletop block-pushing episodes with natural-language instructions on an xArm, collected by human VR teleoperation and distributed in Open X-Embodiment.',
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
