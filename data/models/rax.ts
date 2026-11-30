import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('huang2026rax', locator, quote)

export default defineModel({
  id: 'rax',
  name: 'RAX',
  aliases: ['Robot Agent eXploration'],
  org: ['harvard', 'nvidia', 'uc-berkeley', 'mit', 'stanford'],
  date: reported('2026-10-15', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Frontier coding agent' }, P('§3')),
    control: reported('hierarchical-language', P('§3')),
    reasoning: reported(['embodied-cot'], P('§3')),
  },
  summary: 'Online exploration robot-agent harness where a coding agent interacts directly with diverse robot embodiments without teleoperation and compiles successes into modular programs.',
  lineage: [
    { parent: 'code-as-policies', relation: 'inspired-by', delta: 'Scales online agentic exploration and program compilation across arms, mobile bases, and humanoids.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2610.22496',
    code: 'https://github.com/robot-agent-exploration/rax',
    video: {
      url: "https://www.youtube.com/watch?v=_z9OTQGqeJI",
      title: "RAX Learns Dexterous Manipulation on a Real Robot Hand | 11/12 Successful Runs",
      channel: "Robotics Center of Silicon Valley",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
