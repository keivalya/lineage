import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'roboset',
  name: 'RoboSet',
  aliases: ['robo_set', 'RoboAgent RoboSet'],
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Franka kitchen and household manipulation demonstrations from the RoboAgent project, collected by human VR teleoperation and distributed in Open X-Embodiment.',
  embodiments: reported(['franka-panda'], src('gdm2024oxerepo', 'Dataset spreadsheet: Robot column', 'Franka')),
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
