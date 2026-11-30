import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'eagle-2',
  name: 'NVIDIA Eagle-2 VLM',
  aliases: ['Eagle-2', 'Eagle 2'],
  org: ['nvidia'],
  date: reported('2025-01-20', src('li2025eagle2', 'arXiv v1')),
  family: 'vlm',
  params: reported(1_340_000_000, src('nvidia2025isaacgr00t', '§2.1'), { asReported: '1.34B' }),
  summary: 'Compact NVIDIA vision-language model pairing SigLIP-2 with SmolLM2 as the System 2 backbone of GR00T N1.',
  parents: [
    { parent: 'smollm2', relation: 'component', sources: [src('nvidia2025isaacgr00t', '§2.1')] },
    { parent: 'siglip-2', relation: 'component', sources: [src('nvidia2025isaacgr00t', '§2.1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2501.14818',
  },
  lastVerified: '2026-11-28',
})
