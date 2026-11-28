import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('wu2023gr1', locator)

export default defineModel({
  id: 'gr-1',
  name: 'GR-1',
  aliases: ['ByteDance GR-1'],
  org: ['bytedance'],
  date: reported('2023-12-20', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'MAE ViT', ref: 'mae-vit' }, P('§3.1')),
  },
  summary: 'GPT-style transformer pretrained on large-scale video prediction and fine-tuned to predict future frames and robot actions.',
  links: { paper: 'https://arxiv.org/abs/2312.13139' },
  lastVerified: '2026-11-28',
})
