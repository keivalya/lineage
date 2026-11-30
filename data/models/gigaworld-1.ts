import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ma2026gigaworld1', locator, quote)

export default defineModel({
  id: 'gigaworld-1',
  name: 'GigaWorld-1',
  aliases: ['WMBench'],
  org: ['gigaai', 'tsinghua'],
  date: reported('2026-07-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'world-model-adjacent', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Video Diffusion Transformer' }, P('§3')),
    adjacentRole: reported(['evaluator'], P('§1')),
  },
  summary: 'Embodied world-model policy evaluator and benchmark suite built by GigaAI and Tsinghua for closed-loop visual evaluation of manipulation policies.',
  lineage: [
    { parent: 'gigaworld-policy', relation: 'inspired-by', delta: 'Extends GigaWorld video world modeling to standardized closed-loop policy evaluation.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2607.02642',
    video: {
      url: "https://www.youtube.com/watch?v=MbKCgiycgm4",
      title: "机器人策略评估太烧钱？这个开源世界模型让机器人自己脑补",
      channel: "AI每日推荐",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
