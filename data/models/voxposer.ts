import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('huang2023voxposer', locator)

export default defineModel({
  id: 'voxposer',
  name: 'VoxPoser',
  aliases: ['VoxPoser 3D'],
  org: ['stanford'],
  date: reported('2023-07-12', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
  },
  summary: 'Zero-shot robot harness where LLMs and VLMs synthesize code that composes 3D affordance and constraint voxel value maps for motion planning.',
  lineage: [{ parent: 'code-as-policies', relation: 'inspired-by', delta: 'Synthesizes 3D affordance and constraint value maps instead of direct API waypoints.', sources: [P('§2')] }],
  links: { paper: 'https://arxiv.org/abs/2307.05973' },
  lastVerified: '2026-11-28',
})
