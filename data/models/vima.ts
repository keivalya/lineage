import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('jiang2022vima', locator)

export default defineModel({
  id: 'vima',
  name: 'VIMA',
  aliases: ['VIMA-200M'],
  org: ['nvidia', 'stanford'],
  date: reported('2022-10-06', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'T5-Base', ref: 't5-base' }, P('§3.2')),
  },
  summary: 'Multimodal-prompted robot manipulation transformer conditioning visuomotor policies on interleaved text and image prompts.',
  links: { paper: 'https://arxiv.org/abs/2210.03094' },
  lastVerified: '2026-11-28',
})
