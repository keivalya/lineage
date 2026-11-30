import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'qwen3-1-7b',
  name: 'Qwen3-1.7B',
  aliases: ['Qwen3', 'Qwen3 1.7B'],
  org: ['alibaba'],
  date: reported('2025-05-14', src('qwen2025qwen3', 'arXiv v1')),
  family: 'llm',
  params: reported(1_700_000_000, src('qwen2025qwen3', '§2'), { asReported: '1.7B' }),
  summary: 'Third-generation Qwen language model with thinking and non-thinking modes, used as the LLM core in DM0 and Qwen3-VL.',
  parents: [{ parent: 'qwen2-5-7b', relation: 'successor', sources: [src('qwen2025qwen3', '§1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2505.09388',
    video: {
      url: "https://www.youtube.com/watch?v=y7qGprw0Ybs",
      title: "QWEN: The Future of Multi-Modal AI",
      channel: "Alibaba Group",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
