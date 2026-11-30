import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'qwen3-vl-4b',
  name: 'Qwen3-VL-4B',
  aliases: ['Qwen3-VL-4B-Instruct', 'Qwen3-VL'],
  org: ['alibaba'],
  date: reported('2025-11-26', src('qwen2025qwen3vl', 'arXiv v1')),
  family: 'vlm',
  params: reported(4_000_000_000, src('qwen2025qwen3vl', '§2'), { asReported: '4B' }),
  summary: 'Third-generation 4B vision-language model with long-context multimodal reasoning, used in Xiaomi-Robotics-0.',
  parents: [
    { parent: 'qwen2-5-vl-7b', relation: 'successor', sources: [src('qwen2025qwen3vl', '§1')] },
    { parent: 'qwen3-1-7b', relation: 'built-on', sources: [src('qwen2025qwen3vl', '§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2511.21631',
    video: {
      url: "https://www.youtube.com/watch?v=IKkumI9ZqUQ",
      title: "Qwen3-VL Technical Report (Nov 2025)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
