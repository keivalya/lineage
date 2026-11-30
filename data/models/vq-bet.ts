import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('lee2024vqbet', locator, quote)

export default defineModel({
  id: 'vq-bet',
  name: 'VQ-BeT',
  aliases: ['Behavior Generation with Latent Actions'],
  org: ['nyu'],
  date: reported('2024-03-05', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'latent-action', also: ['generalist-policy'] },
    actionRep: reported({ primary: 'vq-tokens', also: [] }, P('§3')),
    backbone: reported({ family: 'llm', name: 'GPT-2', ref: 'gpt-2' }, P('§3.2')),
  },
  summary: 'Replaces BeT k-means bins with a hierarchical residual VQ-VAE over action chunks, enabling fast multimodal behavior generation.',
  lineage: [
    { parent: 'bet', relation: 'successor', delta: 'Replaces k-means action clustering with hierarchical residual vector quantization over action chunks.', sources: [P('§1, §3')] },
    { parent: 'vq-vae', relation: 'built-on', delta: 'Uses residual VQ-VAE to encode continuous action chunks into discrete latent codes.', sources: [P('§3.1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2403.03181',
    video: {
      url: "https://www.youtube.com/watch?v=jIB_joS7ww8",
      title: "RSS 2024 Tutorial: Supervised Policy Learning for Real Robots",
      channel: "Nur Muhammad “Mahi” Shafiullah",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
