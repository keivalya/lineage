import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string) => src('gdm2026geminirobotics2', locator)

export default defineModel({
  id: 'gemini-robotics-2',
  name: 'Gemini Robotics 2',
  aliases: ['Gemini Robotics 2.0'],
  org: ['google-deepmind'],
  date: reported('2026-07-30', B('Announcement')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: undisclosed({ checked: [B('Overview')] }),
    backbone: undisclosed({
      checked: [B('Full post, including the Gemini Robotics 2, ER 2 and On-Device 2 descriptions')],
      note: 'The announcement names no foundation model for the VLA. The earlier Gemini 2.5 value had no support in it.',
    }),
  },
  summary: 'Second-generation Gemini Robotics VLA paired with Embodied Reasoning 2 for whole-body humanoid control and multi-robot coordination.',
  delta: 'Extends Gemini Robotics from tabletop bimanual arms to whole-body humanoid loco-manipulation and simultaneous thinking.',
  lineage: [{ parent: 'gemini-robotics', relation: 'successor', delta: 'Upgrades Gemini Robotics to whole-body humanoid control and ER 2 planning.', sources: [B('Overview')] }],
  links: {
    project: 'https://deepmind.google/blog/gemini-robotics-2-brings-whole-body-intelligence-to-robots/',
    video: {
      url: "https://www.youtube.com/watch?v=4lSQnrMC6nY",
      title: "Gemini Robotics 2 brings whole body intelligence to robots",
      channel: "Google DeepMind",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
