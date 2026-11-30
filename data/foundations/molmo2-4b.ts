import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'molmo2-4b',
  name: 'Molmo2-4B',
  aliases: ['Molmo2', 'Molmo 2', 'Molmo2 4B'],
  org: ['allenai'],
  date: reported('2026-01-15', src('clark2026molmo2', 'arXiv v1'), {
    note: 'The allenai/Molmo2-4B Hugging Face repository was created on 2025-12-14.',
  }),
  family: 'vlm',
  params: reported(4_000_000_000, src('clark2026molmo2', '§1', '4B and 8B models based on the Qwen3 LLMs'), {
    asReported: '4B',
    confidence: 'medium',
    note: 'The released allenai/Molmo2-4B checkpoint holds 4,850,869,200 parameters (safetensors metadata). The model card names Qwen3-4B-Instruct-2507 as the language model.',
  }),
  summary: 'Open-weights, open-data video and multi-image vision-language model with pointing and tracking, used as the MolmoBot backbone and the base of Molmo2-ER.',
  links: {
    paper: 'https://arxiv.org/abs/2601.10611',
    weights: 'https://huggingface.co/allenai/Molmo2-4B',
    license: reported('Apache-2.0', src('allenai2025molmo24bcard', 'model card: license')),
    video: {
      url: "https://www.youtube.com/watch?v=Ej3Hb3kRiac",
      title: "Molmo 2 | Complex video question answering",
      channel: "Ai2",
      kind: "spotlight",
    },
  },
  lastVerified: '2026-11-28',
})
