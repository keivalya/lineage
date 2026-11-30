import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhai2025walloss', locator, quote)

export default defineModel({
  id: 'wall-oss',
  name: 'WALL-OSS',
  aliases: ['WALL-OSS-1.0'],
  org: ['x-square-robot'],
  date: reported('2025-09-15', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: ['compressed-tokens'] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§3')),
    reasoning: reported(['embodied-cot'], P('§3')),
  },
  summary: 'Open-source tightly coupled Mixture-of-Experts VLA uniting multimodal embodied reasoning, discrete FAST tokens, and flow-matching action prediction on Qwen2.5-VL.',
  lineage: [
    { parent: 'pi0', relation: 'inspired-by', delta: 'Combines VLM embodied reasoning with a tightly coupled MoE flow-matching action expert.', sources: [P('§1–3')] },
    { parent: 'flow-matching-2022', relation: 'built-on', delta: 'Generates continuous robot action chunks via conditional flow matching.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2509.11766',
    video: {
      url: "https://www.youtube.com/watch?v=TCWIQF9cfBM",
      title: "Introducing WALL-OSS-1.0: Understand More, Act Better",
      channel: "X Square Robot",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
