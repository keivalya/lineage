import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('nvidia2025world', locator, quote)

export default defineFoundation({
  id: 'cosmos-predict2-5-2b',
  name: 'Cosmos-Predict2.5-2B',
  aliases: ['Cosmos-Predict2.5', 'Cosmos Predict 2.5'],
  org: ['nvidia'],
  date: reported('2025-10-28', P('arXiv v1')),
  family: 'video-generation',
  params: reported(2_000_000_000, P('Abstract', 'with models released at 2B and 14B scales'), {
    asReported: '2B',
    note: 'Table 3 gives the 2B configuration: 32 layers, model dimension 2,048, 16 attention heads.',
  }),
  summary:
    'NVIDIA flow-matching video world foundation model unifying Text2World, Image2World and Video2World generation with a Cosmos-Reason1 text encoder; GR00T 2 builds on its 2B version.',
  links: {
    paper: 'https://arxiv.org/abs/2511.00062',
    code: 'https://github.com/nvidia-cosmos/cosmos-predict2.5',
    weights: 'https://huggingface.co/nvidia/Cosmos-Predict2.5-2B',
    license: reported('NVIDIA Open Model License', P('Abstract', 'under the NVIDIA Open Model License')),
    video: {
      url: "https://www.youtube.com/watch?v=KRowhSaM9Mw",
      title: "World Simulation with Video Foundation Models for Physical AI (Oct 2025)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
