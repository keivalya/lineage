import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'ltx-video',
  name: 'LTX-Video',
  aliases: ['LTX-Video-2B'],
  org: ['lightricks'],
  date: reported('2024-12-31', src('hacohen2024ltxvideo', 'arXiv v1')),
  family: 'video-generation',
  params: reported(2_000_000_000, src('hacohen2024ltxvideo', '§3'), { asReported: '2B' }),
  summary: 'Real-time 2B latent video diffusion transformer used as the video world model base in Genie Envisioner.',
  parents: [
    { parent: 'dit', relation: 'built-on', sources: [src('hacohen2024ltxvideo', '§3')] },
    { parent: 'latent-diffusion', relation: 'built-on', sources: [src('hacohen2024ltxvideo', '§2')] },
  ],
  links: { paper: 'https://arxiv.org/abs/2501.00103' },
  lastVerified: '2026-11-28',
})
