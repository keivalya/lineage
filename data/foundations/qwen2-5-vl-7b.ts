import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'qwen2-5-vl-7b',
  name: 'Qwen2.5-VL-7B',
  aliases: ['Qwen2.5-VL-7B-Instruct', 'Qwen2.5-VL'],
  org: ['alibaba'],
  date: reported('2025-02-19', src('bai2025qwen25vl', 'arXiv v1')),
  family: 'vlm',
  params: reported(7_000_000_000, src('bai2025qwen25vl', '§2'), { asReported: '7B' }),
  summary: '7B dynamic-resolution vision-language model serving as the backbone for RDT2 variants.',
  parents: [{ parent: 'qwen2-5-7b', relation: 'component', sources: [src('bai2025qwen25vl', '§2')] }],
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
