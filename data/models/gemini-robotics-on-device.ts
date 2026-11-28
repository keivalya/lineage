import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string) => src('gdm2025geminiroboticsondevice', locator)

export default defineModel({
  id: 'gemini-robotics-on-device',
  name: 'Gemini Robotics On-Device',
  aliases: ['Gemini Robotics Edge'],
  org: ['google-deepmind'],
  date: reported('2025-06-24', B('Announcement')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: undisclosed({ checked: [B('Overview')] }),
    backbone: reported({ family: 'unified-multimodal', name: 'Gemini 2.0', ref: 'gemini-2-0' }, B('Overview')),
  },
  summary: 'Local-execution Gemini Robotics variant engineered to run on robot hardware with low latency and no cloud connection.',
  delta: 'Compresses Gemini Robotics for onboard local execution and rapid few-shot task adaptation.',
  lineage: [{ parent: 'gemini-robotics', relation: 'variant', delta: 'Adapts Gemini Robotics for local onboard robot execution.', sources: [B('Overview')] }],
  links: { project: 'https://deepmind.google/blog/gemini-robotics-on-device-brings-ai-to-local-robotic-devices/' },
  lastVerified: '2026-11-28',
})
