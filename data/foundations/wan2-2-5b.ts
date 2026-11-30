import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'wan2-2-5b',
  name: 'Wan2.2-5B',
  aliases: ['Wan2.2', 'Wan2.2 TI2V-5B'],
  org: ['alibaba'],
  date: reported('2025-07-28', src('wan2025wan', 'arXiv v1')),
  family: 'video-generation',
  params: reported(5_000_000_000, src('wan2025wan', '§3'), { asReported: '5B' }),
  summary: 'Hybrid text- and image-to-video diffusion transformer succeeding Wan2.1, used in Motus and LingBot-VA.',
  parents: [{ parent: 'wan2-1-i2v-14b', relation: 'successor', sources: [src('wan2025wan', '§3')] }],
  links: {
    paper: 'https://arxiv.org/abs/2503.20314',
    video: {
      url: "https://www.youtube.com/watch?v=qedhVs4RJro",
      title: "🚀Wan2.2 Explained: The Ultimate Open-Source Video AI",
      channel: "Prompt Engineer 48",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
