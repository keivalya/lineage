import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string, quote?: string) => src('figure2026helix02', locator, quote)

export default defineModel({
  id: 'helix-02',
  name: 'Helix 02',
  aliases: ['Figure Helix 02', 'Helix 2'],
  org: ['figure-ai'],
  date: reported('2026-01-27', B('Announcement')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: undisclosed({ checked: [B('Architecture')] }),
    backbone: undisclosed({ checked: [B('Architecture')] }),
  },
  summary: 'Three-system humanoid VLA adding a 1 kHz learned System 0 whole-body controller, tactile sensing, and palm cameras.',
  delta: 'Extends Helix from upper-body manipulation to full-body loco-manipulation with System 0 and tactile palm sensing.',
  lineage: [{ parent: 'helix', relation: 'successor', delta: 'Adds 1 kHz System 0 whole-body control, tactile sensors, and palm cameras.', sources: [B('Overview')] }],
  inference: {
    controlHz: reported(200, [
      B('Helix 02: A Unified Whole-Body Loco-Manipulation VLA', 'translating perception into full‑body joint targets at 200 Hz'),
      B('System 0: Architecture', 'outputs joint-level actuator commands at 1 kHz'),
    ], {
      confidence: 'medium',
      note: 'System 1 rate, comparable to Helix. System 0, a 10M-parameter learned controller, tracks these targets and sends joint-level actuator commands at 1 kHz.',
    }),
  },
  links: { project: 'https://www.figure.ai/news/helix-02' },
  lastVerified: '2026-11-28',
})
