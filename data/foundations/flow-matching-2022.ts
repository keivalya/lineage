import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'flow-matching-2022',
  name: 'Flow Matching (2022)',
  aliases: ['Conditional Flow Matching', 'CFM', 'Lipman Flow Matching'],
  org: ['meta'],
  date: reported('2022-10-06', src('lipman2022flow', 'arXiv v1')),
  family: 'architecture',
  historical: true,
  summary: 'Simulation-free training of continuous normalizing flows via conditional vector fields, widely adopted for continuous robot action experts.',
  parents: [{ parent: 'ddpm', relation: 'inspired-by', sources: [src('lipman2022flow', 'Section 1: Introduction')] }],
  links: {
    paper: 'https://arxiv.org/abs/2210.02747',
    video: {
      url: "https://www.youtube.com/watch?v=5ZSwYogAxYg",
      title: "Flow Matching: Simplifying and Generalizing Diffusion Models | Yaron Lipman",
      channel: "Proxima",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
