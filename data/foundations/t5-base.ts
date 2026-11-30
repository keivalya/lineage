import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 't5-base',
  name: 'T5-Base',
  aliases: ['t5-base', 'T5 Base'],
  org: ['google'],
  date: reported('2019-10-23', src('raffel2020t5', 'arXiv v1')),
  family: 'llm',
  params: reported(220_000_000, src('raffel2020t5', '§3.2'), { asReported: '220M' }),
  summary: 'Encoder-decoder text transformer commonly used as a frozen language encoder in early generalist robot policies.',
  parents: [
    { parent: "transformer-2017", relation: "built-on", sources: [src("raffel2020t5", "Section 2.1: Model")] },
    { parent: "bert", relation: "inspired-by", sources: [src("raffel2020t5", "Section 3.3.2: Simplifying the BERT Objective")] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/1910.10683',
    video: {
      url: "https://www.youtube.com/watch?v=eKqWC577WlI",
      title: "Colin Raffel: Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer",
      channel: "Ai2",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
