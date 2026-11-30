import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('huang2026tafvla', locator, quote)

export default defineModel({
  id: 'taf-vla',
  name: 'TaF-VLA',
  aliases: [],
  org: ['buaa', 'bigai'],
  date: reported('2026-01-28', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma 3B', ref: 'paligemma-3b' }, P('§3')),
  },
  summary: 'Force-aware VLA that aligns high-dimensional optical tactile observations into force-aligned representations via a TaF-Adapter for contact-rich manipulation.',
  lineage: [
    { parent: 'pi0', relation: 'built-on', delta: 'Integrates tactile-force alignment adapters into a flow-matching VLA policy.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2601.20321',
    video: {
      url: "https://www.youtube.com/watch?v=Kt_TOAwXVFk",
      title: "[저널미팅] Tactile-Force Alignment in Vision-Language-Action Models for Force-aware Manipulation",
      channel: "AIN Lab",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
