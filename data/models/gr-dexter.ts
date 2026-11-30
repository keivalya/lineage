import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('wen2025grdexter', locator, quote)

export default defineModel({
  id: 'gr-dexter',
  name: 'GR-Dexter',
  aliases: [],
  org: ['bytedance'],
  date: reported('2025-12-30', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§3')),
  },
  summary: 'ByteDance Seed bimanual dexterous-hand VLA extending GR-3 to high-DoF multi-finger manipulation across teleoperation, human hand, and VLM data.',
  lineage: [
    { parent: 'gr-3', relation: 'variant', delta: 'Adapts the GR-3 mixture-of-transformers VLA recipe to bimanual dexterous hands.', sources: [P('§1, §3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2512.24210',
    video: {
      url: "https://www.youtube.com/watch?v=VUfZVdLvYFM",
      title: "GR-Dexter: Bimanual Dexterous VLA",
      channel: "AI Research Roundup",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
