import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('goyal2023rvt', locator, quote)

export default defineModel({
  id: 'rvt',
  name: 'RVT',
  aliases: ['Robotic View Transformer'],
  org: ['nvidia'],
  date: reported('2023-06-26', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'CLIP ViT', ref: 'clip-vit' }, P('§3.2')),
  },
  summary: 'Multi-view Transformer that re-renders 3D point clouds into orthographic virtual views for fast, accurate 6-DoF language-conditioned manipulation.',
  lineage: [
    { parent: 'peract', relation: 'successor', delta: 'Replaces expensive 3D voxel grids with multi-view virtual image re-rendering and cross-view attention.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2306.14896',
    video: {
      url: "https://www.youtube.com/watch?v=E_vOQsXWA30",
      title: "Ankit Goyal: View Transformers for 3D Manipulation in Robotics",
      channel: "Montreal Robotics",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
