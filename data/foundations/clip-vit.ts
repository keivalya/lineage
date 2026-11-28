import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'clip-vit',
  name: 'CLIP ViT',
  aliases: ['CLIP', 'CLIP ViT-L/14'],
  org: ['openai'],
  date: reported('2021-02-26', src('radford2021clip', 'arXiv v1')),
  family: 'vision-encoder',
  summary: 'Contrastive image-text Vision Transformer encoder widely used to ground visual observations in early VLMs and robot policies.',
  parents: [
    { parent: "vit", relation: "built-on", sources: [src("radford2021clip", "Section 2.4: Choosing and Scaling a Model")] },
  ],
  links: { paper: 'https://arxiv.org/abs/2103.00020' },
  lastVerified: '2026-11-28',
})
