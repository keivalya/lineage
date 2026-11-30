import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'siglip-so400m',
  name: 'SigLIP-So400M',
  aliases: ['SigLIP', 'SigLIP-So400M/14'],
  org: ['google-deepmind'],
  date: reported('2023-03-27', src('zhai2023siglip', 'arXiv v1')),
  family: 'vision-encoder',
  params: reported(400_000_000, src('zhai2023siglip', '§4.1'), { asReported: '400M' }),
  summary: 'Shape-optimized 400M vision encoder trained with pairwise sigmoid image-text contrastive loss.',
  parents: [
    { parent: 'vit', relation: 'built-on', sources: [src('zhai2023siglip', '§4.1')] },
    { parent: 'clip-vit', relation: 'inspired-by', sources: [src('zhai2023siglip', '§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2303.15343',
    video: {
      url: "https://www.youtube.com/watch?v=Nk9YnMHB6hU",
      title: "Lucas Beyer - Sigmoid Loss for Language Image Pre-Training",
      channel: "Cohere",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
