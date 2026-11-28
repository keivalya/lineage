import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'plex',
  name: 'Plex RoboSuite',
  aliases: ['Plex', 'plex_robosuite'],
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Franka demonstrations of door opening, stacking and pick-and-place from the PLEX project, collected by keyboard teleoperation and distributed in Open X-Embodiment.',
  embodiments: reported(['franka-panda'], src('gdm2024oxerepo', 'Dataset spreadsheet: Robot column', 'Franka')),
  size: {},
  links: {},
  tier: 'C',
  lastVerified: '2026-11-28',
})
