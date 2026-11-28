import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('cen2025worldvla', locator, quote)
const M = (locator: string, quote?: string) => src('cen2025worldvlacard', locator, quote)

export default defineModel({
  id: 'worldvla',
  name: 'WorldVLA',
  aliases: ['World-VLA'],
  org: ['alibaba'],
  date: reported('2025-06-26', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['vla'] },
    actionRep: reported({ primary: 'discrete-bins', also: ['joint-video-action'] }, P('§3')),
    backbone: reported({ family: 'unified-multimodal', name: 'Chameleon 7B', ref: 'chameleon-7b' }, P('§3')),
  },
  summary: 'Autoregressive action world model built on Chameleon 7B jointly modeling image, text, and discrete action tokens in one vocabulary.',
  lineage: [{ parent: 'openvla', relation: 'inspired-by', delta: 'Extends discrete autoregressive VLAs to jointly predict future image frames and actions.', sources: [P('§1')] }],
  inference: {
    chunk: reported(5, P('§4.1', 'K=5 for the remaining three LIBERO tasks under default configuration'), {
      note: 'LIBERO-Spatial, Object and Goal; LIBERO-Long uses K = 10 (§4.1).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2506.21539',
    code: 'https://github.com/alibaba-damo-academy/WorldVLA',
    weights: 'https://huggingface.co/Alibaba-DAMO-Academy/WorldVLA',
    license: reported('Apache-2.0', M('model card: license', 'license: apache-2.0')),
  },
  lastVerified: '2026-11-28',
})
