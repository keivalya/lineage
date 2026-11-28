import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ko2023avdc', locator, quote)

export default defineModel({
  id: 'avdc',
  name: 'AVDC',
  aliases: ['Action from Videos via Dense Correspondences'],
  org: ['mit'],
  date: reported('2023-10-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Video Diffusion Model' }, P('§3.1')),
    wamPattern: reported([{ pattern: 'video-plan-idm' }], P('§3')),
  },
  summary: 'Synthesizes task-execution videos with a text-conditioned video diffusion model and recovers 3D robot actions directly via optical flow and dense correspondences without action labels.',
  lineage: [
    { parent: 'unipi', relation: 'inspired-by', delta: 'Replaces learned inverse dynamics with dense optical-flow correspondences to act from actionless videos.', sources: [P('§1–3')] },
    { parent: 'ddpm', relation: 'built-on', delta: 'Trains a conditional video diffusion model to synthesize future task executions.', sources: [P('§3.1')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2310.08576',
  },
  lastVerified: '2026-11-28',
})
