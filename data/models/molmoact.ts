import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('lee2025molmoact', locator)

export default defineModel({
  id: 'molmoact',
  name: 'MolmoAct',
  aliases: ['MolmoAct-7B'],
  org: ['allenai'],
  date: reported('2025-08-11', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Molmo-7B', ref: 'molmo-7b' }, P('§3')),
  },
  summary: 'Action reasoning model built on Molmo-7B that predicts depth-aware tokens and 2D spatial trajectory traces before acting.',
  links: { paper: 'https://arxiv.org/abs/2508.07917' },
  lastVerified: '2026-11-28',
})
