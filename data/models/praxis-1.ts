import { defineModel, reported, src } from '@/schema/define'

const R = (locator: string, quote?: string) => src('runway2026praxis1', locator, quote)
const T = (locator: string, quote?: string) => src('runway2026praxis1tech', locator, quote)
const N = (locator: string, quote?: string) => src('runway2026praxis1release', locator, quote)
const H = (locator: string, quote?: string) => src('runway2026praxis1card', locator, quote)

export default defineModel({
  id: 'praxis-1',
  name: 'Praxis-1',
  aliases: ['Runway Praxis-1', 'Praxis 1'],
  org: ['runway'],
  date: reported('2026-09', R('header', 'Research · September 2026'), { note: 'Open weights were released on 2026-11-11.' }),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      T('§2.3 table: Objective', 'Rectified flow on both streams'),
      { note: 'A separate 16-layer, ~314M action expert reads the video backbone while both streams are denoised (§2.2).' },
    ),
    actionRep: reported({ primary: 'joint-video-action', also: [] }, T('§2.3 table: Sampler', '2 joint Euler steps over video and actions')),
    backbone: reported({ family: 'video-generation', name: "Runway video foundation model (27B MoE DiT)" }, T('§2.1', "Praxis-1 is built on Runway's video foundation model")),
  },
  summary:
    'Open-weight 27B mixture-of-experts video diffusion world action model whose small action expert reads the video backbone to predict 1.6-second action chunks.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(27.2e9, [T('§2.3 table: Size', '27.2B parameters in total'), H('safetensors metadata: total')], {
      asReported: '27.2B',
      note: 'The runwayml/praxis-1-base checkpoint holds 27,202,277,040 parameters. The backbone has 26.9B parameters, about 2.8B active per token.',
    }),
  },
  inference: {
    chunk: reported(24, T('§2.3 table: Chunk', '24 rows = 1.6 s at 15 Hz')),
    executeSteps: reported(24, T('§2.3 table: Chunk', 'executed in full')),
    controlHz: reported(15, T('§2.3 table: Chunk', '24 rows = 1.6 s at 15 Hz')),
    denoiseSteps: reported(2, T('§2.3 table: Sampler', '2 joint Euler steps over video and actions')),
  },
  links: {
    project: 'https://runway.com/research/introducing-praxis-1',
    code: 'https://github.com/runwayml/praxis-1-oss',
    weights: 'https://huggingface.co/runwayml/praxis-1-base',
    license: reported('Apache-2.0', N('body', 'is now available to everyone with open weights under the Apache 2.0 license')),
    video: {
      url: "https://www.youtube.com/watch?v=sXiLq_3TaAI",
      title: "Introducing Praxis-1 | Runway",
      channel: "Runway",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
