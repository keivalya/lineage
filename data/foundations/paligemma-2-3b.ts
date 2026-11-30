import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'paligemma-2-3b',
  name: 'PaliGemma 2 3B',
  aliases: ['PaliGemma 2', 'PaLiGemma2'],
  org: ['google-deepmind'],
  date: reported('2024-12-04', src('steiner2024paligemma2', 'arXiv v1')),
  family: 'vlm',
  params: reported(3_000_000_000, src('steiner2024paligemma2', '§2'), { asReported: '3B' }),
  summary: 'Updated PaliGemma VLM pairing SigLIP-So400M with Gemma 2 language models for transfer learning.',
  parents: [
    { parent: 'paligemma-3b', relation: 'successor', sources: [src('steiner2024paligemma2', '§1')] },
    { parent: 'gemma-2-2b', relation: 'component', sources: [src('steiner2024paligemma2', '§2')] },
    { parent: 'siglip-so400m', relation: 'component', sources: [src('steiner2024paligemma2', '§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2412.03555',
    video: {
      url: "https://www.youtube.com/watch?v=S2C5rZ9WG-U",
      title: "PaliGemma – Making Gemma 2 see by adding a vision encoder",
      channel: "Google for Developers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
