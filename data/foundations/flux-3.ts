import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('bfl2026flux3', locator, quote)

export default defineFoundation({
  id: 'flux-3',
  name: 'FLUX 3',
  aliases: ['FLUX.3'],
  org: ['black-forest-labs'],
  date: reported('2026-07-23', P('FLUX 3 announcement blog')),
  family: 'unified-multimodal',
  summary: 'Black Forest Labs natively multimodal diffusion-transformer foundation model spanning image, video, audio, and physical action; base backbone for FLUX 3 Action.',
  parents: [
    { parent: 'dit', relation: 'built-on', sources: [P('FLUX 3 unified diffusion transformer overview')] },
    { parent: 'flow-matching-2022', relation: 'built-on', sources: [P('FLUX 3 Self-Flow multimodal objective')] },
  ],
  links: {
    paper: 'https://bfl.ai/blog/flux-3',
    video: {
      url: "https://www.youtube.com/watch?v=p149eV5DMv8",
      title: "FLUX 3 Image Just Dropped: Deep Dive w/ Black Forest Labs",
      channel: "Oxen",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
