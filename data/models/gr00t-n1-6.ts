import { defineModel, reported, src } from '@/schema/define'

const R = (locator: string) => src('nvidia2025gr00tn16', locator)

export default defineModel({
  id: 'gr00t-n1-6',
  name: 'GR00T N1.6',
  aliases: ['Isaac GR00T N1.6'],
  org: ['nvidia'],
  date: reported('2025-12-01', R('Overview')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, R('Architecture')),
    backbone: reported({ family: 'vlm', name: 'Cosmos-Reason-2B', ref: 'cosmos-reason-2b' }, R('Architecture')),
  },
  summary: 'Humanoid VLA migrating System 2 to Cosmos-Reason-2B with a 32-layer DiT action head for bimanual and whole-body tasks.',
  delta: 'Replaces Eagle-2.5 with Cosmos-Reason-2B and doubles the DiT action head depth to 32 layers.',
  lineage: [{ parent: 'gr00t-n1-5', relation: 'successor', delta: 'Switches System 2 to Cosmos-Reason-2B with a 32-layer DiT action head.', sources: [R('Overview')] }],
  links: { project: 'https://research.nvidia.com/labs/gear/gr00t-n1_6' },
  lastVerified: '2026-11-28',
})
