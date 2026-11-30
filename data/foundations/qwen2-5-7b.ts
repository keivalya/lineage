import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'qwen2-5-7b',
  name: 'Qwen2.5',
  aliases: ['Qwen2.5-7B', 'Qwen2.5-3B'],
  org: ['alibaba'],
  date: reported('2024-09-19', src('qwen2024qwen25', '§1')),
  family: 'llm',
  params: reported(7_000_000_000, src('qwen2024qwen25', '§2'), { asReported: '7B' }),
  summary: 'Open-weights multilingual language model series serving as the text backbone for Qwen2.5-VL and MolmoAct-7B-D.',
  parents: [{ parent: 'qwen2-7b', relation: 'successor', sources: [src('qwen2024qwen25', '§1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2412.15115',
    video: {
      url: "https://www.youtube.com/watch?v=5PWFrR4-Ru4",
      title: "Code Switching with Justin Junyang Lin, Alibaba Qwen Project",
      channel: "Emergent Behavior: What's Happening in AI?",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
