import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('olmo2024olmo2', locator, quote)

export default defineFoundation({
  id: 'olmo-2',
  name: 'OLMo 2',
  aliases: ['OLMo-2-7B'],
  org: ['allenai'],
  date: reported('2024-12-31', P('arXiv v1')),
  family: 'llm',
  params: reported(7_000_000_000, P('§2: OLMo 2 7B/13B/32B family'), { asReported: '7B' }),
  summary: 'Fully open dense autoregressive language model family from Ai2, used as the language backbone in MolmoAct-7B-O.',
  parents: [
    { parent: 'transformer-2017', relation: 'built-on', sources: [P('§2: Model Architecture')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2501.00656',
    video: {
      url: "https://www.youtube.com/watch?v=dS7QI99uJVc",
      title: "OLMo leads on the secrets of training language models (w Dirk Groeneveld, Kyle Lo, & Luca Soldaini)",
      channel: "Interconnects AI",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
