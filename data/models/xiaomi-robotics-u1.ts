import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2026xiaomiroboticsu1', locator, quote)

export default defineModel({
  id: 'xiaomi-robotics-u1',
  name: 'Xiaomi-Robotics-U1',
  aliases: ['XR-U1', 'U1'],
  org: ['xiaomi'],
  date: reported('2026-12-01', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'world-model-adjacent', also: [] },
    backbone: reported(
      { family: 'unified-multimodal', name: 'Emu3.5 (34B)' },
      P('App. A.1', 'Initialized from Emu3.5, U1 uses a 64-layer decoder-only Transformer'),
    ),
    adjacentRole: reported(['data-generator'], P('§1', 'Generative data augmentation can broaden visual coverage without collecting new trajectories')),
  },
  summary: '34B autoregressive multi-view embodied editor and state-conditioned scene generator refined with VLM-rewarded GRPO to augment manipulation policy training.',
  delta: 'Replaces depth-conditioned transfer with direct RGB multi-view editing and state-conditioned synthesis for policy data augmentation.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(34_000_000_000, P('Abstract', 'Xiaomi-Robotics-U1, a 34B-parameter autoregressive model for embodied multi-view editing'), {
      asReported: '34B',
    }),
  },
  lineage: [
    {
      parent: 'xiaomi-robotics-1',
      relation: 'inspired-by',
      delta: 'Generates multi-view edited demonstrations that raise XR-1 real-robot OOD success from 11.1% to 82.2%.',
      sources: [P('Abstract', 'Co-training XR-1 policies with edited observations without downstream filtering raises OOD success')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 82.2,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      claim: 'Co-training Xiaomi-Robotics-1 with U1-edited observations lifts real-robot OOD success from 11.1% to 82.2% across five tasks.',
      sources: [P('Abstract', 'from 11.1% to 82.2% across five real-robot tasks')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.01730',
    project: 'https://robotics.xiaomi.com/xiaomi-robotics-u1.html',
  },
  lastVerified: '2026-12-12',
})
