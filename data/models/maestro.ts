import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('shi2025maestro', locator, quote)
const C = (locator: string, quote?: string) => src('pennpal2026maestrocode', locator, quote)

export default defineModel({
  id: 'maestro',
  name: 'MAESTRO',
  aliases: ['UPenn MAESTRO'],
  org: ['upenn'],
  date: reported('2025-11-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
  },
  summary: 'VLM coding-agent orchestration harness composing perception, grasping, motion planning, and image-editing modules inside a closed-loop replanning cycle.',
  lineage: [
    { parent: 'code-as-policies', relation: 'inspired-by', delta: 'Wraps code-as-policy synthesis in a closed-loop visual feedback and module orchestration harness.', sources: [P('§2')] },
    { parent: 'rekep', relation: 'inspired-by', delta: 'Extends modular zero-shot manipulation harnesses to full plan-act-replan tool orchestration.', sources: [P('§2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: na({
      sources: [P('§4.1', 'using Gemini Robotics-ER 1.5 [4] as its VLM')],
      note: 'No trainable model of its own: Gemini Robotics-ER 1.5 writes and revises the robot code over pretrained perception, grasping and planning modules; π0.5 is an optional tool (App. K).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2511.00917',
    code: 'https://github.com/penn-pal-lab/maestro',
    license: reported('MIT', C('LICENSE')),
    video: {
      url: "https://www.youtube.com/watch?v=vksXValCg6o",
      title: "Maestro: Orchestrating Robotics Modules with Vision-Language Models for Zero-Shot Generalist Robots",
      channel: "GRASP Lab",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
