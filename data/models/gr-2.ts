import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('cheang2024gr2', locator)

export default defineModel({
  id: 'gr-2',
  name: 'GR-2',
  aliases: ['ByteDance GR-2'],
  org: ['bytedance'],
  date: reported('2024-10-08', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'MAE ViT', ref: 'mae-vit' }, P('§3.1')),
  },
  summary: 'Generative video-language-action model pretrained on 38M internet video clips before joint video and action trajectory fine-tuning.',
  delta: 'Scales GR-1 video pretraining to 38M web video clips and adds multi-task action trajectory generation.',
  lineage: [{ parent: 'gr-1', relation: 'successor', delta: 'Scales video pretraining to 38M internet video clips for multi-task manipulation.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2410.06158' },
  lastVerified: '2026-11-28',
})
