import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'palm-e-12b',
  name: 'PaLM-E 12B',
  aliases: ['PaLM-E', 'PaLM-E-12B'],
  org: ['google'],
  date: reported('2023-03-06', src('driess2023palme', 'arXiv v1')),
  family: 'vlm',
  params: reported(12_000_000_000, src('driess2023palme', '§4'), { asReported: '12B' }),
  summary: '12B-parameter embodied multimodal language model trained on vision-language and robot planning tasks.',
  links: {
    paper: 'https://arxiv.org/abs/2303.03378',
    video: {
      url: "https://www.youtube.com/watch?v=d6U2L2Xr2Zw",
      title: "EI Seminar - Danny Driess - Have Large Models Changed Robotics?",
      channel: "MIT Embodied Intelligence",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
