import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2026lightwam', locator, quote)
const C = (locator: string, quote?: string) => src('l1ziang2026lightwamcode', locator, quote)

export default defineModel({
  id: 'light-wam',
  name: 'Light-WAM',
  aliases: ['Light WAM'],
  org: ['wuhan-university', 'shanghai-innovation-institute', 'southeast-university', 'fudan-university', 'east-china-normal-university'],
  date: reported('2026-06-09', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.1-T2V-1.3B', ref: 'wan2-1-t2v-1-3b' }, P('§3')),
  },
  summary: 'Efficient world-action model built on a frozen Wan2.1-1.3B backbone using video loss in training and single-pass state-fusion action decoding.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(1.99e9, P('§4.1', 'The default model has 1.99 B total parameters'), {
      asReported: '1.99B',
      note: '0.44B are trainable; the Wan2.1-T2V-1.3B backbone and VAE stay frozen (App. B, Table 6).',
    }),
  },
  inference: {
    chunk: reported(24, P('App. A', 'the decoder outputs a 24×14 action chunk'), {
      confidence: 'medium',
      note: 'RoboTwin 2.0. The released data config samples 32-action training windows (configs/data/robotwin.yaml: "32 action, 9 video frames").',
    }),
    executeSteps: reported(24, C('configs/sim_robotwin.yaml: replan_steps', 'replan_steps: 24'), {
      note: 'RoboTwin 2.0; configs/sim_libero.yaml sets replan_steps: 10 for LIBERO.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2606.08242',
    code: 'https://github.com/L1ziang/Light-WAM',
    weights: 'https://huggingface.co/l1ziang/lightwam-checkpoints',
    license: reported('MIT', C('LICENSE')),
  },
  lastVerified: '2026-11-28',
})
