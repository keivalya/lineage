import { defineModel, reported, src } from '@/schema/define'

const R = (locator: string) => src('nvidia2026gr00t2', locator)

export default defineModel({
  id: 'gr00t-2',
  name: 'GR00T 2',
  aliases: ['Isaac GR00T 2', 'GR00T 2 Turbo'],
  org: ['nvidia'],
  date: reported('2026-11-01', R('Overview')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['vla'] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, R('Architecture')),
    backbone: reported({ family: 'video-generation', name: 'Cosmos-Predict2-2B', ref: 'cosmos-predict2-2b' }, R('Architecture')),
  },
  summary: 'World-action foundation model jointly denoising future video and action chunks in one DiT on a Cosmos backbone.',
  delta: 'Unifies GR00T with joint video-action world modeling instead of a separate VLM and action expert.',
  lineage: [
    { parent: 'gr00t-n1-7', relation: 'successor', delta: 'Transitions GR00T to joint future-video and action-chunk denoising.', sources: [R('Overview')] },
    { parent: 'dreamzero', relation: 'inspired-by', delta: 'Adopts joint video-action world modeling demonstrated in DreamZero.', sources: [R('Overview')] },
  ],
  links: { project: 'https://research.nvidia.com/labs/gear/gr00t-2' },
  lastVerified: '2026-11-28',
})
