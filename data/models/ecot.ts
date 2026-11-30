import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zawalski2024ecot', locator, quote)

export default defineModel({
  id: 'ecot',
  name: 'ECoT',
  aliases: ['Embodied Chain-of-Thought'],
  org: ['uc-berkeley', 'stanford'],
  date: reported('2024-07-11', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'discrete-bins', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Prismatic-7B', ref: 'prismatic-7b' }, P('§3')),
    reasoning: reported(['embodied-cot', 'subtask-prediction'], P('§3')),
  },
  summary: 'Trains an OpenVLA policy to autoregressively emit plans, subtasks, gripper positions, and bounding boxes before predicting robot actions.',
  lineage: [
    { parent: 'openvla', relation: 'built-on', delta: 'Adds structured embodied chain-of-thought reasoning tokens before action decoding.', sources: [P('§3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2407.08693',
    video: {
      url: "https://www.youtube.com/watch?v=bWXUs9ngS7E",
      title: "Embodied Chain-of-Thought Reasoning vision-language-action model to generate reasoning steps",
      channel: "Mani rajan",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
