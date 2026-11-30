import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ye2026gigabrain07', locator, quote)
const H = (locator: string, quote?: string) => src('gigaai2026gigabrain07card', locator, quote)

export default defineModel({
  id: 'gigabrain-0-7',
  name: 'GigaBrain-0.7',
  aliases: ['GigaBrain 0.7', 'GigaBrain-0.7-3.5B'],
  org: ['gigaai'],
  date: reported('2026-08-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'hierarchical-system', also: ['vla'] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§1', 'generates continuous action chunks via flow matching')),
    backbone: reported({ family: 'vlm', name: 'PaliGemma2 (3B)', ref: 'paligemma-2-3b' }, P('§4', 'System 1 extends a PaliGemma2 (3B) backbone with a dedicated Action Expert')),
  },
  summary:
    'Three-system embodied model: a PaliGemma2 planner, a PaliGemma2 flow-matching VLA and a GigaWorld-1 world value model, pre-trained on over 37,000 hours of embodied data.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(3.5e9, P('Table 4: PaliGemma2 row', 'the total parameter count of the full model'), {
      asReported: '3.5B',
      confidence: 'medium',
      note: 'System 1 only: PaliGemma2 (3B) plus a 0.5B action expert (§4). System 3 is a separate 5B world value model. The released GigaBrain-0.7-3.5B-Base checkpoint holds 4,121,726,448 parameters (safetensors metadata).',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2608.15875',
    project: 'https://gigaai.cc/blog/gigabrain07',
    code: 'https://github.com/open-gigaai/giga-brain-0',
    weights: 'https://huggingface.co/open-gigaai/GigaBrain-0.7-3.5B-Base',
    license: reported('Apache-2.0', H('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=U-EWgsOqCXM",
      title: "GigaBrain-0.7: Scaling Embodied Foundation Models to Emergent Capabilities with a Three-System Archi",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
