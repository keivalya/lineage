import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'wan2-1-t2v-1-3b',
  name: 'Wan2.1-T2V-1.3B',
  aliases: ['Wan2.1-1.3B'],
  org: ['alibaba'],
  date: reported('2025-03-26', src('wan2025wan', 'arXiv v1')),
  family: 'video-generation',
  params: reported(1_300_000_000, src('wan2025wan', '§3'), { asReported: '1.3B' }),
  summary: 'Compact 1.3B Wan2.1 video diffusion backbone used as the frozen world model in Light-WAM.',
  parents: [
    { parent: "dit", relation: "inspired-by", sources: [src("wan2025wan", "Section 1: Introduction; core design inspired by Diffusion Transformers")] },

    { parent: 'wan2-1-i2v-14b', relation: 'variant', sources: [src('wan2025wan', '§3')] },
    { parent: 'umt5-xxl', relation: 'component', sources: [src('wan2025wan', '§3.1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2503.20314',
    video: {
      url: "https://www.youtube.com/watch?v=2CObXv_CLyY",
      title: "✨ Introducing Wan2.1: A New Era in AI Video Generation ✨",
      channel: "Alibaba Cloud",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
