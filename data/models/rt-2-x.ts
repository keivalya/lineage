import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('oneill2023open', locator)

export default defineModel({
  id: 'rt-2-x',
  name: 'RT-2-X',
  aliases: ['RT2-X', 'RT-2X'],
  org: ['google-deepmind', 'open-x-embodiment-collaboration'],
  date: reported('2023-10-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§IV')),
    backbone: reported({ family: 'vlm', name: 'PaLI-X 55B', ref: 'pali-x-55b' }, P('§IV')),
  },
  summary: '55B-parameter RT-2-PaLI-X variant co-fine-tuned on Open X-Embodiment data for emergent cross-embodiment skills.',
  delta: 'Scales RT-2 robot co-fine-tuning from single-robot data to the multi-embodiment Open X-Embodiment corpus.',
  lineage: [{ parent: 'rt-2', relation: 'variant', delta: 'Co-fine-tunes RT-2-PaLI-X on the multi-robot Open X-Embodiment dataset.', sources: [P('§IV')] }],
  links: { paper: 'https://arxiv.org/abs/2310.08864' },
  lastVerified: '2026-11-28',
})
