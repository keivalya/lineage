import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 't5-base',
  name: 'T5-Base',
  aliases: ['t5-base', 'T5 Base'],
  org: ['google'],
  date: reported('2019-10-23', src('raffel2020t5', 'arXiv v1')),
  family: 'llm',
  params: reported(220_000_000, src('raffel2020t5', '§3.2'), { asReported: '220M' }),
  summary: 'Encoder-decoder text transformer commonly used as a frozen language encoder in early generalist robot policies.',
  links: { paper: 'https://arxiv.org/abs/1910.10683' },
  lastVerified: '2026-11-28',
})
