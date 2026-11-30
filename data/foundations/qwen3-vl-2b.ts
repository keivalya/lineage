import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('qwen2025qwen3vl', locator, quote)
const M = (locator: string, quote?: string) => src('qwen2025qwen3vl2binstructcard', locator, quote)

export default defineFoundation({
  id: 'qwen3-vl-2b',
  name: 'Qwen3-VL-2B',
  aliases: ['Qwen3-VL-2B-Instruct'],
  org: ['alibaba'],
  date: reported('2025-11-26', P('arXiv v1')),
  family: 'vlm',
  params: reported(2_000_000_000, [P('§2', 'Qwen3-VL is instantiated in three dense variants (Qwen3-VL-2B/4B/8B/32B)'), M('safetensors metadata: total')], {
    asReported: '2B',
    note: 'The Qwen3-VL-2B-Instruct checkpoint holds 2,127,532,032 parameters in safetensors.',
  }),
  summary: 'Smallest dense Qwen3-VL model, pairing a SigLIP2-Large vision encoder with a Qwen3 language backbone; VLANeXt uses it as its base VLM.',
  parents: [{ parent: 'qwen3-vl-4b', relation: 'variant', sources: [P('§2', 'Qwen3-VL is instantiated in three dense variants (Qwen3-VL-2B/4B/8B/32B)')] }],
  links: {
    paper: 'https://arxiv.org/abs/2511.21631',
    weights: 'https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct',
    license: reported('Apache-2.0', M('model card: license', 'license: apache-2.0')),
    video: {
      url: "https://www.youtube.com/watch?v=IKkumI9ZqUQ",
      title: "Qwen3-VL Technical Report (Nov 2025)",
      channel: "AI Paper Slop",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
