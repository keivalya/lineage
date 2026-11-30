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
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(7013158912, M('base_model/model-00001-of-00002.safetensors + model-00002-of-00002.safetensors headers (revision 5952d61): sum of tensor shapes'), {
      confidence: 'medium',
      note: 'Counted from the tensor shapes in the official checkpoint; every released LIBERO checkpoint holds the same 7,013,158,912 BF16 parameters. The paper builds on Chameleon-7B.',
    }),
  },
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
    video: {
      url: "https://www.youtube.com/watch?v=LlkNpZYqOSY",
      title: "WorldVLA: Towards Autoregressive Action World Model",
      channel: "Xiaol.x",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
