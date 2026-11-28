import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('liu2024rdt1b', locator)

export default defineModel({
  id: 'rdt-1b',
  name: 'RDT-1B',
  aliases: ['RDT 1B', 'Robotics Diffusion Transformer'],
  org: ['tsinghua'],
  date: reported('2024-10-10', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'T5-XXL', ref: 't5-xxl' }, P('§3.2')),
  },
  summary: '1.2B-parameter diffusion transformer pretrained on 46 multi-robot datasets in a unified action space for bimanual manipulation.',
  lineage: [{ parent: 'diffusion-policy', relation: 'inspired-by', delta: 'Scales visuomotor action diffusion to a 1.2B multi-robot DiT.', sources: [P('§2')] }],
  links: { paper: 'https://arxiv.org/abs/2410.07864' },
  lastVerified: '2026-11-28',
})
