import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2026nativelam', locator, quote)

export default defineModel({
  id: 'native-lam',
  name: 'Native LAM / PAWlicy',
  aliases: ['Native LAM', 'PAWlicy', 'World Models as Native Latent Action Models'],
  org: ['sensetime', 'ntu', 'ace-robotics'],
  date: reported('2026-11-23', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'latent-action', also: ['vla'] },
    actionRep: reported(
      { primary: 'flow-matching', also: ['latent-actions'] },
      P('§3.3', 'Both experts are trained with flow matching'),
    ),
    backbone: reported(
      { family: 'video-generation', name: 'Kairos 3.1 4B (Native LAM teacher)' },
      P('§3.1', 'pretrained video diffusion transformer, the publicly released Kairos 3.1 4B robot world model'),
    ),
  },
  summary: 'Turns a pretrained video world model into a native latent action model via dynamics registers and counterfactual pairs, serving as a dynamics teacher for the 3.8B PAWlicy VLA.',
  delta: 'Extracts compact latent actions directly from one pretrained video world model without training a separate IDM/FDM from scratch.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(3_800_000_000, P('Abstract', 'With a 3.8B model, PAWlicy reaches a 93.6% average success rate on RoboTwin 2.0'), {
      asReported: '3.8B',
      note: 'PAWlicy VLA policy (3.8B); the frozen Native LAM teacher is built on the Kairos 3.1 4B video world model (§3.1).',
    }),
  },
  lineage: [
    {
      parent: 'lapa',
      relation: 'inspired-by',
      delta: 'Replaces a scratch-trained VQ IDM/FDM with a pretrained video DiT operated in dual IDM/FDM modes via dynamics registers.',
      sources: [P('§2', 'LAPA and Moto quantize it into tokens')],
    },
    {
      parent: 'pi05',
      relation: 'inspired-by',
      delta: 'Pretrains a three-expert flow-matching VLA on native latent actions from large-scale video without generating video at inference.',
      sources: [P('§3.3'), P('§4.3, Table 3')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 83.4,
      trials: 60,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'PAWlicy',
      claim: 'AgileX NERO reaches 76.7% on Stack Three Blocks and 90.0% on Put Shoes in Box over 30 trials each.',
      sources: [P('§4.3, Table 4')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.30898',
    project: 'https://pawteam-eai.github.io/native-lam/',
  },
  lastVerified: '2026-12-12',
})
