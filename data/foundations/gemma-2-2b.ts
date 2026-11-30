import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'gemma-2-2b',
  name: 'Gemma 2 2B',
  aliases: ['Gemma-2-2B'],
  org: ['google-deepmind'],
  date: reported('2024-07-31', src('gemmateam2024gemma2', 'arXiv v1')),
  family: 'llm',
  params: reported(2_600_000_000, src('gemmateam2024gemma2', 'Table 1'), { asReported: '2.6B' }),
  summary: 'Second-generation 2B Gemma language model trained with knowledge distillation and used in PaliGemma 2.',
  parents: [{ parent: 'gemma-2b', relation: 'successor', sources: [src('gemmateam2024gemma2', '§1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2408.00118',
    video: {
      url: "https://www.youtube.com/watch?v=mjTIm7DH_eE",
      title: "Google Gemma-2: Technical Report Deep Dive",
      channel: "Prompt Engineering",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
