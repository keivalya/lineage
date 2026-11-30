import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zheng2025xvla', locator, quote)
const M = (locator: string, quote?: string) => src('zheng2025xvlaptcard', locator, quote)

export default defineModel({
  id: 'x-vla',
  name: 'X-VLA',
  aliases: ['XVLA'],
  org: ['tsinghua'],
  date: reported('2025-10-11', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Florence-2-large', ref: 'florence-2-large' }, [
      P('§4.1', 'A pretrained VLM encoder (Florence-Large (Xiao et al., 2024) in X-VLA)'),
      M('model card: base_model', 'microsoft/Florence-2-large'),
    ], { note: 'Florence encodes the fixed view and instruction; wrist views go through a separate shared vision backbone (§4.1).' }),
  },
  summary: 'Scalable cross-embodiment flow-matching VLA introducing learnable embodiment-specific soft prompts to unify heterogeneous robot platforms.',
  lineage: [{ parent: 'pi0', relation: 'inspired-by', delta: 'Adds embodiment-specific soft prompts to a flow-matching VLA transformer.', sources: [P('§2')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(0.9e9, [P('§1', 'We implement X-VLA-0.9B, a 0.9B instantiation of X-VLA'), M('safetensors metadata: total')], {
      asReported: '0.9B',
      note: 'The X-VLA-Pt checkpoint holds 879,738,545 parameters in safetensors.',
    }),
  },
  inference: {
    chunk: reported(30, [P('§4.2.2', 'generate a sequence of 30 anchor points'), M('config.json: num_actions', '"num_actions": 30')], {
      note: 'The 30 anchor points summarize the intended trajectory over the next 4 seconds (§4.2.2).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2510.10274',
    project: 'https://thu-air-dream.github.io/X-VLA/',
    code: 'https://github.com/2toinf/X-VLA',
    weights: 'https://huggingface.co/2toINF/X-VLA-Pt',
    license: reported('Apache-2.0', M('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=8vxNUtLWsZw",
      title: "X-VLA: Continuous 120-min Autonomous Cloth-Folding Demonstration — No Human Intervention",
      channel: "Zhihao Wang",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
