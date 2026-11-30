import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'prismatic-7b',
  name: 'Prismatic-7B',
  aliases: ['Prismatic-7B (DINOv2 + SigLIP, Llama 2 7B)', 'Prismatic 7B'],
  org: ['stanford', 'toyota-research-institute'],
  date: reported('2024-02-12', src('karamcheti2024prismatic', 'arXiv v1')),
  family: 'vlm',
  params: reported(7_500_000_000, src('karamcheti2024prismatic', '§4'), { asReported: '7.5B' }),
  summary: 'Open vision-language model fusing DINOv2 and SigLIP visual features into a Llama 2 7B language backbone.',
  parents: [
    { parent: 'llama-2-7b', relation: 'component', sources: [src('karamcheti2024prismatic', '§3')] },
    { parent: 'siglip-so400m', relation: 'component', sources: [src('karamcheti2024prismatic', '§4.1')] },
    { parent: 'dinov2-vit-l', relation: 'component', sources: [src('karamcheti2024prismatic', '§4.1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2402.07865',
    video: {
      url: "https://www.youtube.com/watch?v=kZuQdwpkiO8",
      title: "Prismatic VLMs: Investigating the Design Space of Visually-Conditioned Language Models (Korean)",
      channel: "UVLL : UNIST Vision&Learning Lab",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
