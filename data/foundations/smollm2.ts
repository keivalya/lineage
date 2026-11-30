import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'smollm2',
  name: 'SmolLM2',
  aliases: ['SmolLM2 LLM', 'SmolLM2-1.7B'],
  org: ['huggingface'],
  date: reported('2024-11-01', src('allal2025smollm2', '§1')),
  family: 'llm',
  summary: 'Compact open-weights language model family used in NVIDIA Eagle-2 and Hugging Face SmolVLM2.',
  links: {
    paper: 'https://arxiv.org/abs/2502.02737',
    video: {
      url: "https://www.youtube.com/watch?v=AjmdDy7Rzx0",
      title: "Best of 2024: Synthetic Data / Smol Models, Loubna Ben Allal, HuggingFace [LS Live! @ NeurIPS 2024]",
      channel: "Latent Space",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
