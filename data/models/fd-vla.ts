import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhao2026fdvla', locator, quote)

export default defineModel({
  id: 'fd-vla',
  name: 'FD-VLA',
  aliases: [],
  org: ['nus', 'ntu', 'harvard'],
  date: reported('2026-02-02', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'SmolVLM2-500M', ref: 'smolvlm2-500m' }, P('§3')),
  },
  summary: 'Force-distilled VLA extending SmolVLA by distilling privileged force-torque sensing into compact vision-proprioception policies for contact-rich manipulation.',
  lineage: [
    { parent: 'smolvla', relation: 'built-on', delta: 'Distills privileged force-torque representations into the SmolVLA architecture.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2602.02142',
  },
  lastVerified: '2026-11-28',
})
