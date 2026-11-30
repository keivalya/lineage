import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('jang2025dreamgen', locator, quote)

export default defineModel({
  id: 'dreamgen',
  name: 'DreamGen',
  aliases: [],
  org: ['nvidia', 'university-of-washington'],
  date: reported('2025-05-19', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'world-model-adjacent', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: ['latent-actions'] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.1-I2V-14B / Cosmos', ref: 'wan2-1-i2v-14b' }, P('§3.1')),
    adjacentRole: reported(['data-generator'], P('§3')),
  },
  summary: 'Synthetic robot data engine that fine-tunes video world models on robot trajectories, extracts pseudo-actions via IDM/latent actions, and trains generalist policies.',
  lineage: [
    { parent: 'unipi', relation: 'inspired-by', delta: 'Scales video-generation-plus-IDM into a synthetic neural trajectory data generator for humanoid and bimanual policies.', sources: [P('§2–3')] },
    { parent: 'gr00t-n1', relation: 'inspired-by', delta: 'Evaluates synthetic neural trajectories by training GR00T N1-class policies on generated behaviors.', sources: [P('§4')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2505.12705',
    video: {
      url: "https://www.youtube.com/watch?v=lvhn21_cEh0",
      title: "Ep#28: DreamGen: Unlocking Generalization in Robot Learning through Video World Models",
      channel: "Chris Paxton",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
