import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('deng2025bagel', locator, quote)

export default defineFoundation({
  id: 'bagel',
  name: 'BAGEL',
  aliases: ['BAGEL-7B-MoT'],
  org: ['bytedance'],
  date: reported('2025-05-20', P('arXiv v1')),
  family: 'unified-multimodal',
  summary: 'Open unified multimodal Mixture-of-Transformers model for joint understanding and flow-matching image generation, adapted as the subgoal world model in π0.7.',
  parents: [
    { parent: 'qwen2-5-7b', relation: 'built-on', sources: [P('§2.1: Architecture initialization from Qwen2.5')] },
    { parent: 'siglip-so400m', relation: 'built-on', sources: [P('§2.1: ViT encoder initialized from SigLIP-so400m/14')] },
    { parent: 'flow-matching-2022', relation: 'built-on', sources: [P('§2.2: Rectified Flow image generation objective')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2505.14683',
    video: {
      url: "https://www.youtube.com/watch?v=MX0Ytocc3Gk",
      title: "Emerging Properties in Unified Multimodal Pretraining (May 2025)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
