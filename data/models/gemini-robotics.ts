import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('gdm2025geminirobotics', locator, quote)

export default defineModel({
  id: 'gemini-robotics',
  name: 'Gemini Robotics',
  aliases: ['Gemini Robotics 1', 'Gemini-Robotics'],
  org: ['google-deepmind'],
  date: reported('2025-03-25', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: undisclosed({ checked: [P('§2')] }),
    backbone: reported({ family: 'unified-multimodal', name: 'Gemini 2.0', ref: 'gemini-2-0' }, P('§2')),
  },
  summary: 'Google DeepMind vision-language-action model built on Gemini 2.0 for dexterous bimanual manipulation and rapid adaptation.',
  delta: 'Replaces PaLI-X with Gemini 2.0 and pairs embodied reasoning with low-latency continuous action decoding.',
  inference: {
    controlHz: reported(50, P('§3.1', 'the effective control frequency is 50Hz'), {
      asReported: '50Hz',
      note: 'Effective rate from executing several actions per chunk; end-to-end latency from observations to action chunks is about 250 ms (§3.1). Chunk length is not stated.',
    }),
  },
  lineage: [{ parent: 'rt-2', relation: 'successor', delta: 'Moves Google DeepMind VLA lineage from PaLI-X to Gemini 2.0.', sources: [P('§1')] }],
  links: {
    paper: 'https://arxiv.org/abs/2503.20020',
    video: {
      url: "https://www.youtube.com/watch?v=fXiKQk-IzqQ",
      title: "Fall 2025 GRASP on Robotics - Jie Tan, Google DeepMind",
      channel: "GRASP Lab",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
