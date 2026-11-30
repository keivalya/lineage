import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'gemma-3-4b',
  name: 'Gemma 3 4B',
  aliases: ['Gemma3-4B', 'Gemma 3'],
  org: ['google-deepmind'],
  date: reported('2025-03-25', src('gemmateam2025gemma3', 'arXiv v1')),
  family: 'vlm',
  params: reported(4_000_000_000, src('gemmateam2025gemma3', 'Table 1'), { asReported: '4B' }),
  summary: 'Natively multimodal 4B Gemma 3 model integrating a SigLIP vision encoder with 128K context.',
  parents: [
    { parent: 'gemma-2-2b', relation: 'successor', sources: [src('gemmateam2025gemma3', '§1')] },
    { parent: 'siglip-so400m', relation: 'component', sources: [src('gemmateam2025gemma3', '§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2503.19786',
    video: {
      url: "https://www.youtube.com/watch?v=Qwfsj-oM_CE",
      title: "Gemma 3 architecture and design",
      channel: "Google for Developers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
