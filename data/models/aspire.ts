import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('lu2026aspire', locator, quote)

export default defineModel({
  id: 'aspire',
  name: 'ASPIRE',
  aliases: [],
  org: ['nvidia', 'uc-berkeley', 'cmu'],
  date: reported('2026-06-30', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Frontier coding agent' }, P('§3')),
    control: reported('hierarchical-language', P('§3')),
    reasoning: reported(['embodied-cot'], P('§3')),
  },
  summary: 'Agentic skill-discovery harness where coding agents iteratively explore, debug, and compose reusable manipulation skill libraries across simulation benchmarks.',
  lineage: [
    { parent: 'code-as-policies', relation: 'inspired-by', delta: 'Turns robot code generation into iterative agentic exploration and reusable skill discovery.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2607.00272',
    code: 'https://github.com/NVlabs/ASPIRE',
    video: {
      url: "https://www.youtube.com/watch?v=nfn_Wytfjls",
      title: "A robot debugs itself with text, not weights [ASPIRE]",
      channel: "AI Papers: A Deep Dive",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
