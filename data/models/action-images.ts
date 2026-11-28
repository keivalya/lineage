import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('zhen2026actionimages', locator)

export default defineModel({
  id: 'action-images',
  name: 'Action Images',
  aliases: ['Action-Images'],
  org: ['mit'],
  date: reported('2026-04-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.1-I2V-14B', ref: 'wan2-1-i2v-14b' }, P('§3')),
  },
  summary: 'Renders robot actions directly as multiview images so a pretrained video diffusion generator acts end-to-end as the control policy.',
  lineage: [
    { parent: 'unipi', relation: 'inspired-by', delta: 'Encodes actions directly in multiview image space, removing the separate inverse dynamics model.', sources: [P('§2')] },
    { parent: 'cosmos-policy', relation: 'inspired-by', delta: 'Represents robot actions inside the video generator output space.', sources: [P('§2')] },
  ],
  links: { paper: 'https://arxiv.org/abs/2604.06168' },
  lastVerified: '2026-11-28',
})
