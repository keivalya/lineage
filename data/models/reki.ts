import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('marrie2026reki', locator, quote)
const H = (locator: string, quote?: string) => src('kyutai2026reki2bcard', locator, quote)

export default defineModel({
  id: 'reki',
  name: 'REKI',
  aliases: ['REKI-2B', 'reki-2b', 'Registering Knowledge in VLAs'],
  org: ['kyutai'],
  date: reported('2026-10-15', P('arXiv v1'), { note: 'The kyutai/reki-2b repository was created on 2026-10-05.' }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3.1', 'the action expert generates the chunk by flow matching')),
    backbone: reported({ family: 'vlm', name: 'Qwen3.5-2B', ref: 'qwen3-5-2b' }, P('§5.2', 'REKI pairs the Qwen3.5-2B vision–language backbone with an action expert')),
  },
  summary:
    'Public-data 2.4B VLA pairing Qwen3.5-2B with a flow-matching action expert whose persistent register tokens give the policy a cheap memory of recent frames.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(2.4e9, [P('§1', 'a 2.4B-parameter VLA pretrained on public data'), H('safetensors metadata: total')], {
      asReported: '2.4B',
      note: 'The kyutai/reki-2b checkpoint holds 2,407,071,328 parameters.',
    }),
  },
  inference: {
    chunk: reported(10, P('§4.2', 'With two 256×256 images and a chunk of ten actions'), {
      confidence: 'medium',
      note: 'Setting of the latency measurement; per-benchmark chunk lengths are not read here.',
    }),
    latencyMs: reported(21.8, P('§4.2', 'REKI predicts a chunk in 21.8 ms on one H100')),
    hardware: reported('NVIDIA H100', P('§4.2', 'REKI predicts a chunk in 21.8 ms on one H100')),
  },
  lineage: [
    {
      parent: 'pi0',
      relation: 'inspired-by',
      delta: 'Pairs a small VLM with a flow-matching action expert and adds register tokens that carry memory across frames.',
      sources: [P('§3.1', 'Following prior work (Chi et al., 2025; Black et al., 2024)')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2610.22178',
    code: 'https://github.com/kyutai-labs/reki',
    weights: 'https://huggingface.co/kyutai/reki-2b',
    license: reported('CC-BY-NC-SA-4.0', H('model card metadata: license', 'cc-by-nc-sa-4.0')),
    video: {
      url: "https://www.youtube.com/watch?v=5TfUXMoEFwU",
      title: "This 2.4B AI Model Makes Robots More Precise! 🤖 | Kyutai REKI",
      channel: "Micro Learning",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
