import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('liu2024moka', locator, quote)

export default defineModel({
  id: 'moka',
  name: 'MOKA',
  aliases: [],
  org: ['uc-berkeley'],
  date: reported('2024-03-05', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'GPT-4V' }, P('§3')),
    control: reported('hierarchical-language', P('§3')),
    reasoning: reported(['visual-subgoal'], P('§3')),
  },
  summary: 'Open-vocabulary manipulation harness using mark-based visual prompting to elicit 2D grasp/target keypoints and waypoints from a frozen VLM.',
  lineage: [
    { parent: 'voxposer', relation: 'inspired-by', delta: 'Replaces 3D voxel value maps with mark-based visual prompting over keypoints and waypoints.', sources: [P('§2–3')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2403.03174',
    video: {
      url: "https://www.youtube.com/watch?v=L571UpVYenE",
      title: "[RSS 2024] MOKA: Open-World Robotic Manipulation through Mark-Based Visual Prompting",
      channel: "Kuan Fang",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
