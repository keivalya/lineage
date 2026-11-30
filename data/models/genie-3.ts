import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('deepmind2025genie3', locator, quote)

export default defineModel({
  id: 'genie-3',
  name: 'Genie 3',
  aliases: [],
  org: ['google-deepmind'],
  date: reported('2025-08-05', P('Google DeepMind announcement blog')),
  tier: 'C',
  facets: {
    class: { primary: 'world-model-adjacent', also: [] },
    actionRep: reported({ primary: 'latent-actions', also: [] }, P('Overview')),
    backbone: reported({ family: 'video-generation', name: 'Real-time interactive world model' }, P('Overview')),
    adjacentRole: reported(['interactive-simulator'], P('Overview')),
  },
  summary: 'Real-time interactive 720p/24fps general-purpose world model with minutes-long spatial memory and promptable world events for embodied agent evaluation.',
  lineage: [
    { parent: 'genie-2', relation: 'successor', delta: 'Advances interactive 3D world simulation to real-time 24 fps with persistent multi-minute memory.', sources: [P('Overview')] },
  ],
  links: {
    paper: 'https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/',
    video: {
      url: "https://www.youtube.com/watch?v=n5x6yXDj0uo",
      title: "Genie 3: An infinite world model | Shlomi Fruchter and Jack Parker-Holder",
      channel: "Google DeepMind",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
