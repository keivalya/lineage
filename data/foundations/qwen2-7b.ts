import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'qwen2-7b',
  name: 'Qwen2',
  aliases: ['Qwen2-7B', 'Qwen2 7B'],
  org: ['alibaba'],
  date: reported('2024-07-15', src('qwen2024qwen2', 'arXiv v1')),
  family: 'llm',
  params: reported(7_000_000_000, src('qwen2024qwen2', 'Table 1'), { asReported: '7B' }),
  summary: 'Open-weights Transformer language model family serving as the LLM backbone for Molmo-7B-D and predecessor to Qwen2.5.',
  parents: [{ parent: 'transformer-2017', relation: 'built-on', sources: [src('qwen2024qwen2', 'Section 2: Model Architecture')] }],
  links: {
    paper: 'https://arxiv.org/abs/2407.10671',
    video: {
      url: "https://www.youtube.com/watch?v=BOth2qEMu9Y",
      title: "Unlocking the Power of Qwen2: Comprehensive Tutorial & Deployment Guide",
      channel: "Alibaba Cloud",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
