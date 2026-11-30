import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'llama-2-7b',
  name: 'Llama 2 7B',
  aliases: ['Llama-2-7B', 'Llama 2'],
  org: ['meta'],
  date: reported('2023-07-18', src('touvron2023llama2', 'arXiv v1')),
  family: 'llm',
  params: reported(7_000_000_000, src('touvron2023llama2', '§2.2'), { asReported: '7B' }),
  summary: 'Open-weights 7B autoregressive language model used as the language backbone of Prismatic-7B and OpenVLA.',
  links: {
    paper: 'https://arxiv.org/abs/2307.09288',
    video: {
      url: "https://www.youtube.com/watch?v=CzR3OrOkM9w",
      title: "Understanding LLaMa 2 with Thomas Scialom (Llama 2 creator)",
      channel: "MLOps Learners",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
