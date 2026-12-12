import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('yu2026steers1', locator, quote)

export default defineModel({
  id: 'steer-s1',
  name: 'Steer-S1',
  aliases: ['Steer S1'],
  org: ['hkust', 'tencent', 'jilin-university'],
  date: reported('2026-12-09', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['hierarchical-system'] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head' }],
      P('§3.2', 'It jointly generates an action chunk A_t and a future video V_t'),
    ),
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3.3', 'train the video and action branches with a joint flow-matching objective')),
    backbone: reported(
      { family: 'video-generation', name: 'Wan2.2-TI2V-5B', ref: 'wan2-2-5b' },
      P('§3.2.1', 'coupling a Wan2.2-TI2V-5B video backbone with a dedicated action expert'),
    ),
    control: reported('hierarchical-language', P('§3.5', 'pair Steer-S1 (System 1) with a foundation VLM (System 2)')),
  },
  summary: 'Steerable MoT world-action model pretrained on 6,500 hours of SteerData using Guidance Progress Modeling to follow external VLM subtasks, boxes, and 2D paths.',
  delta: 'Makes external spatial and subtask steering an explicit pretraining objective via Guidance Progress Modeling in future frames.',
  inference: {
    latencyMs: reported(150, P('§5', 'Steer-S1 predicts an action chunk in about 150 ms'), {
      asReported: '~150 ms',
      confidence: 'medium',
    }),
  },
  lineage: [
    {
      parent: 'pi07',
      relation: 'inspired-by',
      delta: 'Extends steerable subtask and visual guidance into joint video-action world-model pretraining with Guidance Progress Modeling.',
      sources: [P('§2', 'shows how subtask prompts and visual subgoals can steer a generalist policy')],
    },
    {
      parent: 'vpp',
      relation: 'inspired-by',
      delta: 'Pairs a Wan2.2-5B video backbone with a separate MoT action expert conditioned on spatial guidance.',
      sources: [P('§2'), P('§3.2.1')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 92.5,
      trials: 80,
      setting: 'zero-shot',
      reportedBy: 'authors',
      variant: 'S2+S1 (GPT-6.2 Sol)',
      claim: 'Averages 92.5% full-task success across four reasoning and in-context learning tasks on real XTrainer2 robots.',
      sources: [P('§4.2, Table 4')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.15277',
    project: 'https://hanyangyu1021.github.io/Steer-S1/',
    code: 'https://github.com/hanyangyu1021/Steer-S1',
  },
  lastVerified: '2026-12-12',
})
