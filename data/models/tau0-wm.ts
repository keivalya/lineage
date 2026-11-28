import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhou2026tau0wm', locator, quote)
const H = (locator: string, quote?: string) => src('sii2026tau0wmcard', locator, quote)

export default defineModel({
  id: 'tau0-wm',
  name: 'τ0-WM',
  aliases: ['tau0-WM', 'tau-0-wm', 'τ0-World Model', 'tau zero world model'],
  org: ['shanghai-innovation-institute', 'agibot'],
  date: reported('2026-05-31', P('arXiv v1'), { note: 'The sii-research/tau-0-wm weights repository was created on 2026-05-30.' }),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('Fig. 2', 'a shared video backbone and an Action DiT branch coupled through cross-attention'),
      { note: 'The video action model jointly predicts future visual latents and continuous action chunks; a separate simulator interface scores candidates.' },
    ),
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§IV-C', 'VAM applies flow matching [30] to both future video latents and action chunks')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.2-TI2V-5B', ref: 'wan2-2-5b' }, P('§IV-B', 'VAM is instantiated from Wan2.2-TI2V-5B')),
  },
  summary:
    'Video-action world model on Wan2.2-TI2V-5B that jointly predicts multi-view future latents and action chunks, then ranks candidate chunks with an action-conditioned video simulator.',
  inference: {
    chunk: reported(30, P('App. A2', 'using fixed-length action chunks of 30')),
    planning: reported(
      { kind: 'sample-and-rank', scorer: 'world-model' },
      P('§I', 'The model first samples multiple action chunks from VAM and ranks them'),
      { note: 'Low-confidence candidates are rolled out by the action-conditioned video simulator and scored by predicted dense rewards (§VI).' },
    ),
  },
  links: {
    paper: 'https://arxiv.org/abs/2606.01027',
    project: 'https://tau0-wm.github.io/',
    code: 'https://github.com/sii-research/tau-0-wm',
    weights: 'https://huggingface.co/sii-research/tau-0-wm',
    license: reported('Apache-2.0', H('model card: license', 'license: apache-2.0')),
  },
  lastVerified: '2026-11-28',
})
