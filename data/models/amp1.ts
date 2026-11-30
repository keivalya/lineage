import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('chen2026amp1', locator, quote)

export default defineModel({
  id: 'amp1',
  name: 'AMP1',
  aliases: ['Agentic Manipulation Policy'],
  org: ['apple'],
  date: reported('2026-11-06', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Frontier multimodal coding agent' }, P('§3')),
    control: reported('hierarchical-language', P('§3')),
    reasoning: reported(['embodied-cot'], P('§3')),
  },
  summary: 'Apple agentic manipulation harness where a frontier model writes iterative Python programs over RGB-D point-cloud sensing and timed end-effector waypoint controllers.',
  lineage: [
    { parent: 'code-as-policies', relation: 'inspired-by', delta: 'Replaces single-shot code generation with an interactive multi-turn perception-and-control coding harness.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.09892',
    code: 'https://github.com/apple-aiml-research/ml-amp',
    video: {
      url: "https://www.youtube.com/watch?v=x1QjIejFImI",
      title: "On Agentic Manipulation Policies – Vladlen Koltun",
      channel: "Columbia Engineering",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
