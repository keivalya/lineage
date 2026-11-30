import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'rectified-flow',
  name: 'Rectified Flow',
  aliases: ['Rectified Flows'],
  org: ['ut-austin'],
  date: reported('2022-09-07', src('liu2022rectified', 'arXiv v1')),
  family: 'architecture',
  historical: true,
  summary: 'Learns straight ordinary differential equation paths between noise and data distributions for fast few-step continuous action and video generation.',
  parents: [{ parent: 'ddpm', relation: 'inspired-by', sources: [src('liu2022rectified', 'Section 1: Introduction')] }],
  links: {
    paper: 'https://arxiv.org/abs/2209.03003',
    video: {
      url: "https://www.youtube.com/watch?v=r5KKwUIVZtw",
      title: "Monte Carlo Seminar| Qiang Liu| Rectified Flow",
      channel: "Monte Carlo Seminar",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
