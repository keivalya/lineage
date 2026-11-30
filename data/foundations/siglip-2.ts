import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'siglip-2',
  name: 'SigLIP 2',
  aliases: ['SigLIP2', 'SigLIP-2'],
  org: ['google-deepmind'],
  date: reported('2025-02-20', src('tschannen2025siglip2', 'arXiv v1')),
  family: 'vision-encoder',
  summary: 'Multilingual vision-language encoder extending SigLIP with captioning and self-distillation losses, used in Eagle-2 and MolmoAct-7B-D.',
  parents: [{ parent: 'siglip-so400m', relation: 'successor', sources: [src('tschannen2025siglip2', 'Section 1: Introduction')] }],
  links: {
    paper: 'https://arxiv.org/abs/2502.14786',
    video: {
      url: "https://www.youtube.com/watch?v=7dTAS2Y8M28",
      title: "#308 SigLIP and SigLIP2",
      channel: "Data Science Gems",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
