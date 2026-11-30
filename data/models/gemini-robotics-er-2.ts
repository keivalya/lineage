import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string) => src('gdm2026geminirobotics2', locator)

export default defineModel({
  id: 'gemini-robotics-er-2',
  name: 'Gemini Robotics-ER 2',
  aliases: ['Gemini Robotics ER 2'],
  org: ['google-deepmind'],
  date: reported('2026-07-30', B('Announcement')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: undisclosed({ checked: [B('Overview')] }),
    backbone: undisclosed({ checked: [B('Overview')] }),
    reasoning: reported(['embodied-cot', 'subtask-prediction'], B('Overview')),
  },
  summary: 'Second-generation Gemini Robotics embodied reasoning model that plans long-horizon tasks and directs Gemini Robotics 2 policies across whole-body humanoids.',
  lineage: [
    { parent: 'gemini-robotics-er', relation: 'successor', delta: 'Upgrades embodied spatial reasoning to direct whole-body humanoid policies and multi-robot workflows.', sources: [B('Overview')] },
  ],
  links: {
    project: 'https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/',
    video: {
      url: "https://www.youtube.com/watch?v=Ir557r0vckY",
      title: "Gemini Robotics ER 2.0 Journal Club",
      channel: "Google Researcher Groups",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
