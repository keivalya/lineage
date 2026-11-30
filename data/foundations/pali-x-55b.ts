import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'pali-x-55b',
  name: 'PaLI-X 55B',
  aliases: ['PaLI-X', 'PaLI-X-55B'],
  org: ['google'],
  date: reported('2023-05-29', src('chen2023palix', 'arXiv v1')),
  family: 'vlm',
  params: reported(55_000_000_000, src('chen2023palix', '§2'), { asReported: '55B' }),
  summary: '55B-parameter multilingual vision-language model pairing ViT-22B with a 32B UL2 encoder-decoder language model.',
  parents: [{ parent: 'ul2-32b', relation: 'component', sources: [src('chen2023palix', '§2')] }],
  links: {
    paper: 'https://arxiv.org/abs/2305.18565',
    video: {
      url: "https://www.youtube.com/watch?v=wP0T1nbW9-w",
      title: "PaLI-X: Vision+Language by Google",
      channel: "hu-po",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
