import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhang2026tacvla', locator, quote)

export default defineModel({
  id: 'tacvla',
  name: 'TacVLA',
  aliases: [],
  org: ['purdue'],
  date: reported('2026-03-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('§3')),
  },
  summary: 'Contact-aware tactile fusion VLA adding LoRA adaptation and contact-gated tactile token injection on top of pretrained π0/π0.5 policies.',
  lineage: [
    { parent: 'pi05', relation: 'built-on', delta: 'Adds contact-aware gated tactile fusion and LoRA fine-tuning to π0/π0.5.', sources: [P('§3')] },
    { parent: 'lora', relation: 'built-on', delta: 'Adapts the pretrained VLA backbone with LoRA for tactile manipulation.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2603.12665',
    video: {
      url: "https://www.youtube.com/watch?v=n4lEuXLPj5E",
      title: "TacVLA: Contact-Aware Tactile Fusionfor Robust Vision-Language-Action Manipulation",
      channel: "Purdue MARS Lab",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
