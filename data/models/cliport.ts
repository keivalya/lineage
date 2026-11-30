import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('shridhar2021cliport', locator, quote)

export default defineModel({
  id: 'cliport',
  name: 'CLIPort',
  aliases: [],
  org: ['university-of-washington', 'nvidia'],
  date: reported('2021-09-24', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'CLIP ViT', ref: 'clip-vit' }, P('§3.2')),
  },
  summary: 'Language-conditioned tabletop manipulation policy pairing a frozen CLIP semantic stream with a spatial Transporter network for pick-and-place.',
  lineage: [
    { parent: 'resnet', relation: 'built-on', delta: 'Uses a ResNet-based spatial pathway for pixel-aligned affordance prediction.', sources: [P('§3.2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2109.12098',
    video: {
      url: "https://www.youtube.com/watch?v=UdzoagBgWTA",
      title: "CLIPort (CoRL 2021)",
      channel: "mohito1905",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
