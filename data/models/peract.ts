import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('shridhar2022peract', locator, quote)

export default defineModel({
  id: 'peract',
  name: 'PerAct',
  aliases: ['Perceiver-Actor'],
  org: ['university-of-washington', 'nvidia'],
  date: reported('2022-09-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'CLIP ViT', ref: 'clip-vit' }, P('§3.2')),
  },
  summary: 'Language-conditioned PerceiverIO Transformer operating on 3D voxel grids to predict 6-DoF keyframe actions across multi-task manipulation benchmarks.',
  lineage: [
    { parent: 'cliport', relation: 'successor', delta: 'Lifts language-conditioned manipulation from 2D top-down images to 3D voxelized scenes with PerceiverIO.', sources: [P('§1–2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2209.05451',
    video: {
      url: "https://www.youtube.com/watch?v=TB0g52N-3_Y",
      title: "Perceiver-Actor: A Multi-Task Transformer for Robotic Manipulation (CoRL 2022)",
      channel: "mohito1905",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
