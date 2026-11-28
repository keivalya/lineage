import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string) => src('wu2026vlanext', locator)

export default defineModel({
  id: 'vlanext',
  name: 'VLANeXt',
  aliases: ['VLANeXt-L', 'VLANeXt Family'],
  org: ['shanghai-ai-lab'],
  date: reported('2026-02-20', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen3-VL-4B', ref: 'qwen3-vl-4b' }, P('§3')),
  },
  summary: 'Modular VLA family distilled from systematic architecture ablations pairing Qwen3-VL backbones with continuous flow-matching heads.',
  lineage: [{ parent: 'pi05', relation: 'inspired-by', delta: 'Systematically ablates VLM conditioning and flow-matching action heads on Qwen3-VL.', sources: [P('§2')] }],
  links: { paper: 'https://arxiv.org/abs/2602.18532' },
  lastVerified: '2026-11-28',
})
