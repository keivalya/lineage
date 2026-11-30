import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('huang2024rekep', locator, quote)

export default defineModel({
  id: 'rekep',
  name: 'ReKep',
  aliases: ['Relational Keypoint Constraints'],
  org: ['stanford'],
  date: reported('2024-09-03', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: [] },
    actionRep: reported({ primary: 'continuous-regression', also: [] }, P('§3')),
    backbone: reported({ family: 'vision-encoder', name: 'DINOv2 ViT-L', ref: 'dinov2-vit-l' }, P('§3.3')),
  },
  summary: 'Relational keypoint harness using DINOv2 keypoint proposals and VLM-written Python constraint functions solved online for bimanual manipulation.',
  lineage: [{ parent: 'voxposer', relation: 'successor', delta: 'Replaces 3D voxel value maps with DINOv2 relational keypoint constraints solved online.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: na({
      sources: [P('§3.4', 'we then use visual prompting to query GPT-4o [6]')],
      note: 'No trainable model of its own: DINOv2 and Segment Anything propose keypoints, and GPT-4o writes the constraint functions (§3.4).',
    }),
  },
  inference: {
    controlHz: reported(20, P('App. A.2', 'running at a fixed frequency of 20 Hz'), {
      note: 'Position control on the wheeled single-arm platform; the dual-arm platform also runs at 20 Hz (App. A.3). The constraint solver re-solves at about 10 Hz (§3.3).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2409.01652',
    code: 'https://github.com/huangwl18/ReKep',
    video: {
      url: "https://www.youtube.com/watch?v=2S8YhBdLdww",
      title: "ReKep | Spatio-Temporal Reasoning of Relational Keypoint Constraints for Robotic Manipulation",
      channel: "Wenlong Huang",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
