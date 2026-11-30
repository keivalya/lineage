import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('chen2021decisiontransformer', locator, quote)

export default defineModel({
  id: 'decision-transformer',
  name: 'Decision Transformer',
  aliases: ['DT'],
  org: ['uc-berkeley', 'google'],
  date: reported('2021-06-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: ['discrete-bins'] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'GPT-2', ref: 'gpt-2' }, P('§3.2')),
  },
  summary: 'Casts offline reinforcement learning as return-conditioned autoregressive sequence modeling over trajectories with a causal GPT-style Transformer.',
  links: {
    paper: 'https://arxiv.org/abs/2106.01345',
    video: {
      url: "https://www.youtube.com/watch?v=w4Bw8WYL8Ps",
      title: "Stanford CS25: V1 I Decision Transformer: Reinforcement Learning via Sequence Modeling",
      channel: "Stanford Online",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
