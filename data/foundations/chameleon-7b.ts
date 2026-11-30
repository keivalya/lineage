import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'chameleon-7b',
  name: 'Chameleon 7B',
  aliases: ['Chameleon', 'Chameleon-7B'],
  org: ['meta'],
  date: reported('2024-05-16', src('chameleon2024team', 'arXiv v1')),
  family: 'unified-multimodal',
  params: reported(7_000_000_000, src('chameleon2024team', '§2'), { asReported: '7B' }),
  summary: 'Early-fusion token-based mixed-modal foundation model generating interleaved text and images, serving as the backbone of WorldVLA.',
  parents: [
    { parent: 'transformer-2017', relation: 'built-on', sources: [src('chameleon2024team', '§2')] },
    { parent: 'vqgan', relation: 'component', sources: [src('chameleon2024team', '§2.1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2405.09818',
    video: {
      url: "https://www.youtube.com/watch?v=JYMXlmSM_Ew",
      title: "Mixed-modal Language Modeling: Chameleon, Transfusion, and Mixture of Transformers",
      channel: "Simons Institute for the Theory of Computing",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
