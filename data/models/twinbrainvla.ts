import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('yu2026twinbrainvla', locator)

export default defineModel({
  id: 'twinbrainvla',
  name: 'TwinBrainVLA',
  aliases: ['TwinBrain-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2026-01-20', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§3')),
  },
  summary: 'Asymmetric dual-VLM architecture pairing a frozen generalist VLM with a trainable embodied specialist VLM and a flow-matching DiT.',
  lineage: [{ parent: 'pi0', relation: 'inspired-by', delta: 'Preserves generalist VLM semantics via a frozen twin branch alongside a flow-matching expert.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2601.14133' },
  lastVerified: '2026-11-28',
})
