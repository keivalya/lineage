import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2025simplevlarl', locator, quote)

export default defineModel({
  id: 'simplevla-rl',
  name: 'SimpleVLA-RL',
  aliases: [],
  org: ['tsinghua', 'shanghai-ai-lab'],
  date: reported('2025-09-11', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Online RL post-training framework applying GRPO with binary outcome rewards to OpenVLA-OFT for dramatic data-efficiency and generalization gains.',
  lineage: [
    { parent: 'openvla-oft', relation: 'built-on', delta: 'Post-trains OpenVLA-OFT with online GRPO reinforcement learning using sparse outcome rewards.', sources: [P('§3')] },
    { parent: 'grpo', relation: 'built-on', delta: 'Adapts group-relative policy optimization to multi-step robotic trajectory rollouts.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2509.09674',
    video: {
      url: "https://www.youtube.com/watch?v=S-_tIn1fQ5Y",
      title: "SimpleVLA-RL: Scaling VLA Training via Reinforcement Learning",
      channel: "LuxaK",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
