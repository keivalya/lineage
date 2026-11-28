import { defineModel, reported, src } from '@/schema/define'

const C = (locator: string) => src('nvidia2025gr00tn15', locator)

export default defineModel({
  id: 'gr00t-n1-5',
  name: 'GR00T N1.5',
  aliases: ['Isaac GR00T N1.5', 'GR00T-N1.5-3B'],
  org: ['nvidia'],
  date: reported('2025-06-05', C('Model Card')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, C('Architecture')),
    backbone: reported({ family: 'vlm', name: 'NVIDIA Eagle-2.5 VLM', ref: 'eagle-2-5' }, C('Architecture')),
  },
  summary: 'Updated 3B open humanoid VLA freezing an Eagle-2.5 VLM backbone and adding future latent alignment (FLARE).',
  delta: 'Upgrades System 2 from Eagle-2 to a frozen Eagle-2.5 VLM and introduces FLARE latent alignment.',
  lineage: [{ parent: 'gr00t-n1', relation: 'successor', delta: 'Upgrades to Eagle-2.5 VLM, freezes the backbone, and adds FLARE alignment.', sources: [C('Model Card')] }],
  links: { weights: 'https://huggingface.co/nvidia/GR00T-N1.5-3B' },
  lastVerified: '2026-11-28',
})
