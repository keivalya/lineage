import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('gdm2025geminirobotics', locator, quote)

export default defineModel({
  id: 'gemini-robotics-er',
  name: 'Gemini Robotics-ER',
  aliases: ['Gemini Robotics Embodied Reasoning'],
  org: ['google-deepmind'],
  date: reported('2025-03-25', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: ['vla'] },
    actionRep: undisclosed({ checked: [P('§2')] }),
    backbone: reported({ family: 'unified-multimodal', name: 'Gemini 2.0', ref: 'gemini-2-0' }, P('§2')),
    reasoning: reported(['embodied-cot', 'subtask-prediction'], P('§2')),
  },
  summary: 'Embodied reasoning VLM built on Gemini 2.0 for 3D spatial pointing, trajectory prediction, grasp synthesis, and zero-shot code generation for robot control.',
  lineage: [
    { parent: 'gemini-robotics', relation: 'variant', delta: 'Exposes Gemini 2.0 embodied spatial reasoning and zero-shot code/trajectory planning without the low-level action head.', sources: [P('§1–2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2503.20020',
    video: {
      url: "https://www.youtube.com/watch?v=fXiKQk-IzqQ",
      title: "Fall 2025 GRASP on Robotics - Jie Tan, Google DeepMind",
      channel: "GRASP Lab",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
