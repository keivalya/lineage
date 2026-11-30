import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('ma2026internvlaa15', locator, quote)
const H = (locator: string, quote?: string) => src('internrobotics2026internvlaa15card', locator, quote)

export default defineModel({
  id: 'internvla-a1-5',
  name: 'InternVLA-A1.5',
  aliases: ['InternVLA A1.5', 'InternVLA-A1.5-base'],
  org: ['shanghai-ai-lab'],
  date: reported('2026-07-06', P('arXiv v1'), { note: 'The InternRobotics/InternVLA-A1.5-base repository was created on 2026-07-04.' }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§2', 'decoded via a flow matching head to predict continuous action chunks')),
    backbone: reported({ family: 'vlm', name: 'Qwen3.5-2B', ref: 'qwen3-5-2b' }, P('§2', 'We adopt Qwen-3.5 2B (Qwen Team, 2026) as the VLM backbone')),
  },
  summary:
    'Qwen3.5-2B VLA with a 460M unified expert that generates flow-matching action chunks and learnable foresight tokens supervised by a frozen video generator.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(2_685_264_547, H('safetensors metadata: total')),
  },
  inference: {
    chunk: reported(50, P('Table 1: Action chunk')),
  },
  links: {
    paper: 'https://arxiv.org/abs/2607.04988',
    code: 'https://github.com/InternRobotics/InternVLA-A-series',
    weights: 'https://huggingface.co/InternRobotics/InternVLA-A1.5-base',
    license: reported('CC-BY-NC-SA-4.0', H('model card metadata: license', 'cc-by-nc-sa-4.0')),
    video: {
      url: "https://www.youtube.com/watch?v=dMkR3pZ6UMI",
      title: "InternVLA-A1.5: Unifying Understanding, Latent Foresight, and Action for Compositional Generalizatio",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
