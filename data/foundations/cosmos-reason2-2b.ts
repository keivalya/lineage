import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'cosmos-reason2-2b',
  name: 'Cosmos-Reason2-2B',
  aliases: ['Cosmos-Reason2', 'Cosmos Reason 2'],
  org: ['nvidia'],
  date: reported('2026-01-01', src('nvidia2025cosmosreason', 'arXiv v1')),
  family: 'vlm',
  params: reported(2_000_000_000, src('nvidia2025cosmosreason', '§2'), { asReported: '2B' }),
  summary: 'Second-generation 2B Cosmos physical reasoning VLM serving as System 2 in GR00T N1.7.',
  parents: [{ parent: 'cosmos-reason-2b', relation: 'successor', sources: [src('nvidia2025cosmosreason', '§1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2503.15558',
    video: {
      url: "https://www.youtube.com/watch?v=TTLX1bJhae4",
      title: "NVIDIA Cosmos Reason 2 Explained: The New Brain for Physical AI",
      channel: "Foundation Models For Robotics",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
