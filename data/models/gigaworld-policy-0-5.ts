import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026gigaworldpolicy05', locator, quote)
const H = (locator: string, quote?: string) => src('gigaai2026gigaworldpolicy05card', locator, quote)

export default defineModel({
  id: 'gigaworld-policy-0-5',
  name: 'GigaWorld-Policy-0.5',
  aliases: ['GigaWorld Policy 0.5', 'Giga-World-Policy-0.5'],
  org: ['gigaai', 'tsinghua'],
  date: reported('2026-07-15', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'aux-video-objective', actionEncoding: 'separate-head' }],
      P('Abstract', 'future visual dynamics are used during training while action-only decoding is used at inference time'),
    ),
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3.1', 'GigaWorld-Policy-0.5 is optimized with the flow matching framework')),
    backbone: reported({ family: 'video-generation', name: 'GigaWorld-1' }, P('§3.3', 'the visual expert is initialized from GigaWorld-1')),
  },
  summary:
    'Action-centered world action model with a mixture-of-transformers visual expert and smaller action expert; future video supervises training but only actions are decoded at inference.',
  delta: 'Adds a mixture-of-transformers split with a smaller action expert and mixes action-conditioned world-model pretraining with WAM training.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(6_021_560_928, H('safetensors metadata: total')),
  },
  lineage: [
    {
      parent: 'gigaworld-policy',
      relation: 'successor',
      delta: 'Adds a mixture-of-transformers split with a smaller action expert and mixes action-conditioned world-model pretraining with WAM training.',
      sources: [P('§5', 'an enhanced action-centered World Action Model built upon GigaWorld-Policy'), P('§1')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2607.13960',
    project: 'https://open-gigaai.github.io/giga-world-policy/',
    weights: 'https://huggingface.co/open-gigaai/Giga-World-Policy-0.5',
    license: reported('Apache-2.0', H('model card metadata: license', 'apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=9-XfFHFAq48",
      title: "GigaWorld-Policy-0.5: A Faster and Stronger WAM Empowered by AutoResearch (Jul 2026)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
