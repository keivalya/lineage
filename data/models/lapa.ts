import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('ye2024lapa', locator)

export default defineModel({
  id: 'lapa',
  name: 'LAPA',
  aliases: ['Latent Action Pretraining'],
  org: ['uc-berkeley', 'microsoft'],
  date: reported('2024-10-15', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'latent-action', also: ['vla'] },
    actionRep: reported({ primary: 'latent-actions', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'Llama 2 7B', ref: 'llama-2-7b' }, P('§3.2')),
  },
  summary: 'Unsupervised latent action pretraining from internet human videos using a VQ-VAE latent action tokenizer and a Llama 2 backbone.',
  lineage: [{ parent: 'openvla', relation: 'inspired-by', delta: 'Pretrains VLA policies on unlabeled human videos via discrete latent actions.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2410.11758' },
  lastVerified: '2026-11-28',
})
