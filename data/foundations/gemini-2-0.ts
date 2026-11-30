import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'gemini-2-0',
  name: 'Gemini 2.0',
  aliases: ['Gemini 2.0 Flash', 'Gemini 2'],
  org: ['google-deepmind'],
  date: reported('2025-02-05', src('gdm2025gemini2', 'Overview')),
  family: 'unified-multimodal',
  summary: 'Google DeepMind multimodal foundation model serving as the base for Gemini Robotics and Gemini Robotics-ER.',
  links: {
    project: 'https://deepmind.google/models/gemini/',
    video: {
      url: "https://www.youtube.com/watch?v=4YS02WZw29g",
      title: "Introduction to Google DeepMind's Models: Gemini 2.0, Imagen 3, and Veo",
      channel: "AI Council",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
