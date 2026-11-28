import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('kim2025openvlaoft', locator)

export default defineModel({
  id: 'openvla-oft',
  name: 'OpenVLA-OFT',
  aliases: ['OpenVLA OFT'],
  org: ['stanford'],
  date: reported('2025-02-27', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Optimized fine-tuning recipe on OpenVLA adding parallel decoding, action chunking, proprioception, and L1 continuous regression.',
  delta: 'Replaces autoregressive discrete token decoding in OpenVLA with parallel continuous action-chunk regression.',
  lineage: [{ parent: 'openvla', relation: 'built-on', delta: 'Replaces autoregressive action bins with parallel decoding and continuous L1 action chunks.', sources: [P('§3')] }],
  links: { paper: 'https://arxiv.org/abs/2502.19645' },
  lastVerified: '2026-11-28',
})
