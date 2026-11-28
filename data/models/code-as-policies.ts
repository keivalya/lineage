import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('liang2022cap', locator)

export default defineModel({
  id: 'code-as-policies',
  name: 'Code as Policies',
  aliases: ['CaP'],
  org: ['google'],
  date: reported('2022-09-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
  },
  summary: 'Robot-use agent harness prompting LLMs to synthesize executable Python policy code composing perception and control primitives.',
  lineage: [{ parent: 'saycan', relation: 'inspired-by', delta: 'Replaces fixed skill-probability scoring with executable Python program synthesis.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2209.07753' },
  lastVerified: '2026-11-28',
})
