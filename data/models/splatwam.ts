import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('lu2026splatwam', locator, quote)

export default defineModel({
  id: 'splatwam',
  name: 'SplatWAM',
  aliases: ['Splatting World Action Model', 'SplatWAM-P'],
  org: ['university-of-surrey', 'locus-robotics'],
  date: reported('2026-11-24', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'predictive-features', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('§3.3', 'reuses the predictive world-model backbone and jointly optimizes it with SplatWAM-P'),
    ),
    actionRep: reported(
      { primary: 'flow-matching', also: [] },
      P('Abstract', 'SplatWAM-P, a lightweight flow-matching policy head jointly trained with the dynamics model'),
    ),
    backbone: reported(
      { family: 'vision-encoder', name: 'VGGT + 3D Gaussian Dynamics Transformer' },
      P('§3.1', 'A VGGT backbone, fine-tuned on our data, encodes the unposed context views'),
    ),
  },
  summary: 'Generative 3D world action model learning action-conditioned dynamics directly over compact 3D Gaussian primitives for ~80 FPS novel-view imagination and flow-matching control.',
  delta: 'Replaces 2D pixel or latent world states with explicit rasterizable 3D Gaussian primitives supervised by differentiable rendering.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(1_000_000_000, P('Abstract', 'On LIBERO, our ~1B model outperforms WorldVLA (~7B)'), {
      asReported: '~1B',
      confidence: 'medium',
    }),
  },
  lineage: [
    {
      parent: 'worldvla',
      relation: 'inspired-by',
      delta: 'Predicts explicit 3D Gaussian scene primitives directly rather than 2D autoregressive image tokens.',
      sources: [P('§2.2', 'WorldVLA unifies a VLA and an image world model in one autoregressive model')],
    },
    {
      parent: 'vpp',
      relation: 'inspired-by',
      delta: 'Reuses a 3D Gaussian predictive dynamics backbone with a lightweight flow-matching policy head.',
      sources: [P('§2.2', 'Video Prediction Policy conditions an inverse-dynamics policy on the future representations')],
    },
  ],
  evals: [
    {
      benchmark: 'libero',
      protocol: 'libero/spatial',
      metric: 'success-rate',
      value: 92.6,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'no robot pretraining',
      conditions: { training: 'per-suite' },
      sources: [P('§4.2, Table 4'), P('§4', 'trained on each suite demonstrations following OpenVLA evaluation protocol')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/object',
      metric: 'success-rate',
      value: 99,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'no robot pretraining',
      conditions: { training: 'per-suite' },
      sources: [P('§4.2, Table 4')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/goal',
      metric: 'success-rate',
      value: 92.7,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'no robot pretraining',
      conditions: { training: 'per-suite' },
      sources: [P('§4.2, Table 4')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/long',
      metric: 'success-rate',
      value: 84.7,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'no robot pretraining',
      conditions: { training: 'per-suite' },
      sources: [P('§4.2, Table 4')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/avg-4-suites',
      metric: 'success-rate',
      value: 92.3,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'no robot pretraining',
      conditions: { training: 'per-suite' },
      sources: [P('§4.2, Table 4')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.33467',
    project: 'https://frankcholula.com/splatwam',
  },
  lastVerified: '2026-12-12',
})
