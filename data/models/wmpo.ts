import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhu2025wmpo', locator, quote)

export default defineModel({
  id: 'wmpo',
  name: 'WMPO',
  aliases: ['World Model-based Policy Optimization'],
  org: ['bytedance'],
  date: reported('2025-11-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: ['wam'] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('§3')),
  },
  summary: 'Performs on-policy reinforcement learning for VLAs inside a learned pixel-based action-conditioned world model instead of real-robot rollouts.',
  lineage: [
    { parent: 'pi0', relation: 'built-on', delta: 'Optimizes a pretrained VLA via on-policy RL rollouts imagined by a learned world model.', sources: [P('§3')] },
    { parent: 'ppo', relation: 'built-on', delta: 'Uses PPO-style policy optimization over world-model imagined trajectories.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2511.09515',
  },
  lastVerified: '2026-11-28',
})
