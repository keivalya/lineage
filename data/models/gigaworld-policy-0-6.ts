import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ma2026gigaworldpolicy06', locator, quote)

export default defineModel({
  id: 'gigaworld-policy-0-6',
  name: 'GigaWorld-Policy-0.6',
  aliases: ['GigaWorld Policy 0.6'],
  org: ['gigaai', 'tsinghua'],
  date: reported('2026-11-30', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'aux-video-objective', actionEncoding: 'separate-head' }],
      P('§3.4.2', 'No future video needs to be generated during action inference'),
    ),
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3.2.4', 'We train the visual and action branches with flow matching')),
    backbone: reported(
      { family: 'video-generation', name: 'Wan2.2-TI2V-5B', ref: 'wan2-2-5b' },
      P('§4.1', 'GigaWorld-Policy-0.6 is built on the Wan2.2-TI2V-5B diffusion Transformer'),
    ),
  },
  summary: 'Action-centered mixture-of-transformers WAM unifying human egocentric hand motion and robot demonstrations in a 94D action space with speed-conditioned execution.',
  delta: 'Adds a 94D unified human-robot dexterous action space and temporally scaled speed conditioning on a Wan2.2-5B backbone.',
  inference: {
    chunk: reported(32, P('§4.1', 'we use an action chunk length of H=32')),
  },
  lineage: [
    {
      parent: 'gigaworld-policy-0-5',
      relation: 'successor',
      delta: 'Extends action-centered MoT world-action modeling to human-video dexterous retargeting and adaptive execution speed.',
      sources: [P('§1'), P('§3.1')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 65,
      trials: 80,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      claim: 'Achieves 65.0% average complete-task success and 87.5% progress score across four real-world dexterous manipulation tasks.',
      sources: [P('§4.2.2', 'average PS of 87.5% and an average SR of 65.0%')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2611.40739',
    project: 'https://open-gigaai.github.io/giga-world-policy/',
  },
  lastVerified: '2026-12-12',
})
