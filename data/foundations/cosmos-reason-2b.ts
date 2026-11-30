import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'cosmos-reason-2b',
  name: 'Cosmos-Reason-2B',
  aliases: ['Cosmos-Reason', 'Cosmos-Reason1'],
  org: ['nvidia'],
  date: reported('2025-03-19', src('nvidia2025cosmosreason', 'arXiv v1')),
  family: 'vlm',
  params: reported(2_000_000_000, src('nvidia2025cosmosreason', '§2'), { asReported: '2B' }),
  summary: 'Physical AI vision-language reasoning model trained for embodied spatial-temporal understanding in GR00T N1.6.',
  links: {
    paper: 'https://arxiv.org/abs/2503.15558',
    video: {
      url: "https://www.youtube.com/watch?v=Eu25r-yisPc",
      title: "Cosmos-Reason1: From Physical AI Common Sense to Embodied Decisions",
      channel: "Deep Imagination NVIDIA",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
