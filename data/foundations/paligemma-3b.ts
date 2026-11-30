import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'paligemma-3b',
  name: 'PaliGemma 3B',
  aliases: ['PaliGemma', 'PaliGemma-3B'],
  org: ['google-deepmind'],
  date: reported('2024-07-10', src('beyer2024paligemma', 'arXiv v1')),
  family: 'vlm',
  params: reported(3_000_000_000, src('beyer2024paligemma', '§2'), { asReported: '3B' }),
  summary: 'Open 3B vision-language model combining a SigLIP-So400M vision encoder with a Gemma 2B language decoder.',
  parents: [
    { parent: 'gemma-2b', relation: 'component', sources: [src('beyer2024paligemma', '§2')] },
    { parent: 'siglip-so400m', relation: 'component', sources: [src('beyer2024paligemma', '§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2407.07726',
    video: {
      url: "https://www.youtube.com/watch?v=R0Jw9Hfb1Lo",
      title: "#214 PaliGemma: A versatile 3B VLM for transfer",
      channel: "Data Science Gems",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
