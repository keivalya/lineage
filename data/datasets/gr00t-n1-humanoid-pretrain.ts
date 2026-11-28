import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('nvidia2025gr00t', locator, quote)

export default defineDataset({
  id: 'gr00t-n1-humanoid-pretrain',
  name: 'GR00T N1 Humanoid Pre-Training Dataset',
  aliases: ['GR-1 Teleop Pre-Training', 'GR00T N1 humanoid teleoperation data'],
  org: ['nvidia'],
  types: ['robot-teleop'],
  access: 'private',
  summary:
    'NVIDIA-collected teleoperation of the Fourier GR-1 humanoid on general manipulation tasks, with head-camera images and fine- and coarse-grained language annotations.',
  embodiments: reported(['fourier-gr1'], P('§3.1', 'focused on Fourier GR1 through teleoperation')),
  size: {
    hours: reported(88.4, P('Table 7'), { note: '§2.2 rounds this to 88 hours.' }),
    frames: reported(6.4e6, P('Table 7'), { asReported: '6.4M' }),
  },
  links: { paper: 'https://arxiv.org/abs/2503.14734' },
  tier: 'B',
  lastVerified: '2026-11-28',
})
