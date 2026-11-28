import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'ppo',
  name: 'PPO',
  aliases: ['Proximal Policy Optimization'],
  org: ['openai'],
  family: 'architecture',
  historical: true,
  summary: 'First-order clipped surrogate policy-gradient algorithm that became the standard RL backbone for robotics control and post-training.',
  date: reported('2017-07-20', src('schulman2017ppo', 'arXiv v1')),
  parents: [
    { parent: 'backprop-1986', relation: 'built-on', sources: [src('schulman2017ppo', '§3: Clipped Surrogate Objective')] },
  ],
  links: { paper: 'https://arxiv.org/abs/1707.06347' },
  lastVerified: '2026-11-28',
})
