import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('guo2026vpp2', locator)

export default defineModel({
  id: 'vpp-2',
  name: 'VPP 2',
  aliases: ['Video Prediction Policy 2'],
  org: ['tsinghua'],
  date: reported('2026-10-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.1-T2V-1.3B', ref: 'wan2-1-t2v-1-3b' }, P('§3')),
  },
  summary: 'Distills a video foundation model into a one-step visual latent planner paired with a Mixture-of-Transformers action module.',
  delta: 'Replaces multi-step video diffusion features in VPP with a one-step distilled visual planner and MoT action decoder.',
  lineage: [{ parent: 'vpp', relation: 'successor', delta: 'Distills the video planner to one step and upgrades to a Wan2.1 backbone.', sources: [P('§1')] }],
  links: { paper: 'https://arxiv.org/abs/2610.10270' },
  lastVerified: '2026-11-28',
})
