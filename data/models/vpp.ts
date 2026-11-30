import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('hu2024vpp', locator, quote)
const C = (locator: string, quote?: string) => src('roboterax2025vppcode', locator, quote)
const K = (locator: string, quote?: string) => src('guo2025svdrobotcard', locator, quote)

export default defineModel({
  id: 'vpp',
  name: 'VPP',
  aliases: ['Video Prediction Policy'],
  org: ['tsinghua', 'uc-berkeley'],
  date: reported('2024-12-19', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Stable Video Diffusion' }, P('§3.1')),
  },
  summary: 'Uses intermediate predictive visual representations from a video diffusion model to condition a generalist diffusion action policy.',
  lineage: [
    { parent: 'unipi', relation: 'inspired-by', delta: 'Conditions actions directly on video-model latent features rather than pixel rollouts.', sources: [P('§2')] },
    { parent: 'diffusion-policy', relation: 'inspired-by', delta: 'Uses a diffusion policy decoder conditioned on predictive video features.', sources: [P('§3.2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: undisclosed({
      checked: [
        P('§4.1', 'with 1.5 billion parameters as our foundation'),
        P('Table 13'),
        C('README: CheckPoints'),
        K('safetensors metadata: total'),
      ],
      note: '§4.1 sizes only the SVD foundation (1.5B). The released svd-robot video model holds 1,524,623,082 parameters (safetensors metadata); no source gives a total that includes the Video Former, diffusion policy head and CLIP text encoder.',
    }),
  },
  inference: {
    chunk: reported(10, [P('Table 13: Action shape', '10*7'), C('policy_conf/VPP_Calvinabc_train.yaml: act_seq_len', 'act_seq_len: 10')], {
      note: 'CALVIN and Franka Panda. Table 13 gives 4 actions for MetaWorld and 10 for XHand; the XHand training config sets act_seq_len: 8.',
    }),
    executeSteps: reported(10, C('policy_conf/calvin_evaluate_all.yaml: multistep', 'multistep: 10'), {
      note: 'policy_models/VPP_policy.py recomputes the action sequence once every multistep steps.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2412.14803',
    code: 'https://github.com/roboterax/video-prediction-policy',
    weights: 'https://huggingface.co/yjguo/svd-robot',
    license: reported('MIT', C('LICENSE')),
    video: {
      url: "https://www.youtube.com/watch?v=Qr-egxyUToo",
      title: "Video Prediction Policy A Generalist Robot Policy with Predictive Visual Representations（Tsinghua 20",
      channel: "mardin mardin",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
