import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhou2026touchwam', locator, quote)

export default defineModel({
  id: 'touchwam',
  name: 'TouchWAM',
  aliases: ['Tactile Dexterous World Action Model'],
  org: ['hit', 'phanes-ai'],
  date: reported('2026-12-06', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('Abstract', 'augments a video-action diffusion backbone with a tactile flow stream to jointly predict'),
    ),
    actionRep: reported(
      { primary: 'flow-matching', also: ['joint-video-action'] },
      P('§4.1', 'denoises a chunk of H=32 actions in the 80-dimensional action space'),
    ),
    backbone: reported(
      { family: 'video-generation', name: 'Wan2.2-TI2V-5B', ref: 'wan2-2-5b' },
      P('§4.1', 'video stream is a pre-trained latent video diffusion Transformer, Wan2.2 TI2V-5B'),
    ),
  },
  summary: 'Tactile dexterous world-action model coupling Wan2.2-5B, a 1B action expert, a tactile flow stream, and a reactive tactile reflex across 8,048 hours of unified data.',
  delta: 'Adds unified cross-sensor tactile latents, human-video touch estimation, and an intra-chunk tactile reflex loop to MoT WAMs.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(6_000_000_000, P('§4.1', 'Wan2.2 TI2V-5B, with 30 layers of width 3072 and 5.0 B parameters'), {
      asReported: '5.0B + 1.0B',
      confidence: 'medium',
      note: '5.0B video stream plus 1.0B action stream (§4.1); excludes the lightweight width-256 tactile flow stream and reflex module.',
    }),
  },
  inference: {
    controlHz: reported(30, P('§5.2', 'runs in BF16 with asynchronous real-time chunking at a target control rate of 30 Hz')),
    chunk: reported(32, P('§5.2', 'Each prediction contains 32 actions, of which the robot normally executes 16')),
    executeSteps: reported(16, P('§5.2', 'Each prediction contains 32 actions, of which the robot normally executes 16')),
    async: reported(true, P('§5.2', 'runs in BF16 with asynchronous real-time chunking at a target control rate of 30 Hz')),
  },
  lineage: [
    {
      parent: 'vpp-2',
      relation: 'inspired-by',
      delta: 'Extends scalable video-action world models to unified multi-sensor tactile latents and multi-fingered dexterous hands.',
      sources: [P('§1', 'Scalable WAMs such as OpenWAM, VPP2, MotuBrain, InternW0-Δ and SANA-Robot')],
    },
    {
      parent: 'internw0-delta',
      relation: 'inspired-by',
      delta: 'Builds on MoT video-action pretraining by adding a dedicated tactile flow stream and reactive reflex.',
      sources: [P('§1')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 60.1,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      claim: 'Reaches 60.1% average success across ten real-world tactile dexterous manipulation tasks versus 45.8% for the strongest baseline.',
      sources: [P('Abstract', 'On ten real-world tasks, TouchWAM reaches 60.1% average success')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.09653',
    code: 'https://github.com/PhanesAI/TouchWAM',
    weights: 'https://huggingface.co/collections/PHANES-AI/touchwam-models',
  },
  lastVerified: '2026-12-12',
})
