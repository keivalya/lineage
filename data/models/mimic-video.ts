import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('pai2025mimicvideo', locator)

export default defineModel({
  id: 'mimic-video',
  name: 'mimic-video',
  aliases: ['Mimic-Video'],
  org: ['uc-berkeley'],
  date: reported('2025-12-17', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Cosmos-Predict2-2B', ref: 'cosmos-predict2-2b' }, P('§3')),
  },
  summary: 'Video-action model coupling a frozen Cosmos-Predict2 video generator with a flow-matching inverse dynamics decoder on video latents.',
  links: { paper: 'https://arxiv.org/abs/2512.15692' },
  lastVerified: '2026-11-28',
})
