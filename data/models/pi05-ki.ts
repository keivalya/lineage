import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('driess2025knowledge', locator, quote)

export default defineModel({
  id: 'pi05-ki',
  name: 'π0.5-KI',
  aliases: ['Knowledge-Insulated π0.5', 'KI-VLA'],
  org: ['physical-intelligence'],
  date: reported('2025-05-29', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: ['compressed-tokens'] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('§3')),
  },
  summary: 'Jointly trains a PaliGemma VLM with FAST discrete action tokens and a flow-matching action expert while stopping action-expert gradients into the VLM to preserve pretrained knowledge.',
  lineage: [
    { parent: 'pi05', relation: 'variant', delta: 'Introduces gradient stop-flow knowledge insulation between the flow-matching action expert and the VLM backbone.', sources: [P('§1, §3')] },
    { parent: 'pi0-fast', relation: 'built-on', delta: 'Uses FAST discrete action tokens to supervise the VLM backbone jointly with the continuous action expert.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2505.23705',
    video: {
      url: "https://www.youtube.com/watch?v=NMLeQm9DD-M",
      title: "How to Train Smarter Robots: Knowledge Insulation in VLA Models",
      channel: "Foundation Models For Robotics",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
