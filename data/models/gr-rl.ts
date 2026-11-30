import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('bytedance2025grrl', locator, quote)

export default defineModel({
  id: 'gr-rl',
  name: 'GR-RL',
  aliases: ['ByteDance GR-RL'],
  org: ['bytedance'],
  date: reported('2025-12-01', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§2')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§2')),
  },
  summary: 'Reinforcement-learning post-training framework built on GR-3 for long-horizon dexterous manipulation.',
  delta: 'Adds multi-stage offline and online reinforcement learning on top of the GR-3 generalist VLA.',
  lineage: [{ parent: 'gr-3', relation: 'built-on', delta: 'Applies reinforcement learning post-training to GR-3 for dexterous long-horizon tasks.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(5e9, P('§2', 'a multi-task critic Qϕ with a total of 5B parameters'), {
      asReported: '5B',
      note: 'Covers the VLA policy and the multi-task critic together; the paper does not split the count.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2512.01801',
    video: {
      url: "https://www.youtube.com/watch?v=Nv0i_fQ457I",
      title: "GR-RL: How a Robot Mastered Shoelacing | Dexterous & Precise Long-Horizon Manipulation",
      channel: "Foundation Models For Robotics",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
