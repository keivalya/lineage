import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'qwen2-5-vl-3b',
  name: 'Qwen2.5-VL-3B',
  aliases: ['Qwen2.5-VL-3B-Instruct'],
  org: ['alibaba'],
  date: reported('2025-02-19', src('bai2025qwen25vl', 'arXiv v1')),
  family: 'vlm',
  params: reported(3_000_000_000, src('bai2025qwen25vl', '§2'), { asReported: '3B' }),
  summary: '3B dynamic-resolution vision-language model used as the VLM backbone in ByteDance GR-3 and GR-RL.',
  parents: [{ parent: 'qwen2-5-7b', relation: 'built-on', sources: [src('bai2025qwen25vl', '§2')] }],
  links: {
    paper: 'https://arxiv.org/abs/2502.13923',
    video: {
      url: "https://www.youtube.com/watch?v=bMU_dPPGBoI",
      title: "Qwen 2.5-VL Tutorial - OpenCV Live 182",
      channel: "OpenCV",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
