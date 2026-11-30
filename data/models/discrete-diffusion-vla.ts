import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liang2025discretediffusionvla', locator, quote)
const C = (locator: string, quote?: string) => src('liang2025discretediffusionvlacode', locator, quote)

export default defineModel({
  id: 'discrete-diffusion-vla',
  name: 'Discrete Diffusion VLA',
  aliases: ['DD-VLA'],
  org: ['shanghai-ai-lab'],
  date: reported('2025-08-27', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
  },
  summary: 'Replaces left-to-right action token decoding with iterative masked discrete diffusion over quantized action chunks inside a unified VLM.',
  lineage: [{ parent: 'openvla', relation: 'built-on', delta: 'Swaps autoregressive action decoding for parallel masked discrete diffusion.', sources: [P('§3')] }],
  inference: {
    chunk: reported(8, [
      P('App. B', 'We choose action chunk size H as 8 for both LIBERO and SimplerEnv-Fractal'),
      C('prismatic/vla/constants.py: LIBERO_CONSTANTS.NUM_ACTIONS_CHUNK', '"NUM_ACTIONS_CHUNK": 8'),
    ], { note: 'SimplerEnv-Bridge uses 3 (App. B); the real AgileX robot uses 12 (§4.6).' }),
    controlHz: reported(9.69, P('§4.6', 'The control frequency of 9.69 Hz on a single RTX 4090'), {
      confidence: 'medium',
      note: 'Real AgileX Cobot Magic setup with 12-step chunks. Table 9 lists the same number as Latency (Hz), so it may be an inference rate rather than the rate actions reach the robot.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2508.20072',
    code: 'https://github.com/Liang-ZX/DiscreteDiffusionVLA',
    license: reported('All rights reserved', C('LICENSE', 'All Rights Reserved'), {
      note: 'Custom LICENSE on the libero branch restricts use to invited collaborators and forbids redistribution.',
    }),
    video: {
      url: "https://www.youtube.com/watch?v=TX8TypchN2g",
      title: "Discrete Diffusion VLA (Aug 2025)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
