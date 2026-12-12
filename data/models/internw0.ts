import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('cai2026internw0', locator, quote)

export default defineModel({
  id: 'internw0',
  name: 'InternW0',
  aliases: ['InternW-0'],
  org: ['shanghai-ai-lab'],
  date: reported('2026-09-23', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('§2.1', 'predictive video modeling and action generation operate at different temporal scales'),
    ),
    actionRep: reported(
      { primary: 'flow-matching', also: ['joint-video-action'] },
      P('Abstract', 'jointly learns future visual dynamics and continuous robot control through flow matching'),
    ),
    backbone: reported(
      { family: 'video-generation', name: 'Video-DiT (Wan VAE + DINOv3)' },
      P('§2.1', 'video frames are encoded by a frozen Wan VAE, current observations by frozen DINOv3'),
    ),
  },
  summary: 'Asymmetric MoT physical world model reusing cached Video-DiT K/V context via an observation-conditioned chunk editor for 16.47 Hz asynchronous flow-matching control.',
  delta: 'Decouples slower Video-DiT future prediction from fast DINOv3-guided action chunks via an observation-conditioned chunk K/V editor.',
  inference: {
    chunk: reported(16, P('§4.2', 'use a 64-step action horizon divided into four 16-step chunks'), {
      note: '64-step overall horizon split into four 16-step action chunks (§4.2).',
    }),
    latencyMs: reported(60.73, P('§6.1', 'reduces critical-path action-generation latency to 60.73 ms, policy update rate of 16.47 Hz'), {
      asReported: '60.73 ms',
    }),
    hardware: reported('NVIDIA RTX 5090D', P('§6.1', 'All latency measurements are performed on the same RTX 5090D hardware')),
    async: reported(true, P('§6.2', 'decouples low-frequency world prediction from high-frequency action generation')),
  },
  lineage: [
    {
      parent: 'motus',
      relation: 'inspired-by',
      delta: 'Replaces synchronous MoT video-action updates with asynchronous duplex inference and observation-conditioned chunk K/V editing.',
      sources: [P('§1'), P('§6.1')],
    },
    {
      parent: 'internvla-a1-5',
      relation: 'inspired-by',
      delta: 'Extends Shanghai AI Lab embodied models from latent foresight VLAs to a full asymmetric physical world-action model.',
      sources: [P('§1')],
    },
  ],
  evals: [
    {
      benchmark: 'libero',
      protocol: 'libero/spatial',
      metric: 'success-rate',
      value: 99.4,
      trials: 500,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      conditions: { training: 'not-stated' },
      sources: [P('§4.1, Table 2')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/object',
      metric: 'success-rate',
      value: 99.4,
      trials: 500,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      conditions: { training: 'not-stated' },
      sources: [P('§4.1, Table 2')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/goal',
      metric: 'success-rate',
      value: 98.6,
      trials: 500,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      conditions: { training: 'not-stated' },
      sources: [P('§4.1, Table 2')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/long',
      metric: 'success-rate',
      value: 97,
      trials: 500,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      conditions: { training: 'not-stated' },
      sources: [P('§4.1, Table 2')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/avg-4-suites',
      metric: 'success-rate',
      value: 98.6,
      trials: 2000,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      conditions: { training: 'not-stated' },
      sources: [P('§4.1, Table 2')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2609.27656',
    project: 'https://internrobotics.github.io/internw0',
  },
  lastVerified: '2026-12-12',
})
