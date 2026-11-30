import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('xu2026rlt', locator, quote)

export default defineModel({
  id: 'rlt',
  name: 'RLT',
  aliases: ['RL Token'],
  org: ['physical-intelligence'],
  date: reported('2026-03-19', P('Physical Intelligence research post')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('Method overview')),
    backbone: reported({ family: 'vlm', name: 'Gemma 3 4B', ref: 'gemma-3-4b' }, P('Method overview')),
  },
  summary: 'Extracts a compact RL token from a pretrained VLA to bootstrap a lightweight online actor-critic that adapts directly on-robot.',
  lineage: [
    { parent: 'pi-star-06', relation: 'built-on', delta: 'Bootstraps fast online RL from a compact VLA-extracted RL token.', sources: [P('Method overview')] },
  ],
  links: {
    paper: 'https://pi.website/research/rlt',
    video: {
      url: "https://www.youtube.com/watch?v=ND_JtHCO5HI",
      title: "RL Token: Bootstrapping Online RL with Vision-Language-Action Models (AI Podcast)",
      channel: "Daily Papers AI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
