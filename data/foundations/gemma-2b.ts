import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'gemma-2b',
  name: 'Gemma 2B',
  aliases: ['Gemma-2B', 'Gemma 1 2B'],
  org: ['google-deepmind'],
  date: reported('2024-03-13', src('gemmateam2024gemma', 'arXiv v1')),
  family: 'llm',
  params: reported(2_000_000_000, src('gemmateam2024gemma', 'Table 1'), { asReported: '2B' }),
  summary: 'Open-weights 2B decoder-only language model used inside PaliGemma 3B and the pi0 model family.',
  links: {
    paper: 'https://arxiv.org/abs/2403.08295',
    video: {
      url: "https://www.youtube.com/watch?v=c7b4VZBaiDM",
      title: "Google DeepMind's Gemma Models: Making Open Language Models at a Practical Size",
      channel: "BuzzRobot",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
