import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'eagle-2-5',
  name: 'NVIDIA Eagle-2.5 VLM',
  aliases: ['Eagle-2.5', 'Eagle 2.5'],
  org: ['nvidia'],
  date: reported('2025-05-01', src('li2025eagle2', 'arXiv v1')),
  family: 'vlm',
  summary: 'Updated NVIDIA Eagle vision-language backbone with improved spatial grounding used in GR00T N1.5.',
  parents: [{ parent: 'eagle-2', relation: 'successor', sources: [src('li2025eagle2', 'arXiv v1')] }],
  links: { paper: 'https://arxiv.org/abs/2501.14818' },
  lastVerified: '2026-11-28',
})
