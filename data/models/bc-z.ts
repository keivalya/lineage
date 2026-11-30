import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('jang2022bcz', locator, quote)

export default defineModel({
  id: 'bc-z',
  name: 'BC-Z',
  aliases: [],
  org: ['google', 'everyday-robots'],
  date: reported('2022-02-04', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'ResNet', ref: 'resnet' }, P('§3.2')),
  },
  summary: 'Large-scale multi-task behavioral cloning system conditioned on language or video embeddings, demonstrating zero-shot generalization across 100 manipulation tasks.',
  links: {
    paper: 'https://arxiv.org/abs/2202.02005',
    video: {
      url: "https://www.youtube.com/watch?v=f-9Jw3KvPJo",
      title: "BC-Z: Zero-Shot Task Generalization with Robotic Imitation Learning",
      channel: "Eric Jang",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
