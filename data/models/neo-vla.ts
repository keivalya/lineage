import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('fan2026from', locator, quote)
const H = (locator: string, quote?: string) => src('fan2026neovlacard', locator, quote)

export default defineModel({
  id: 'neo-vla',
  name: 'NEO-VLA',
  aliases: ['NEO VLA', 'Native VLA'],
  org: ['ntu', 'sensetime'],
  date: reported('2026-11-04', P('arXiv v1'), { note: 'The weepiess2383/NEO-VLA weights repository was created on 2026-11-01.' }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('Abstract', 'allowing a flow-matching action expert to draw from')),
    backbone: reported({ family: 'vlm', name: 'NEO encoder-free 2B vision-language backbone' }, P('§3.1', 'the 40-layer encoder-free vision-language backbone with 2B parameters')),
  },
  summary:
    'Encoder-free VLA whose native 2B vision-language backbone embeds pixels with light patch convolutions, letting a flow-matching action expert read visual features at several depths.',
  inference: {
    chunk: reported(30, P('§3.4'), {
      confidence: 'medium',
      note: 'Each target holds a 2×30×26 arm chunk and a 30×8 body chunk, read here as 30 action steps.',
    }),
    denoiseSteps: reported(10, P('§3.4', 'using 10 Euler steps')),
    planning: na(),
  },
  lineage: [
    {
      parent: 'pi0',
      relation: 'inspired-by',
      delta: 'Keeps the separate flow-matching action expert but drops the pretrained vision encoder for a native encoder-free backbone.',
      sources: [P('§3.4', 'Following Black et al. (2024), NEO-VLA uses a separate action expert')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.06918',
    project: 'https://www.lmms-lab.com/posts/neo_vla/',
    code: 'https://github.com/EvolvingLMMs-Lab/NEO',
    weights: 'https://huggingface.co/weepiess2383/NEO-VLA',
    license: reported('Apache-2.0', H('model card metadata: license', 'apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=fV2aDF2XNMM",
      title: "NEO-VLA: Encoder-Free Robot Action Policies",
      channel: "AI Research Roundup",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
