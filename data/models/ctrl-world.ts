import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('guo2025ctrlworld', locator, quote)

export default defineModel({
  id: 'ctrl-world',
  name: 'Ctrl-World',
  aliases: [],
  org: ['stanford', 'tsinghua'],
  date: reported('2025-10-11', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'world-model-adjacent', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Stable Video Diffusion', ref: 'stable-video-diffusion' }, P('§3')),
    adjacentRole: reported(['evaluator'], P('§1')),
    memory: reported(['frame-history'], P('§3')),
  },
  summary: 'Action-conditioned multi-view generative world model with frame-level memory retrieval for closed-loop policy evaluation and improvement in imagination.',
  links: {
    paper: 'https://arxiv.org/abs/2510.10125',
    video: {
      url: "https://www.youtube.com/watch?v=qypAUrVBFUw",
      title: "【DL輪読会 #481 2/3】Ctrl-World: A Controllable Generative World Model for",
      channel: "松尾・岩澤研究室 DL輪読会",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
