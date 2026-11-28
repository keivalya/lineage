import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('xiaomi2026robotics0', locator)

export default defineModel({
  id: 'xiaomi-robotics-0',
  name: 'Xiaomi-Robotics-0',
  aliases: ['Xiaomi Robotics 0'],
  org: ['xiaomi'],
  date: reported('2026-02-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen3-VL-4B', ref: 'qwen3-vl-4b' }, P('§3')),
  },
  summary: '4.7B open VLA combining a Qwen3-VL-4B backbone with a 16-layer DiT action expert in a Mixture-of-Transformers layout.',
  links: { paper: 'https://arxiv.org/abs/2602.12684' },
  lastVerified: '2026-11-28',
})
