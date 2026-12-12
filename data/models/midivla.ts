import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhao2026midivla', locator, quote)

export default defineModel({
  id: 'midivla',
  name: 'MiDiVLA',
  aliases: ['Multi-Scale Decoupled Latent Actions VLA'],
  org: ['hit', 'ntu', 'tsinghua'],
  date: reported('2026-12-10', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'latent-action', also: ['vla'] },
    actionRep: reported(
      { primary: 'latent-actions', also: ['discrete-bins'] },
      P('§IV-E', 'autoregressively pretrained to predict these latent action tokens from image and language inputs'),
    ),
    backbone: reported(
      { family: 'unified-multimodal', name: 'LWM-Chat-1M (7B)', ref: 'lwm-7b' },
      P('§IV-E', 'train a vision-language-action model on top of a frozen VQGAN visual tokenizer and a LWM-Chat-1M'),
    ),
  },
  summary: 'Latent-action VLA pretraining framework using multi-scale residual quantization with a coarsest-scale degeneration constraint and temporal composition to prevent appearance leakage from internet videos.',
  delta: 'Concentrates transferable motion into the coarsest quantization scale via a degeneration constraint and additive temporal composition.',
  lineage: [
    {
      parent: 'lapa',
      relation: 'built-on',
      delta: 'Replaces single-scale VQ latent actions with multi-scale decoupled quantization and degeneration bottlenecking on the same LWM-Chat-1M backbone.',
      sources: [P('§VI-A', 'LAPA, UniVLA, and MiDiVLA all share the same backbone and tokenizer')],
    },
    {
      parent: 'univla',
      relation: 'inspired-by',
      delta: 'Addresses appearance leakage in latent action pretraining through multi-scale bottlenecking rather than language-conditioned IDM.',
      sources: [P('§II-B', 'UniVLA incorporates language conditioning into the IDM to better disentangle task-relevant motion')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 61.7,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      claim: 'With EgoDex pretraining, improves average real-world Franka Research 3 success across four tasks from 38.7% to 61.7%.',
      sources: [P('Abstract', 'from 38.7% to 61.7% on the Franka tasks')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.16918',
    project: 'https://weiyu0726.github.io/midivla/',
  },
  lastVerified: '2026-12-12',
})
