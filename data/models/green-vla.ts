import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('apanasevich2026greenvla', locator, quote)

export default defineModel({
  id: 'green-vla',
  name: 'Green-VLA',
  aliases: [],
  org: ['sber-robotics'],
  date: reported('2026-01-31', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: ['compressed-tokens'] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('§3')),
  },
  summary: 'Staged generalist VLA trained across web multimodal data, multi-embodiment robot demonstrations, and reinforcement learning post-training.',
  lineage: [
    { parent: 'pi0', relation: 'inspired-by', delta: 'Adopts staged multimodal pretraining and RL post-training for cross-embodiment control.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2602.00919',
    video: {
      url: "https://www.youtube.com/watch?v=O8rEzLs_fhw",
      title: "Полина Федотова | Green-VLA: A Universal Recipe for Pretraining Generalist Robot Policies",
      channel: "ODS AI Ru",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
