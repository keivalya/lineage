import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'mae-vit',
  name: 'MAE ViT',
  aliases: ['MAE', 'Masked Autoencoder ViT'],
  org: ['meta'],
  date: reported('2021-11-11', src('he2021mae', 'arXiv v1')),
  family: 'vision-encoder',
  summary: 'Masked autoencoder Vision Transformer pretrained to reconstruct randomly masked image patches.',
  parents: [
    { parent: "vit", relation: "built-on", sources: [src("he2021mae", "Section 3: Our Approach")] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2111.06377',
    video: {
      url: "https://www.youtube.com/watch?v=Dp6iICL2dVI",
      title: "Masked Autoencoders Are Scalable Vision Learners – Paper explained and animated!",
      channel: "AI Coffee Break with Letitia",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
