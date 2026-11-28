import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('ye2026gigaworldpolicy', locator)

export default defineModel({
  id: 'gigaworld-policy',
  name: 'GigaWorld-Policy',
  aliases: ['GigaWorld Policy'],
  org: ['tsinghua'],
  date: reported('2026-03-18', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.2-5B', ref: 'wan2-2-5b' }, P('§3')),
  },
  summary: 'Action-centered causal world-action model predicting action and future-image tokens with optional video generation at inference.',
  lineage: [{ parent: 'dreamzero', relation: 'inspired-by', delta: 'Makes future video generation optional at inference for faster action-centered world modeling.', sources: [P('§2')] }],
  links: { paper: 'https://arxiv.org/abs/2603.17240' },
  lastVerified: '2026-11-28',
})
