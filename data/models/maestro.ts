import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('shi2025maestro', locator)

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
  links: { paper: 'https://arxiv.org/abs/2511.00917' },
  lastVerified: '2026-11-28',
})
