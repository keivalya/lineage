import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('chi2023diffusionpolicy', locator, quote)
const C = (locator: string, quote?: string) => src('chi2023diffusionpolicyrepo', locator, quote)

export default defineModel({
  id: 'diffusion-policy',
  name: 'Diffusion Policy',
  aliases: ['DP', 'Action Diffusion Policy'],
  org: ['toyota-research-institute', 'mit'],
  date: reported('2023-03-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'generalist-policy', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'scratch', name: 'ResNet-18 (no pretraining)' }, P('§3.2', 'We used a standard ResNet-18 (without pretraining) as the encoder'), {
      note: 'The encoder is trained end-to-end with the policy (§3.2). A CLIP-pretrained ViT-B/16 appears only in the §5.4 vision-encoder ablation.',
    }),
  },
  summary: 'Represents visuomotor policies as conditional denoising diffusion processes over continuous action chunks for multimodal contact-rich tasks.',
  lineage: [
    { parent: 'ddpm', relation: 'built-on', delta: 'Adapts conditional denoising diffusion to continuous robot action sequences.', sources: [P('Section 2.1–2.3: Diffusion Policy Formulation'), src('ho2020denoising', 'Section 2: Background')] },
    { parent: 'ddim', relation: 'built-on', delta: 'Uses DDIM sampling to accelerate real-world policy inference.', sources: [P('Section 3.4: Accelerating Inference for Real-time Control'), src('song2020ddim', 'Section 4.2: Accelerated generation processes')] },
    { parent: 'improved-ddpm', relation: 'built-on', delta: 'Adopts the cosine noise schedule for denoising action sequences.', sources: [P('Section 3.3: Noise Schedule'), src('nichol2021improved', 'Section 3.2: Improving the Noise Schedule')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(89e6, P('App. A, Table 7: Real Pour, Spread, Mug Flip rows', '#D-Params: diffusion network number of parameters in millions'), {
      asReported: '67M + 22M',
      confidence: 'medium',
      note: 'Sum of the CNN diffusion network (67M) and vision encoder (22M) used in the real-world tasks. The simulation rows of Table 7 list a 256M diffusion network with the same 22M encoder; Table 8 sizes the transformer variant.',
    }),
  },
  inference: {
    controlHz: reported(10, [
      P('§6.1', 'Diffusion Policy predicts robot commands at 10 Hz'),
      C('eval_real_robot.py: --frequency', 'default=10, type=float, help="Control frequency in Hz."'),
    ], { note: 'UR5 setup. The robot linearly interpolates the 10 Hz commands to 125 Hz (§6.1, App. D).' }),
    chunk: reported(16, [
      P('App. A, Table 7: Tp', 'Tp: action prediction horizon'),
      C('diffusion_policy/config/train_diffusion_unet_real_image_workspace.yaml: horizon', 'horizon: 16'),
    ]),
    executeSteps: reported(8, [
      P('App. A, Table 7: Ta', 'Ta: action horizon'),
      C('diffusion_policy/config/train_diffusion_unet_real_image_workspace.yaml: n_action_steps', 'n_action_steps: 8'),
    ], { note: 'Ta = 8 for real Pour, Spread and Mug Flip; real Push-T uses 6, the default steps_per_inference in eval_real_robot.py.' }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2303.04137',
    code: 'https://github.com/real-stanford/diffusion_policy',
    weights: 'https://diffusion-policy.cs.columbia.edu/data/experiments/',
    license: reported('MIT', C('LICENSE', 'MIT License')),
    video: {
      url: "https://www.youtube.com/watch?v=Is2UBZIVDQQ",
      title: "Diffusion Policy Controlling Robots - Part 1",
      channel: "West Coast Machine Learning",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
