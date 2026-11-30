import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'ul2-32b',
  name: 'UL2 32B',
  aliases: ['UL2-style encoder-decoder 32B', 'UL2-32B'],
  org: ['google'],
  date: reported('2023-05-29', src('chen2023palix', '§2')),
  family: 'llm',
  params: reported(32_000_000_000, src('chen2023palix', '§2'), { asReported: '32B' }),
  summary: '32B-parameter encoder-decoder language model serving as the language backbone of PaLI-X 55B.',
  links: {
    paper: 'https://arxiv.org/abs/2305.18565',
    video: {
      url: "https://www.youtube.com/watch?v=WlmqAJe9hss",
      title: "Google UL2 and Flan UL2",
      channel: "Data Science Gems",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
