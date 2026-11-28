import { defineDataset, reported, src } from '@/schema/define'

export default defineDataset({
  id: 'webli',
  name: 'WebLI',
  aliases: [],
  org: ['google'],
  date: reported('2022-09-14', src('chen2022pali', 'arXiv v1')),
  types: ['web-vl'],
  access: 'private',
  summary: 'Google web image and alt-text corpus covering about 10 billion images in 109 languages; PaLI models train on its top-scoring 1B pairs.',
  size: {
    samples: reported(9624017440, src('chen2022pali', 'Table 25 (App. G)', 'There are 9,624,017,440 instances in total'), {
      note: 'An instance is an image with its alt-text, page title and OCR text. PaLI trains on a filtered top 10% (about 1B examples).',
    }),
  },
  links: { paper: 'https://arxiv.org/abs/2209.06794' },
  tier: 'C',
  lastVerified: '2026-11-28',
})
