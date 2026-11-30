import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'openflamingo',
  name: 'OpenFlamingo',
  aliases: ['OpenFlamingo-3B', 'OpenFlamingo-9B'],
  org: ['allenai'],
  date: reported('2023-08-02', src('awadalla2023openflamingo', 'arXiv v1')),
  family: 'vlm',
  summary: 'Open autoregressive vision-language model pairing CLIP visual features with cross-attention into an LLM, used by RoboFlamingo.',
  parents: [{ parent: 'clip-vit', relation: 'component', sources: [src('awadalla2023openflamingo', '§2')] }],
  links: {
    paper: 'https://arxiv.org/abs/2308.01390',
  },
  lastVerified: '2026-11-28',
})
