import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('torne2026mem', locator, quote)

export default defineModel({
  id: 'mem',
  name: 'MEM',
  aliases: ['Multi-Scale Embodied Memory'],
  org: ['physical-intelligence', 'stanford', 'uc-berkeley', 'mit'],
  date: reported('2026-03-04', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Gemma 3 4B', ref: 'gemma-3-4b' }, P('§3')),
    memory: reported(['video-memory', 'language-memory'], P('§3')),
  },
  summary: 'Augments a π0.6-class VLA with a short-term video-history encoder and long-term language memory for long-horizon partial-observability tasks.',
  lineage: [
    { parent: 'pi-star-06', relation: 'built-on', delta: 'Adds multi-scale video and language memory modules to the π0.6 VLA architecture.', sources: [P('§1, §3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2603.03596',
    video: {
      url: "https://www.youtube.com/watch?v=6QM1T0SvqD8",
      title: "[PoD] MEM: Multi-Scale Embodied Memory",
      channel: "HYU NLP Lab.",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
