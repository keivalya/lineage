import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'gemini-2-5',
  name: 'Gemini 2.5',
  aliases: ['Gemini 2.5 Pro', 'Gemini 2.5 Flash'],
  org: ['google-deepmind'],
  date: reported('2025-03-25', src('gdm2025gemini2', 'Overview')),
  family: 'unified-multimodal',
  summary: 'Thinking-capable Gemini multimodal foundation model series.',
  parents: [{ parent: 'gemini-2-0', relation: 'successor', sources: [src('gdm2025gemini2', 'Overview')] }],
  links: {
    project: 'https://deepmind.google/models/gemini/',
    video: {
      url: "https://www.youtube.com/watch?v=KXiLPnZdcZI",
      title: "Launching Gemini 2.5",
      channel: "Google for Developers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
