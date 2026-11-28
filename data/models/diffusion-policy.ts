import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('chi2023diffusionpolicy', locator)

export default defineModel({
  id: 'diffusion-policy',
  name: 'Diffusion Policy',
  aliases: ['DP', 'Action Diffusion Policy'],
  org: ['toyota-research-institute', 'mit'],
  date: reported('2023-03-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'CLIP ViT', ref: 'clip-vit' }, P('§3')),
  },
  summary: 'Represents visuomotor policies as conditional denoising diffusion processes over continuous action chunks for multimodal contact-rich tasks.',
  links: { paper: 'https://arxiv.org/abs/2303.04137' },
  lastVerified: '2026-11-28',
})
