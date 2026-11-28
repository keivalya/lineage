import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('nvidia2025gr00t', locator, quote)

export default defineDataset({
  id: 'gr00t-n1-gr1-sim',
  name: 'GR00T N1 GR-1 Simulation Pre-Training Data',
  aliases: ['GR-1 Simulation Pre-Training'],
  org: ['nvidia'],
  types: ['sim'],
  access: 'private',
  summary:
    'GR-1 humanoid tabletop rearrangement demonstrations built in RoboCasa and multiplied from a few dozen teleoperated demos by DexMimicGen, across 54 receptacle combinations.',
  embodiments: reported(['fourier-gr1'], P('§3.2', 'Our datasets feature the GR-1 humanoid robot')),
  size: {
    trajectories: reported(540_000, P('§3.2', 'resulting in 540k total demonstrations'), { asReported: '540k' }),
    hours: reported(1742.6, P('Table 7')),
    frames: reported(125.5e6, P('Table 7'), { asReported: '125.5M' }),
  },
  links: { paper: 'https://arxiv.org/abs/2503.14734' },
  tier: 'B',
  lastVerified: '2026-11-28',
})
