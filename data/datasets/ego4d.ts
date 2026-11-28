import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('grauman2021ego4d', locator, quote)

export default defineDataset({
  id: 'ego4d',
  name: 'Ego4D',
  aliases: ['Ego4D-3K', 'Ego 4D'],
  org: ['meta'],
  date: reported('2021-10-13', P('arXiv v1')),
  types: ['human-video-egocentric'],
  access: 'public',
  summary:
    'Daily-life egocentric video recorded by 931 camera wearers in 74 locations across 9 countries, released with episodic-memory, hand-object and forecasting benchmarks.',
  size: {
    hours: reported(3670, P('Abstract', 'It offers 3,670 hours of daily-life activity video')),
  },
  license: reported('Ego4D license', P('§3', 'publicly available under an Ego4D license')),
  links: {
    paper: 'https://arxiv.org/abs/2110.07058',
    project: 'https://ego4d-data.org/',
  },
  tier: 'B',
  lastVerified: '2026-11-28',
})
