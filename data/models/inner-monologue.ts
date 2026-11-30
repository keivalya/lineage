import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('huang2022innermonologue', locator, quote)

export default defineModel({
  id: 'inner-monologue',
  name: 'Inner Monologue',
  aliases: [],
  org: ['google', 'everyday-robots'],
  date: reported('2022-07-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'InstructGPT / PaLM' }, P('§3')),
    control: reported('hierarchical-language', P('§3')),
    reasoning: reported(['embodied-cot', 'subtask-prediction'], P('§3')),
  },
  summary: 'Closes the loop on SayCan by feeding scene descriptions, success detectors, and human feedback back into an LLM planner as natural-language inner monologue.',
  lineage: [
    { parent: 'saycan', relation: 'successor', delta: 'Adds closed-loop visual, success-detection, and human feedback into LLM robotic planning.', sources: [P('§1–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2207.05608',
    video: {
      url: "https://www.youtube.com/watch?v=0sJjdxn5kcI",
      title: "Supplementary video for Inner Monologue: Embodied Reasoning through Planning with Language Models",
      channel: "Fei Xia",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
