import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('kim2026cosmospolicy', locator)

export default defineModel({
  id: 'cosmos-policy',
  name: 'Cosmos Policy',
  aliases: ['Cosmos-Policy'],
  org: ['nvidia', 'stanford'],
  date: reported('2026-01-22', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Cosmos-Predict2-2B', ref: 'cosmos-predict2-2b' }, P('§3')),
  },
  summary: 'Video world model fine-tuned from Cosmos-Predict2-2B so actions, future visual states, and values are latent frames.',
  lineage: [{ parent: 'unipi', relation: 'inspired-by', delta: 'Unifies video generation, action prediction, and value estimation in latent frames.', sources: [P('§2')] }],
  links: { paper: 'https://arxiv.org/abs/2601.16163' },
  lastVerified: '2026-11-28',
})
