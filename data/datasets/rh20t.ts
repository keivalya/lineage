import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'rh20t',
  name: 'RH20T',
  aliases: ['RH20T-Robot'],
  types: ['robot-teleop'],
  access: 'public',
  summary:
    'Real-world contact-rich robot manipulation sequences with visual, force, audio and action data, each paired with a human demonstration video and a language description.',
  size: {
    trajectories: reported(110_000, src('fang2023rh20t', 'Abstract', 'over 110,000 contact-rich robot manipulation sequences'), {
      qualifier: 'at-least',
      asReported: 'over 110,000',
    }),
  },
  links: { paper: 'https://arxiv.org/abs/2307.00595', project: 'https://rh20t.github.io' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
