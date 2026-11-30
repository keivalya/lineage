import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('guo2026vpp2', locator, quote)
const C = (locator: string, quote?: string) => src('roboterax2026vpp2code', locator, quote)
const K = (locator: string, quote?: string) => src('haodong2026vpp2card', locator, quote)

export default defineModel({
  id: 'vpp-2',
  name: 'VPP 2',
  aliases: ['Video Prediction Policy 2'],
  org: ['tsinghua'],
  date: reported('2026-10-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'video-then-idm', also: [] }, P('§3')),
    backbone: reported(
      { family: 'video-generation', name: 'Wan2.1-I2V-14B', ref: 'wan2-1-i2v-14b' },
      [
        P('§3', 'VPP2 builds upon the pretrained Wan2.1-I2V-14B model'),
        K('model card: base_model', 'Wan-AI/Wan2.1-I2V-14B-480P'),
        C('README: Checkpoints', 'under `checkpoints/Wan2.1-I2V-14B-480P/`'),
      ],
    ),
  },
  summary: 'Distills a video foundation model into a one-step visual latent planner paired with a Mixture-of-Transformers action module.',
  delta: 'Replaces multi-step video diffusion features in VPP with a one-step distilled visual planner and MoT action decoder.',
  lineage: [{ parent: 'vpp', relation: 'successor', delta: 'Distills the video planner to one step and upgrades to a Wan2.1 backbone.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: undisclosed({
      checked: [
        P('§3', 'VPP2 builds upon the pretrained Wan2.1-I2V-14B model'),
        P('§3.2', 'The action expert is a 0.9B-parameter diffusion transformer (DiT)'),
        K('model card'),
        C('README: Checkpoints'),
      ],
      note: 'No total is stated. §3 builds on Wan2.1-I2V-14B and §3.2 adds a 0.9B-parameter action expert; the released RoboDojo action checkpoint is named Action2B.',
    }),
  },
  inference: {
    chunk: reported(32, [C('configs/robodojo/train_100k.yaml: action_horizon', 'action_horizon: 32'), K('model card: Evaluation settings', '32 / 24')], {
      note: 'The model card lists the same 32-action horizon for LIBERO.',
    }),
    executeSteps: reported(24, [C('policy/VPP2/deploy.yml: replan_steps', 'replan_steps: 24'), K('model card: Evaluation settings', '32 / 24')], {
      note: 'RoboDojo setting; the model card lists 10 executed actions for LIBERO.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2610.10270',
    code: 'https://github.com/roboterax/video-prediction-policy-2',
    weights: 'https://huggingface.co/Haodong082399/VPP2',
    license: reported('MIT', C('LICENSE'), { note: 'Code license. Shared Wan2.1 assets in the weights repo keep their upstream license (model card: Licenses).' }),
    video: {
      url: "https://www.youtube.com/watch?v=FjHn53mfzpw",
      title: "Video Prediction Policy 2: Predict Better, Act Better (Oct 2026)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
