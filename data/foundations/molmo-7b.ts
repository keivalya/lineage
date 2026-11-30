import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'molmo-7b',
  name: 'Molmo-7B',
  aliases: ['Molmo', 'Molmo-7B-D'],
  org: ['allenai'],
  date: reported('2024-09-25', src('deitke2024molmo', 'arXiv v1')),
  family: 'vlm',
  params: reported(7_000_000_000, src('deitke2024molmo', '§2'), { asReported: '7B' }),
  summary: 'Open-weights vision-language model trained on PixMo pointing and caption data, pairing CLIP with Qwen2-7B.',
  parents: [
    { parent: 'qwen2-7b', relation: 'component', sources: [src('deitke2024molmo', 'Table 13')] },
    { parent: 'clip-vit', relation: 'component', sources: [src('deitke2024molmo', '§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2409.17146',
    video: {
      url: "https://www.youtube.com/watch?v=gkhG_XGzf4Y",
      title: "Molmo and PixMo: Building Open State-of-the-Art Vision Language Models",
      channel: "Christopher Clark",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
