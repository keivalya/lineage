import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'wan2-1-i2v-14b',
  name: 'Wan2.1-I2V-14B',
  aliases: ['Wan2.1-I2V-14B-480P', 'Wan2.1 14B'],
  org: ['alibaba'],
  date: reported('2025-03-26', src('wan2025wan', 'arXiv v1')),
  family: 'video-generation',
  params: reported(14_000_000_000, src('wan2025wan', '§3'), { asReported: '14B' }),
  summary: 'Open 14B image-to-video diffusion transformer with umT5-XXL conditioning, used as the backbone of DreamZero.',
  parents: [
    { parent: "dit", relation: "inspired-by", sources: [src("wan2025wan", "Section 1: Introduction; core design inspired by Diffusion Transformers")] },
{ parent: 'umt5-xxl', relation: 'component', sources: [src('wan2025wan', '§3.1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2503.20314',
    video: {
      url: "https://www.youtube.com/watch?v=DqRXDcslqf8",
      title: "How an AI Video Model Works (Beginner Guide, Wan 2.1)",
      channel: "Agent Shift",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
