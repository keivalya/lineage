import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 't5-xxl',
  name: 'T5-XXL',
  aliases: ['T5-v1.1-XXL', 'T5-11B'],
  org: ['google'],
  date: reported('2019-10-23', src('raffel2020t5', 'arXiv v1')),
  family: 'llm',
  params: reported(11_000_000_000, src('raffel2020t5', '§3.2'), { asReported: '11B' }),
  summary: '11B-parameter T5 encoder-decoder transformer used as a high-capacity text encoder for diffusion policies.',
  parents: [{ parent: 't5-base', relation: 'variant', sources: [src('raffel2020t5', '§3.2')] }],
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
