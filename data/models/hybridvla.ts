import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liu2025hybridvla', locator, quote)
const C = (locator: string, quote?: string) => src('liu2025hybridvlacode', locator, quote)

export default defineModel({
  id: 'hybridvla',
  name: 'HybridVLA',
  aliases: ['Hybrid-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-03-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'diffusion', also: ['discrete-bins'] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Unifies continuous diffusion and autoregressive discrete action prediction inside a single LLM backbone with collaborative ensembling.',
  lineage: [
    { parent: 'openvla', relation: 'inspired-by', delta: 'Combines OpenVLA-style autoregressive tokens with in-backbone action diffusion.', sources: [P('§1')] },
    { parent: 'diffusion-policy', relation: 'inspired-by', delta: 'Integrates continuous action diffusion directly into the VLM transformer.', sources: [P('§2')] },
  ],
  inference: {
    chunk: reported(1, P('§4.1', 'without employing action chunking'), {
      confidence: 'medium',
      note: 'Each pass predicts the next 7-DoF end-effector action (§3, §4.1); the paper runs all models without action chunking.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2503.10631',
    project: 'https://hybrid-vla.github.io/',
    code: 'https://github.com/PKU-HMI-Lab/Hybrid-VLA',
    weights: 'https://pan.baidu.com/s/134S9y8UwoNlyw3yUKozbRw?pwd=1spu',
    license: reported('MIT', C('LICENSE', 'MIT License')),
    video: {
      url: "https://www.youtube.com/watch?v=es-rDwG28bI",
      title: "Talk | 北京大学刘家铭：机器人VLA新范式 - 融合自回归与扩散动作生成的统一大模型HybridVLA",
      channel: "TechBeat人工智能社区",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
