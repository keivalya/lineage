import { defineModel, reported, src, undisclosed } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhen2026actionimages', locator, quote)
const K = (locator: string, quote?: string) => src('zhen2026actionimagescard', locator, quote)

export default defineModel({
  id: 'action-images',
  name: 'Action Images',
  aliases: ['Action-Images'],
  org: ['umass-amherst', 'nvidia', 'harvard', 'genesis-ai'],
  date: reported('2026-04-07', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Wan2.1-I2V-14B', ref: 'wan2-1-i2v-14b' }, [P('§3'), P('Supp. §1: Training Details', 'fine-tuning a pretrained Wan2.1-I2V-14B-480P [56] backbone')], {
      note: "The released checkpoint's config.json names Wan2.2-TI2V-5B as its base model, while the paper fine-tunes Wan2.1-I2V-14B-480P.",
    }),
  },
  summary: 'Renders robot actions directly as multiview images so a pretrained video diffusion generator acts end-to-end as the control policy.',
  lineage: [
    { parent: 'unipi', relation: 'inspired-by', delta: 'Encodes actions directly in multiview image space, removing the separate inverse dynamics model.', sources: [P('§2')] },
    { parent: 'cosmos-policy', relation: 'inspired-by', delta: 'Represents robot actions inside the video generator output space.', sources: [P('§2')] },
  ],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: undisclosed({
      checked: [P('Supp. §1: Training Details', 'fine-tuning a pretrained Wan2.1-I2V-14B-480P [56] backbone'), K('config.json: base_model', 'Wan-AI/Wan2.2-TI2V-5B')],
      note: "No count is stated. The released checkpoint's config.json names Wan2.2-TI2V-5B as its base model, while the paper fine-tunes Wan2.1-I2V-14B-480P.",
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2604.06168',
    code: 'https://github.com/UMass-Embodied-AGI/ActionImages',
    weights: 'https://huggingface.co/anyeZHY/ActionImages',
    video: {
      url: "https://www.youtube.com/watch?v=jyxjBFAHE38",
      title: "[논문 리뷰] Action Images: End-to-End Policy Learning via Multiview Video Generation",
      channel: "iRASC Lab: Intelligent Robotics at Gachon Univ",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
