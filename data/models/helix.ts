import { defineModel, reported, src, undisclosed } from '@/schema/define'

const B = (locator: string, quote?: string) => src('figure2025helix', locator, quote)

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
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(7.08e9, B('Discussion: A single set of weights', 'one set of neural network weights (7B for System 2, 80M for System 1)'), {
      asReported: '7B + 80M',
      confidence: 'medium',
      note: 'Sum of the 7B System 2 VLM and the 80M System 1 transformer.',
    }),
  },
  inference: {
    controlHz: reported(200, B('Architecture', 'S1 outputs full upper body humanoid control at 200hz'), {
      note: 'System 1 rate over a 35-DoF action space; System 2 runs at 7-9 Hz (section "System 1, System 2" VLA).',
    }),
  },
  links: {
    project: 'https://www.figure.ai/news/helix',
    video: {
      url: "https://www.youtube.com/watch?v=3glHOM6qvfw",
      title: "How Figure's Robot Brain Helix Works",
      channel: "Chris Wabs",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
