import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('goyal2024rvt2', locator, quote)

export default defineModel({
  id: 'rvt-2',
  name: 'RVT-2',
  aliases: ['Robotic View Transformer 2'],
  org: ['nvidia'],
  date: reported('2024-06-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'CLIP ViT', ref: 'clip-vit' }, P('§3')),
  },
  summary: 'Coarse-to-fine multi-view 3D manipulation Transformer that zooms into the predicted region of interest for high-precision 6-DoF tasks.',
  lineage: [
    { parent: 'rvt', relation: 'successor', delta: 'Adds a two-stage coarse-to-fine zoom-in virtual view renderer and streamlined architecture.', sources: [P('§1, §3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2406.08545',
    video: {
      url: "https://www.youtube.com/watch?v=E_vOQsXWA30",
      title: "Ankit Goyal: View Transformers for 3D Manipulation in Robotics",
      channel: "Montreal Robotics",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
