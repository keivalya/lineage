import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ke2024diffuseractor', locator, quote)

export default defineModel({
  id: '3d-diffuser-actor',
  name: '3D Diffuser Actor',
  aliases: [],
  org: ['cmu'],
  date: reported('2024-02-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'CLIP ViT', ref: 'clip-vit' }, P('§3.2')),
  },
  summary: 'Combines 3D scene representations with relative-attention diffusion transformers to denoise 6-DoF end-effector trajectories.',
  lineage: [
    { parent: 'diffusion-policy', relation: 'built-on', delta: 'Lifts visuomotor action diffusion from 2D image observations to tokenized 3D scene representations.', sources: [P('§1–3')] },
    { parent: 'ddpm', relation: 'built-on', delta: 'Denoises 3D translation and rotation trajectories with a conditional DDPM objective.', sources: [P('§3.3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2402.10885',
  },
  lastVerified: '2026-11-28',
})
