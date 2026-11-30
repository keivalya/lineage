import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'dinov2-vit-l',
  name: 'DINOv2 ViT-L',
  aliases: ['DINOv2', 'DINOv2 ViT-L/14'],
  org: ['meta'],
  date: reported('2023-04-14', src('oquab2023dinov2', 'arXiv v1')),
  family: 'vision-encoder',
  params: reported(304_000_000, src('oquab2023dinov2', 'Table 1'), { asReported: '304M' }),
  summary: 'Self-supervised Vision Transformer trained on curated web images for dense spatial visual features.',
  parents: [
    { parent: "dino", relation: "built-on", sources: [src("oquab2023dinov2", "Section 4: Discriminative Self-supervised Pre-training; image-level objective")] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2304.07193',
    video: {
      url: "https://www.youtube.com/watch?v=mfXNi092n6o",
      title: "Cohere Labs ML Summer School 2025 - Timothée Darcet - Scaling Self Supervised Learning for Vision",
      channel: "Cohere",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
