import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('hu2024vpp', locator)

export default defineModel({
  id: 'vpp',
  name: 'VPP',
  aliases: ['Video Prediction Policy'],
  org: ['tsinghua', 'uc-berkeley'],
  date: reported('2024-12-19', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Stable Video Diffusion' }, P('§3.1')),
  },
  summary: 'Uses intermediate predictive visual representations from a video diffusion model to condition a generalist diffusion action policy.',
  lineage: [
    { parent: 'unipi', relation: 'inspired-by', delta: 'Conditions actions directly on video-model latent features rather than pixel rollouts.', sources: [P('§2')] },
    { parent: 'diffusion-policy', relation: 'inspired-by', delta: 'Uses a diffusion policy decoder conditioned on predictive video features.', sources: [P('§3.2')] },
  ],
  links: { paper: 'https://arxiv.org/abs/2412.14803' },
  lastVerified: '2026-11-28',
})
