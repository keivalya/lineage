import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'cosmos3-edge',
  name: 'Cosmos3-Edge',
  aliases: ['Cosmos 3 Edge', 'Cosmos3 Edge 4B', 'Cosmos 3 Edge 4B'],
  org: ['nvidia'],
  date: reported('2026-06-01', src('nvidia2026cosmos3', 'arXiv v1')),
  family: 'unified-multimodal',
  params: reported(4_000_000_000, src('sidorov2026greenwam', '§3.1', 'initialize GreenWAM from the released Cosmos 3 Edge 4B checkpoint'), {
    asReported: '4B',
  }),
  summary: 'Compact 4B edge variant of NVIDIA Cosmos 3 coupling a reasoner and generator with a causal video VAE for physical AI.',
  parents: [
    { parent: 'cosmos3-nano', relation: 'variant', sources: [src('nvidia2026cosmos3', 'arXiv v1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2606.02800',
  },
  lastVerified: '2026-12-12',
})
