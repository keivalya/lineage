import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('deepmind2024genie2', locator, quote)

export default defineModel({
  id: 'genie-2',
  name: 'Genie 2',
  aliases: [],
  org: ['google-deepmind'],
  date: reported('2024-12-04', P('Google DeepMind announcement blog')),
  tier: 'C',
  facets: {
    class: { primary: 'world-model-adjacent', also: [] },
    actionRep: reported({ primary: 'latent-actions', also: [] }, P('Architecture overview')),
    backbone: reported({ family: 'video-generation', name: 'Latent Diffusion Transformer' }, P('Architecture overview')),
    adjacentRole: reported(['interactive-simulator'], P('Overview')),
  },
  summary: 'Large-scale autoregressive latent diffusion foundation world model generating playable, action-controllable 3D environments for embodied agent training and evaluation.',
  lineage: [
    { parent: 'latent-diffusion', relation: 'built-on', delta: 'Autoregressively generates interactive 3D world frames via latent diffusion.', sources: [P('Architecture overview')] },
    { parent: 'dit', relation: 'built-on', delta: 'Uses a large Transformer dynamics model over video latents.', sources: [P('Architecture overview')] },
  ],
  links: {
    paper: 'https://deepmind.google/discover/blog/genie-2-a-large-scale-foundation-world-model/',
    video: {
      url: "https://www.youtube.com/watch?v=cJsigN0-kqo",
      title: "11 Jack Parker Holder Google DeepMind - BMVA Symposium: Robotics Foundation & World Models",
      channel: "BMVA: British Machine Vision Association",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
