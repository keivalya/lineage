import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'umt5-xxl',
  name: 'umT5-XXL',
  aliases: ['Wan2.1 text encoder (umT5-XXL)', 'umT5'],
  org: ['google'],
  date: reported('2025-03-26', src('wan2025wan', '§3.1')),
  family: 'llm',
  summary: 'Multilingual T5-XXL text encoder used to condition Wan2.1 video diffusion models on text instructions.',
  parents: [{ parent: 't5-xxl', relation: 'variant', sources: [src('wan2025wan', '§3.1')] }],
  links: { paper: 'https://arxiv.org/abs/2503.20314' },
  lastVerified: '2026-11-28',
})
