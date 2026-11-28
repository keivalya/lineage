import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string) => src('figure2025helix', locator)

export default defineModel({
  id: 'helix',
  name: 'Helix',
  aliases: ['Figure Helix', 'Helix 01'],
  org: ['figure-ai'],
  date: reported('2025-02-20', B('Announcement')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: undisclosed({ checked: [B('Architecture')] }),
    backbone: undisclosed({ checked: [B('Architecture')], note: 'Described as a 7B open-weights VLM without naming the checkpoint.' }),
  },
  summary: 'Dual-system humanoid VLA pairing a 7B System 2 VLM with a 200 Hz System 1 visuomotor policy over 35 upper-body DoF.',
  links: { project: 'https://www.figure.ai/news/helix' },
  lastVerified: '2026-11-28',
})
