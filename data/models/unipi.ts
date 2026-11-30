import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('du2023unipi', locator, quote)

export default defineModel({
  id: 'unipi',
  name: 'UniPi',
  aliases: ['Universal Policies via Video'],
  org: ['google', 'uc-berkeley', 'mit'],
  date: reported('2023-01-31', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'T5-XXL', ref: 't5-xxl' }, P('§3')),
  },
  summary: 'Formulates sequential decision making as text-conditioned video generation followed by an inverse dynamics model to extract robot actions.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: undisclosed({
      checked: [P('App. A', 'We use T5-XXL [22] to process input prompts which consists of 4.6 billion parameters')],
      note: 'App. A sizes modules, not the system: a 4.6B T5-XXL text encoder plus 1.7B first-frame video diffusion and 1.7B temporal super-resolution models in simulation; the real-world cascade uses 1.7B, 1.7B, 1.4B and 1.2B models.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2302.00111',
    video: {
      url: "https://www.youtube.com/watch?v=4Q4mSg9ApUY",
      title: "Learning Universal Policies via Text-Guided Video Generation - UniPi",
      channel: "Sherry Yang",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
