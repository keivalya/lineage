import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhang2026hyembodied', locator, quote)
const H = (locator: string, quote?: string) => src('tencent2026hyvla05card', locator, quote)

export default defineModel({
  id: 'hy-embodied-0-5-vla',
  name: 'Hy-Embodied-0.5-VLA',
  aliases: ['HyVLA-0.5', 'HyVLA 0.5', 'Hunyuan Embodied 0.5 VLA'],
  org: ['tencent'],
  date: reported('2026-06-12', P('arXiv v1'), { note: 'The tencent/Hy-Embodied-0.5-VLA-UMI repository was created on 2026-06-11.' }),
  tier: 'C',
  facets: {
    class: { primary: 'vla', also: [] },
    actionRep: reported({ primary: 'flow-matching', also: [] }, P('§1', 'with a flow-matching action expert for continuous, high-frequency action prediction')),
    backbone: reported({ family: 'vlm', name: 'Hy-Embodied-0.5-MoT (4B)' }, P('§2.2', 'HyVLA-0.5 builds upon the embodied VLM Hy-Embodied-0.5-MoT')),
  },
  summary:
    'Tencent VLA pairing the 4B Hy-Embodied-0.5 mixture-of-transformers VLM with a flow-matching action expert, pre-trained on 10K hours of UMI data and RL post-trained.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(4_526_672_912, H('safetensors metadata: total'), { note: 'Tencent/Hy-Embodied-0.5-VLA-UMI checkpoint.' }),
  },
  inference: {
    chunk: reported(50, P('§3.3', 'actions are sampled at 50 Hz with an action-chunk horizon of H=50')),
    controlHz: reported(50, P('§3.3', 'actions are sampled at 50 Hz with an action-chunk horizon of H=50'), {
      confidence: 'medium',
      note: 'Rate of the real-world post-training data, which the deployment stack executes.',
    }),
  },
  links: {
    paper: 'https://arxiv.org/abs/2606.14409',
    project: 'https://tairos.tencent.com/openSourceModels/hy-embodied-0.5-vla',
    code: 'https://github.com/Tencent-Hunyuan/Hy-Embodied-0.5-VLA',
    weights: 'https://huggingface.co/tencent/Hy-Embodied-0.5-VLA-UMI',
    license: reported('Apache-2.0', H('model card metadata: license', 'apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=rPFR8LO5oG8",
      title: "Hy-Embodied-0.5-VLA: From Vision-Language-Action Models to a Real-World Robot Learning Stack (Jun 20",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
