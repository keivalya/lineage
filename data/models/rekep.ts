import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('huang2024rekep', locator)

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
  links: { paper: 'https://arxiv.org/abs/2409.01652' },
  lastVerified: '2026-11-28',
})
