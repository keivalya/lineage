import { defineModel, reported, src } from '@/schema/define'

const B = (locator: string) => src('nvidia2026gr00tn17', locator)

export default defineModel({
  id: 'gr00t-n1-7',
  name: 'GR00T N1.7',
  aliases: ['Isaac GR00T N1.7'],
  org: ['nvidia'],
  date: reported('2026-04-17', B('Release Blog')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, B('Architecture')),
    backbone: reported({ family: 'vlm', name: 'Cosmos-Reason2-2B', ref: 'cosmos-reason2-2b' }, B('Architecture')),
  },
  summary: 'Open humanoid VLA pairing Cosmos-Reason2-2B System 2 with a 32-layer DiT System 1 trained on EgoScale human video.',
  delta: 'Upgrades System 2 to Cosmos-Reason2-2B and adds EgoScale egocentric human video pretraining.',
  lineage: [{ parent: 'gr00t-n1-6', relation: 'successor', delta: 'Upgrades to Cosmos-Reason2-2B and scales human egocentric video pretraining.', sources: [B('Release Blog')] }],
  links: { project: 'https://huggingface.co/blog/nvidia/gr00t-n1-7' },
  lastVerified: '2026-11-28',
})
