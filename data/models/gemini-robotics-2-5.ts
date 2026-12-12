import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string, quote?: string) => src('gdm2026geminirobotics25', locator, quote)

export default defineModel({
  id: 'gemini-robotics-2-5',
  name: 'Gemini Robotics 2.5',
  aliases: ['GR-2.5', 'Gemini Robotics 2.5 VLA'],
  org: ['google-deepmind'],
  date: reported('2026-11-10', B('Announcement')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: undisclosed({ checked: [B('Full blog post')] }),
    backbone: undisclosed({
      checked: [B('Full blog post')],
      note: 'Post credits Gemini 4 Argon as a simulation engine accelerating development, without naming the VLA backbone.',
    }),
  },
  summary: 'Google DeepMind VLA upgrading dexterous multi-embodiment manipulation across 200 tasks with inference-time physical safety steerability and factory deployment trials.',
  delta: 'Expands Gemini Robotics 2 to finer multi-finger dexterity, faster execution, and inference-time hazard-avoidance steering.',
  lineage: [
    {
      parent: 'gemini-robotics-2',
      relation: 'successor',
      delta: 'Improves task breadth, dexterous manipulation speed, and inference-time safety steerability over Gemini Robotics 2.',
      sources: [B('Overview', 'introducing Gemini Robotics 2.5, our most capable vision-language-action (VLA) model to date')],
    },
  ],
  evals: [
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 96,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      claim: 'Apptronik Apollo 2 humanoid picked and packed automotive parts at 96% success on Mercedes-Benz production lines.',
      sources: [B('Testing real-world reliability', 'pick and pack automotive parts with a 96% success rate')],
    },
  ],
  links: {
    project: 'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/',
  },
  lastVerified: '2026-12-12',
})
