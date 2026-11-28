import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2024grmg', locator, quote)

export default defineModel({
  id: 'gr-mg',
  name: 'GR-MG',
  aliases: [],
  org: ['bytedance', 'casia'],
  date: reported('2024-08-26', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'MAE ViT', ref: 'mae-vit' }, P('§3')),
    wamPattern: reported([{ pattern: 'video-plan-idm' }], P('§3')),
  },
  summary: 'Multi-modal goal-conditioned policy pairing a diffusion goal-image generator with a GR-1-style policy to leverage partially annotated robot data.',
  lineage: [
    { parent: 'gr-1', relation: 'built-on', delta: 'Conditions a GR-1-style visuomotor transformer on diffusion-generated goal images and language.', sources: [P('§1, §3')] },
    { parent: 'latent-diffusion', relation: 'built-on', delta: 'Uses an image-editing diffusion model to synthesize visual goal images from language.', sources: [P('§3.1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2408.14368',
  },
  lastVerified: '2026-11-28',
})
