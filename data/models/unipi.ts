import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('du2023unipi', locator)

export default defineModel({
  id: 'unipi',
  name: 'UniPi',
  aliases: ['Universal Policies via Video'],
  org: ['google', 'uc-berkeley', 'mit'],
  date: reported('2023-01-31', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'T5-XXL', ref: 't5-xxl' }, P('§3')),
  },
  summary: 'Formulates sequential decision making as text-conditioned video generation followed by an inverse dynamics model to extract robot actions.',
  links: { paper: 'https://arxiv.org/abs/2302.00111' },
  lastVerified: '2026-11-28',
})
