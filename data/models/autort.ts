import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ahn2024autort', locator, quote)

export default defineModel({
  id: 'autort',
  name: 'AutoRT',
  aliases: [],
  org: ['google-deepmind'],
  date: reported('2024-01-23', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaLM-E 12B', ref: 'palm-e-12b' }, P('§3.1')),
    control: reported('hierarchical-language', P('§3')),
  },
  summary: 'Embodied orchestration system using VLMs and LLMs with constitutional safety prompts to direct fleets of robots running RT-1/RT-2 policies in unseen environments.',
  lineage: [
    { parent: 'rt-2', relation: 'built-on', delta: 'Orchestrates RT-2 and RT-1 low-level policies across a fleet with VLM scene grounding and LLM task proposals.', sources: [P('§3')] },
    { parent: 'saycan', relation: 'inspired-by', delta: 'Extends LLM-grounded robotic planning to large-scale multi-robot autonomous data collection.', sources: [P('§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2401.12963',
    video: {
      url: "https://www.youtube.com/watch?v=0R9bUdXcLA8",
      title: "AutoRT: Auto Robotics Transformers LEARN",
      channel: "Discover AI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
