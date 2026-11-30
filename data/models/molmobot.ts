import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('deshpande2026molmobot', locator, quote)
const B = (locator: string, quote?: string) => src('allenai2026molmobotblog', locator, quote)
const H = (locator: string, quote?: string) => src('allenai2026molmobotdroidcard', locator, quote)
const C = (locator: string, quote?: string) => src('allenai2026molmobotcode', locator, quote)

export default defineModel({
  id: 'molmobot',
  name: 'MolmoBot',
  aliases: ['MolmoB0T', 'MolmoBot-DROID', 'MolmoBot (H=1)'],
  org: ['allenai'],
  date: reported('2026-03-11', B('header'), { note: 'arXiv v1 (2603.16861) followed on 2026-03-17.' }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, [
      P('Fig. 3', 'a DiT-based flow matching action head to predict action chunks'),
      P('§4.1', 'which is fed into the flow matching action head'),
    ]),
    backbone: reported({ family: 'vlm', name: 'Molmo2-4B', ref: 'molmo2-4b' }, P('§4.1', 'MolmoBot uses Molmo2-4B as a backbone')),
  },
  summary:
    'Molmo2-4B VLA with a DiT flow-matching action head, trained only on 1.7M procedurally generated simulation trajectories and deployed zero-shot on Franka and RB-Y1 robots.',
  inference: {
    chunk: reported(16, P('§4.1', 'we predict chunks of 16 actions and execute 8 before rerunning inference')),
    executeSteps: reported(8, P('§4.1', 'we predict chunks of 16 actions and execute 8 before rerunning inference')),
    controlHz: reported(15, P('§3.2', 'Following DROID, data generation and evaluation are run at 15 Hz.'), {
      note: 'Franka FR3 in the DROID configuration; the paper gives no rate for the RB-Y1 mobile manipulator.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2603.16861',
    project: 'https://allenai.github.io/MolmoBot',
    code: 'https://github.com/allenai/MolmoBot',
    weights: 'https://huggingface.co/allenai/MolmoBot-DROID',
    license: reported('Apache-2.0', [H('model card: license', 'license: apache-2.0'), C('LICENSE')]),
    video: {
      url: "https://www.youtube.com/watch?v=hnShK_9inso",
      title: "Ep#113: MolmoBOT: Large-Scale Simulation Enables Zero-Shot Manipulation",
      channel: "RoboPapers",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
