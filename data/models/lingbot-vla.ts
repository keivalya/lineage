import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('robbyant2026lingbotvla', locator, quote)
const M = (locator: string, quote?: string) => src('robbyant2026lingbotvla4bcard', locator, quote)

export default defineModel({
  id: 'lingbot-vla',
  name: 'LingBot-VLA',
  aliases: ['LingBot VLA'],
  org: ['robbyant'],
  date: reported('2026-01-26', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§3')),
    backbone: reported({ family: 'vlm', name: 'Qwen2.5-VL-3B', ref: 'qwen2-5-vl-3b' }, P('§3')),
  },
  summary: 'Pragmatic generalist VLA trained on 20,000 hours across 9 robot platforms using Qwen2.5-VL-3B and a flow-matching action expert.',
  lineage: [{ parent: 'pi0', relation: 'inspired-by', delta: 'Scales a Qwen2.5-VL-3B plus flow-matching VLA across 20k hours and 9 platforms.', sources: [P('§1')] }],
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(4_197_425_739, M('safetensors metadata: total'), {
      note: 'LingBot-VLA-4B checkpoint (without depth), stored in F32. The paper gives no parameter count; the depth variant, lingbot-vla-4b-depth, is a separate checkpoint.',
    }),
  },
  inference: {
    chunk: reported(50, [
      P('§4.1', 'T represents the action chunk length'),
      P('§4.1', 'which is set to 50 during our pre-training stage'),
      M('config.json: chunk_size', '"chunk_size": 50'),
    ]),
  },
  links: {
    paper: 'https://arxiv.org/abs/2601.18692',
    code: 'https://github.com/robbyant/lingbot-vla',
    weights: 'https://huggingface.co/robbyant/lingbot-vla-4b',
    license: reported('Apache-2.0', M('README: License Agreement', 'This project is licensed under the [Apache-2.0 License](LICENSE).')),
    video: {
      url: "https://www.youtube.com/watch?v=faWIeN_wffQ",
      title: "LingBot-VLA: VLA with Depth! (Surpassing Pi 0.5, GR00T N1.6, and WALL-OSS)",
      channel: "Kevin Wood | Robotics & AI",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
