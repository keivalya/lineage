import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'mutex',
  name: 'MUTEX (Austin Mutex)',
  aliases: ['Austin Mutex', 'utaustin_mutex'],
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Franka demonstrations of household pick-and-place and contact-rich tasks from the MUTEX project, collected by spacemouse teleoperation and distributed in Open X-Embodiment.',
  embodiments: reported(['franka-panda'], src('gdm2024oxerepo', 'Dataset spreadsheet: Robot column', 'Franka')),
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
