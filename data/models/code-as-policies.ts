import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liang2022cap', locator, quote)
const C = (locator: string, quote?: string) => src('google2022capcode', locator, quote)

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
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: na({
      sources: [P('§III-A', 'use OpenAI Codex code-davinci-002 with temperature 0'), P('§IV-A', 'Sizes of Codex models are not public')],
      note: 'No trainable model of its own: OpenAI Codex code-davinci-002, whose size is not public, writes the policy code (§III-A).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2209.07753',
    code: 'https://github.com/google-research/google-research/tree/master/code_as_policies',
    license: reported('Apache-2.0', C('LICENSE')),
    video: {
      url: "https://www.youtube.com/watch?v=MPOaoATMSpw",
      title: "Can Robots Write Their Own Code ? Google Research Code as Policies",
      channel: "AI WITH Rithesh",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
