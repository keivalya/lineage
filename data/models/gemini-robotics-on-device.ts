import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string) => src('gdm2025geminiroboticsondevice', locator)
const MC = (locator: string, quote?: string) => src('gdm2025geminiroboticsondevicecard', locator, quote)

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
    backbone: reported({ family: 'vlm', name: 'On-device Gemma models' }, MC('Model Information: Description', 'model based on our on-device Gemma models'), {
      note: 'The card names no specific Gemma model or size; its Architecture line says the model is based on "Gemini Robotics technology and our on-device Gemma models".',
    }),
  },
  summary: 'Local-execution Gemini Robotics variant engineered to run on robot hardware with low latency and no cloud connection.',
  delta: 'Compresses Gemini Robotics for onboard local execution and rapid few-shot task adaptation.',
  lineage: [{ parent: 'gemini-robotics', relation: 'variant', delta: 'Adapts Gemini Robotics for local onboard robot execution.', sources: [B('Overview')] }],
  links: {
    project: 'https://deepmind.google/blog/gemini-robotics-on-device-brings-ai-to-local-robotic-devices/',
    video: {
      url: "https://www.youtube.com/watch?v=zLGvHHkGzlk",
      title: "Gemini Robotics On Device Bringing Real Time Robot Smarts to the Edge",
      channel: "Binary Verse AI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
