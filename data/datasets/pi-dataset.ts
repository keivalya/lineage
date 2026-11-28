import { defineDataset, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('black2024pi0', locator, quote)

export default defineDataset({
  id: 'pi-dataset',
  name: 'π dataset',
  aliases: ['pi dataset', 'π cross-embodiment robot dataset'],
  org: ['physical-intelligence'],
  date: reported('2024-10-31', P('arXiv v1')),
  types: ['robot-teleop'],
  access: 'private',
  summary:
    "Physical Intelligence's dexterous manipulation demonstrations from 7 robot configurations and 68 tasks, about 10,000 hours; the main pre-training data for π0.",
  embodiments: reported(
    ['ur5e', 'bimanual-ur5e', 'franka-panda', 'aloha', 'bimanual-arx', 'bimanual-agilex', 'mobile-trossen', 'mobile-arx', 'mobile-fibocom'],
    P('§V-C', 'Our dexterous manipulation datasets include 7 different robot configurations and 68 tasks'),
    {
      confidence: 'medium',
      note: 'The paper groups nine platforms into 7 configurations. "Franka" is mapped to franka-panda and "Bimanual Trossen" (ALOHA-style ViperX) to aloha; the paper names neither more precisely.',
    },
  ),
  size: {
    hours: reported(10000, P('§II', 'with about 10,000 hours of demonstrations'), { qualifier: 'about', asReported: 'about 10,000 hours' }),
    samples: reported(903e6, P('§V-A', 'we also use 903M timesteps of data from our own datasets'), {
      asReported: '903M',
      note: 'Timesteps; each training example is one timestep. 106M are single-arm and 797M dual-arm.',
    }),
    tasks: reported(68, P('§V-C', '7 different robot configurations and 68 tasks'), {
      note: 'A "task" is broad, e.g. bussing covers many objects and behaviours (§V-A).',
    }),
  },
  links: { paper: 'https://arxiv.org/abs/2410.24164' },
  tier: 'B',
  lastVerified: '2026-11-28',
})
