import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('liu2026rdt2', locator)

export default defineModel({
  id: 'rdt2-vq',
  name: 'RDT2-VQ',
  aliases: ['RDT2 VQ', 'RDT2'],
  org: ['tsinghua'],
  date: reported('2026-02-03', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'vq-tokens', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-7B', ref: 'qwen2-5-vl-7b' }, P('§3')),
  },
  summary: 'Qwen2.5-VL-7B VLA trained on 10,000+ hours of UMI data using residual vector-quantized action tokens for cross-embodiment transfer.',
  delta: 'Replaces the T5+SigLIP diffusion transformer of RDT-1B with a Qwen2.5-VL-7B backbone trained on UMI demonstrations.',
  lineage: [{ parent: 'rdt-1b', relation: 'successor', delta: 'Moves from T5+SigLIP diffusion to Qwen2.5-VL-7B with UMI scaling.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2602.03310' },
  lastVerified: '2026-11-28',
})
