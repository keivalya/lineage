import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('li2026lightwam', locator)

export default defineModel({
  id: 'light-wam',
  name: 'Light-WAM',
  aliases: ['Light WAM'],
  org: ['tsinghua'],
  date: reported('2026-06-09', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.1-T2V-1.3B', ref: 'wan2-1-t2v-1-3b' }, P('§3')),
  },
  summary: 'Efficient world-action model built on a frozen Wan2.1-1.3B backbone using video loss in training and single-pass state-fusion action decoding.',
  links: { paper: 'https://arxiv.org/abs/2606.08242' },
  lastVerified: '2026-11-28',
})
