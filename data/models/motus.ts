import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('bi2025motus', locator)

export default defineModel({
  id: 'motus',
  name: 'Motus',
  aliases: ['Motus WAM'],
  org: ['tsinghua'],
  date: reported('2025-12-15', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['latent-action'] },
    actionRep: reported({ primary: 'joint-video-action', also: ['latent-actions'] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.2-5B', ref: 'wan2-2-5b' }, P('§3')),
  },
  summary: 'Unified latent action world model using a Mixture-of-Transformers over Wan2.2-5B and Qwen3-VL to switch video, action, and IDM modes.',
  links: { paper: 'https://arxiv.org/abs/2512.13030' },
  lastVerified: '2026-11-28',
})
