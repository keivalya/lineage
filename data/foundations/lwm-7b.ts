import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'lwm-7b',
  name: 'LWM-7B',
  aliases: ['LWM-Chat-1M', 'Large World Model'],
  org: ['uc-berkeley'],
  date: reported('2024-02-13', src('liu2024lwm', 'arXiv v1')),
  family: 'unified-multimodal',
  params: reported(7_000_000_000, src('liu2024lwm', 'Section 3'), { asReported: '7B' }),
  summary: 'Long-context 7B multimodal autoregressive model built on Llama 2 and VQGAN tokens, serving as the VLM backbone of LAPA.',
  parents: [
    { parent: 'llama-2-7b', relation: 'built-on', sources: [src('liu2024lwm', 'Section 3: Model Architecture')] },
    { parent: 'vqgan', relation: 'component', sources: [src('liu2024lwm', 'Section 3: Model Architecture')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2402.08268',
    video: {
      url: "https://www.youtube.com/watch?v=tCgX48cvuw4",
      title: "L8 Large Language Models (LLMs) --- Guest Instructor Hao Liu",
      channel: "Pieter Abbeel",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
