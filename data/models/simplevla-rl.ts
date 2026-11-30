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
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§4.1', 'We use the LLaMA2 output head to generate action tokens')),
    backbone: reported({ family: 'vlm', name: 'LLaMA2-7B', ref: 'prismatic-7b' }, P('§4.1', 'it employs vision encoders and LLaMA2-7B [Touvron et al., 2023] as the backbone')),
  },
  summary: 'Online RL post-training framework applying GRPO with binary outcome rewards to OpenVLA-OFT for dramatic data-efficiency and generalization gains.',
  lineage: [
    { parent: 'openvla-oft', relation: 'built-on', delta: 'Post-trains its own OpenVLA-OFT variant, which outputs action tokens with cross-entropy instead of continuous L1 actions, using online GRPO with binary outcome rewards.', sources: [P('§4.1', 'Our implementation of the OpenVLA-OFT model differs from the official version'), P('§4.1', 'whereas the official model uses an MLP to generate continuous actions')] },
    { parent: 'grpo', relation: 'built-on', delta: 'Adapts group-relative policy optimization to multi-step robotic trajectory rollouts.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2509.09674',
    video: {
      url: "https://www.youtube.com/watch?v=a5NkPQ5_krI",
      title: "SimpleVLA-RL：简单可拓展的VLA强化学习训练 ｜青稞talk84期",
      channel: "青稞社区",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
