import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'cosmos-predict2-2b',
  name: 'Cosmos-Predict2-2B',
  aliases: ['Cosmos-Predict2', 'Cosmos Predict 2'],
  org: ['nvidia'],
  date: reported('2025-01-07', src('nvidia2025cosmos', 'arXiv v1')),
  family: 'video-generation',
  params: reported(2_000_000_000, src('nvidia2025cosmos', '§3'), { asReported: '2B' }),
  summary: 'NVIDIA video world foundation model predicting future visual states, used in Cosmos Policy and mimic-video.',
  parents: [{ parent: 'dit', relation: 'built-on', sources: [src('nvidia2025cosmos', '§3')] }],
  links: {
    paper: 'https://arxiv.org/abs/2501.03575',
    video: {
      url: "https://www.youtube.com/watch?v=kChwwFb5gMU",
      title: "An Introduction to NVIDIA Cosmos World Foundational Models | NVIDIA GTC 2025",
      channel: "NVIDIA Developer",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
