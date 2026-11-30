import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026gigaworldpolicy', locator, quote)

export default defineModel({
  id: 'gigaworld-policy',
  name: 'GigaWorld-Policy',
  aliases: ['GigaWorld Policy'],
  org: ['gigaai'],
  date: reported('2026-03-18', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: ['joint-video-action'] }, P('§3: Training Objective', 'We use flow matching to optimize both action prediction and visual feedforward dynamics'), {
      note: 'Actions are decoded alone by default; enabling the video branch denoises future video tokens jointly with the action tokens.',
    }),
    wamPattern: reported([{ pattern: 'aux-video-objective', actionEncoding: 'separate-head', planSpace: 'latents' }], P('Abstract', 'explicit future-video generation is optional at inference time')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.2-5B', ref: 'wan2-2-5b' }, P('§3')),
  },
  summary: 'Action-centered causal world-action model predicting action and future-image tokens with optional video generation at inference.',
  lineage: [{ parent: 'dreamzero', relation: 'inspired-by', delta: 'Makes future video generation optional at inference for faster action-centered world modeling.', sources: [P('§2')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(5e9, P('§3.2', 'adapts a 5B-parameter diffusion Transformer'), {
      asReported: '5B',
      confidence: 'medium',
      note: 'The paper sizes the Wan2.2 backbone that the model adapts; it gives no separate count for the action and state projections.',
    }),
  },
  inference: {
    chunk: reported(48, P('§4', 'We set the action chunk length to p=48')),
  },
  links: {
    paper: 'https://arxiv.org/abs/2603.17240',
    code: 'https://github.com/open-gigaai/giga-world-policy',
    video: {
      url: "https://www.youtube.com/watch?v=oX9rqNIljkA",
      title: "GigaWorld-Policy: An Efficient Action-Centered World--Action Model (Mar 2026)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
