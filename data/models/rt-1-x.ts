import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('oneill2023open', locator)

export default defineModel({
  id: 'rt-1-x',
  name: 'RT-1-X',
  aliases: ['RT1-X', 'RT-1X'],
  org: ['google-deepmind', 'open-x-embodiment-collaboration'],
  date: reported('2023-10-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§IV')),
    backbone: reported({ family: 'vision-encoder', name: 'EfficientNet-B3 + FiLM' }, P('§IV')),
  },
  summary: '35M-parameter RT-1 architecture trained on the multi-robot Open X-Embodiment dataset for cross-embodiment transfer.',
  delta: 'Replaces single-robot RT-1 data with the multi-embodiment Open X-Embodiment mixture.',
  lineage: [{ parent: 'rt-1', relation: 'variant', delta: 'Trains the RT-1 architecture on the multi-embodiment Open X-Embodiment dataset.', sources: [P('§IV')] }],
  links: { paper: 'https://arxiv.org/abs/2310.08864' },
  lastVerified: '2026-11-28',
})
