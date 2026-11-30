import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('bytedance2025gr3', locator, quote)

export default defineModel({
  id: 'gr-3',
  name: 'GR-3',
  aliases: ['ByteDance GR-3'],
  org: ['bytedance'],
  date: reported('2025-07-21', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§2')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§2.1')),
  },
  summary: 'Large-scale VLA combining Qwen2.5-VL-3B with a flow-matching action expert and web vision-language co-training for mobile bimanual tasks.',
  delta: 'Transitions the GR series from video-prediction transformers to a Qwen2.5-VL-3B backbone with a flow-matching action expert.',
  lineage: [{ parent: 'gr-2', relation: 'successor', delta: 'Adopts a Qwen2.5-VL-3B backbone with flow-matching action generation.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(4e9, P('§2', 'In total, GR-3 contains 4B parameters'), { asReported: '4B' }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2507.15493',
    video: {
      url: "https://www.youtube.com/watch?v=QF7aFj43wRE",
      title: "字节跳动Seed团队最新推出Vision-Language-Action（VLA）模型Seed GR-3",
      channel: "XRoboHub",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
