import { defineFoundation, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('qwen2026qwen35', locator, quote)

export default defineFoundation({
  id: 'qwen3-5-2b',
  name: 'Qwen3.5-2B',
  aliases: ['Qwen-3.5 2B', 'Qwen3.5-2B-Base'],
  org: ['alibaba'],
  date: reported('2026-02-16', P('Qwen3.5 release blog')),
  family: 'vlm',
  params: reported(2_000_000_000, P('Qwen3.5 model lineup'), { asReported: '2B' }),
  summary: 'Compact native-multimodal Qwen3.5 VLM combining linear Gated DeltaNet attention with standard attention; adopted as the backbone for REKI and InternVLA-A1.5.',
  parents: [
    { parent: 'qwen3-vl-2b', relation: 'successor', sources: [P('Qwen3.5 release overview')] },
  ],
  links: {
    weights: 'https://huggingface.co/Qwen/Qwen3.5-2B',
    video: {
      url: "https://www.youtube.com/watch?v=hgGUAe4lPWo",
      title: "How an LLM Actually Works: Qwen3.5 Explained Layer by Layer",
      channel: "Unplugged Silicon",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
