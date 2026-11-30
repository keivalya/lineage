import { defineModel, reported, src } from '@/schema/define'

/** RT-2 built on PaLM-E 12B. Table numbers follow the arXiv HTML view (PDF numbers in brackets). */
const P = (locator: string, quote?: string) => src('brohan2023rt2', locator, quote)
const W = (locator: string, quote?: string) => src('brohan2023rt2project', locator, quote)

export default defineModel({
  id: 'rt-2-palm-e',
  name: 'RT-2-PaLM-E',
  aliases: ['RT-2-PaLM-E-12B', 'RT2-PaLM-E'],
  org: ['google-deepmind'],
  date: reported('2023-07-28', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3.2', 'we simply overwrite the 256 least frequently used tokens')),
    backbone: reported({ family: 'vlm', name: 'PaLM-E 12B', ref: 'palm-e-12b' }, P('§4', 'RT-2-PaLM-E is built from 12B PaLM-E')),
  },
  summary:
    'RT-2 variant co-fine-tuned from the 12B PaLM-E model, encoding actions by overwriting 256 rarely used tokens; a chain-of-thought fine-tune writes a plan before acting.',
  delta: 'Swaps PaLI-X 55B for 12B PaLM-E, overwrites 256 rarely used tokens as action bins, and weights robot data at about 66% instead of 50%.',
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 93,
      setting: 'in-distribution',
      reportedBy: 'authors',
      claim: 'Succeeded on 93% of seen RT-1 training tasks, versus 92% for RT-1 and 91% for RT-2-PaLI-X.',
      sources: [P('Table 6 (HTML; PDF Table 4)')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 62,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Averaged 62% over unseen objects, backgrounds and environments, matching RT-2-PaLI-X and roughly doubling RT-1 at 32%.',
      sources: [P('Table 6 (HTML; PDF Table 4)'), P('§4.1')],
      note: 'Footnote: PaLM-E-12B pretraining includes robot images for high-level VQA planning, though none with low-level actions.',
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 40,
      setting: 'zero-shot',
      reportedBy: 'authors',
      claim: 'Averaged 40% on emergent symbol, reasoning and person-recognition instructions, versus 60% for RT-2-PaLI-X and 17% for RT-1.',
      sources: [P('Table 7 (HTML; PDF Table 5)')],
      note: 'Highest of all models on the math group (35%).',
    },
  ],
  lineage: [
    {
      parent: 'rt-2',
      relation: 'variant',
      delta: 'Swaps PaLI-X 55B for 12B PaLM-E, overwrites 256 rarely used tokens as action bins, and weights robot data at about 66% instead of 50%.',
      sources: [
        P('§3.1', 'We will refer to vision-language-action versions of these models as RT-2-PaLI-X and RT-2-PaLM-E'),
        P('App. B', 'weights the robotics dataset to be about 66% of the training mixture'),
      ],
    },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(12e9, P('§4', 'RT-2-PaLM-E is built from 12B PaLM-E'), { asReported: '12B' }),
  },
  inference: {
    chunk: reported(1, W('Approach Overview', 'the robot action at the particular time step'), {
      confidence: 'medium',
      note: 'One tokenized action per query, as for every RT-2 variant.',
    }),
    executeSteps: reported(1, W('Approach Overview', 'the robot action at the particular time step'), {
      confidence: 'medium',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2307.15818',
    project: 'https://robotics-transformer2.github.io/',
    video: {
      url: "https://www.youtube.com/watch?v=o5ONDdbReAA",
      title: "Yevgen Chebotar: RT-2- Vision-Language-Action Models Transfer Web Knowledge to Robotic Control",
      channel: "Montreal Robotics",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
