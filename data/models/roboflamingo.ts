import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('li2023roboflamingo', locator)

export default defineModel({
  id: 'roboflamingo',
  name: 'RoboFlamingo',
  aliases: ['Robo-Flamingo'],
  org: ['bytedance'],
  date: reported('2023-11-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'OpenFlamingo', ref: 'openflamingo' }, P('§3')),
  },
  summary: 'Adapts open-source OpenFlamingo vision-language models into robot manipulation policies via a lightweight recurrent policy head.',
  lineage: [{ parent: 'rt-2', relation: 'inspired-by', delta: 'Demonstrates open-source VLM-to-action adaptation without proprietary PaLI-X weights.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2311.01378' },
  lastVerified: '2026-11-28',
})
