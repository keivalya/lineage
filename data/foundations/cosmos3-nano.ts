import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'cosmos3-nano',
  name: 'Cosmos3-Nano',
  aliases: ['Cosmos 3 Nano', 'Cosmos3 Nano', 'Cosmos 3'],
  org: ['nvidia'],
  date: reported('2026-06-01', src('nvidia2026cosmos3', 'arXiv v1')),
  family: 'unified-multimodal',
  params: reported(16_000_000_000, src('nvidia2026cosmos3', '§2.5', 'Nano is a 16B-parameter model built upon a dense 8B-parameter transformer'), {
    asReported: '16B',
  }),
  summary: 'Omnimodal mixture-of-transformers world model that reads and generates text, images, video, audio and actions; base of the Cosmos3-Nano DROID policy.',
  links: {
    paper: 'https://arxiv.org/abs/2606.02800',
    weights: 'https://huggingface.co/nvidia/Cosmos3-Nano',
    video: {
      url: "https://www.youtube.com/watch?v=hKytn3m-rbQ",
      title: "World Models: The Frontier of Physical AI | Physical AI Day at SIGGRAPH 2026",
      channel: "NVIDIA Omniverse",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
