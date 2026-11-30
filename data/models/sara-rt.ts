import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('leal2023sarart', locator, quote)

export default defineModel({
  id: 'sara-rt',
  name: 'SARA-RT',
  aliases: [],
  org: ['google-deepmind'],
  date: reported('2023-12-04', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaLI-X 55B', ref: 'pali-x-55b' }, P('§4')),
  },
  summary: 'Replaces quadratic self-attention in Robotics Transformers (RT-1, RT-2) with linear-complexity up-trained Self-Adaptive Robust Attention for faster control.',
  lineage: [
    { parent: 'rt-2', relation: 'built-on', delta: 'Up-trains RT-2 and RT-1 Transformers with linear-complexity attention for lower latency.', sources: [P('§1, §3–4')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2312.01990',
    video: {
      url: "https://www.youtube.com/watch?v=5Y0H2twx7Q0",
      title: "SARA-RT: Scaling up Robotics Transformers with Self-Adaptive Robust Attention",
      channel: "Krzysztof Choromanski",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
