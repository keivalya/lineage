import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'smolvlm2-500m',
  name: 'SmolVLM2-500M',
  aliases: ['SmolVLM2', 'SmolVLM-500M'],
  org: ['huggingface'],
  date: reported('2025-04-07', src('marafioti2025smolvlm', 'arXiv v1')),
  family: 'vlm',
  params: reported(500_000_000, src('marafioti2025smolvlm', '§2'), { asReported: '500M' }),
  summary: 'Compact 500M vision-language model pairing SigLIP with SmolLM2 for on-device inference and SmolVLA.',
  parents: [
    { parent: 'smollm2', relation: 'component', sources: [src('marafioti2025smolvlm', '§2')] },
    { parent: 'siglip-so400m', relation: 'component', sources: [src('marafioti2025smolvlm', '§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2504.05299',
    video: {
      url: "https://www.youtube.com/watch?v=CMLIBjgK3vc",
      title: "SmolVLM: Redefining small and efficient multimodal models (Apr 2025)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
