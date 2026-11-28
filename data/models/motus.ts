import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('bi2025motus', locator, quote)
const C = (locator: string, quote?: string) => src('thuml2025motuscode', locator, quote)

export default defineModel({
  id: 'motus',
  name: 'Motus',
  aliases: ['Motus WAM'],
  org: ['tsinghua'],
  date: reported('2025-12-15', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['latent-action'] },
    actionRep: reported({ primary: 'joint-video-action', also: ['latent-actions'] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.2-5B', ref: 'wan2-2-5b' }, P('§3')),
  },
  summary: 'Unified latent action world model using a Mixture-of-Transformers over Wan2.2-5B and Qwen3-VL to switch video, action, and IDM modes.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(8e9, [P('Table 11: Model Scale, Total', '8B'), C('README: component table', '~8B')], {
      asReported: '8B',
      note: 'Table 11: 5.00B video model, 2.13B VLM, 641.5M action expert and 253.5M understanding expert.',
    }),
  },
  inference: {
    chunk: reported(48, P('Table 11: Action Chunk', '48 @ 30Hz')),
    controlHz: reported(30, P('Table 11: Action Chunk', '48 @ 30Hz'), {
      note: 'Video frames are predicted at 5 Hz alongside the 30 Hz actions (Table 11: Video Frames, 8 @ 5Hz).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2512.13030',
    code: 'https://github.com/thu-ml/Motus',
    weights: 'https://huggingface.co/motus-robotics/Motus',
    license: reported('Apache-2.0', C('LICENSE')),
  },
  lastVerified: '2026-11-28',
})
