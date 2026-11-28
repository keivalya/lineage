import { defineDataset } from '@/schema/define'

export default defineDataset({
  id: 'metaworld-expert-demos',
  name: 'Meta-World expert demonstrations (mini-VLA)',
  aliases: [],
  types: ['sim'],
  access: 'public',
  summary: 'Trajectories collected locally from Meta-World scripted expert policies with mini-VLA’s collection script, saved as .npz files.',
  size: {},
  links: { data: 'https://github.com/keivalya/mini-vla' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
