import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('liu2026rdt2', locator)

export default defineModel({
  id: 'rdt2-fm',
  name: 'RDT2-FM',
  aliases: ['RDT2 FM', 'RDT2 Flow Matching'],
  org: ['tsinghua'],
  date: reported('2026-02-03', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-7B', ref: 'qwen2-5-vl-7b' }, P('§3')),
  },
  summary: 'Flow-matching RDT2 variant pairing Qwen2.5-VL-7B KV states with a ~400M continuous action expert.',
  delta: 'Replaces residual VQ action tokens in RDT2-VQ with a continuous flow-matching action expert.',
  lineage: [{ parent: 'rdt2-vq', relation: 'variant', delta: 'Swaps residual VQ action tokens for a continuous flow-matching action expert.', sources: [P('§3')] }],
  links: { paper: 'https://arxiv.org/abs/2602.03310' },
  lastVerified: '2026-11-28',
})
