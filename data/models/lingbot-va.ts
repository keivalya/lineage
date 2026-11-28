import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('robbyant2026lingbotva', locator)

export default defineModel({
  id: 'lingbot-va',
  name: 'LingBot-VA',
  aliases: ['LingBot VA'],
  org: ['robbyant'],
  date: reported('2026-01-29', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.2-5B', ref: 'wan2-2-5b' }, P('§3')),
  },
  summary: 'Causal world-action model performing autoregressive flow matching over interleaved Wan2.2 video latents and action chunks.',
  lineage: [{ parent: 'lingbot-vla', relation: 'inspired-by', delta: 'Extends Robbyant generalist control from VLM flow matching to causal video-action world modeling.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2601.21998' },
  lastVerified: '2026-11-28',
})
