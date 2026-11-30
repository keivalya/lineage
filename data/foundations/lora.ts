import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'lora',
  name: 'LoRA',
  aliases: ['Low-Rank Adaptation'],
  org: ['microsoft'],
  family: 'architecture',
  historical: true,
  summary: 'Parameter-efficient fine-tuning via trainable low-rank weight updates on frozen Transformers, widely used for adapting VLMs into VLAs such as OpenVLA-OFT.',
  date: reported('2021-06-17', src('hu2021lora', 'arXiv v1')),
  parents: [
    { parent: 'transformer-2017', relation: 'built-on', sources: [src('hu2021lora', '§4: Our Method')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2106.09685',
    video: {
      url: "https://www.youtube.com/watch?v=YzcAFXNI-S8",
      title: "The Invention of Lora by Lora Creator Edward Hu @ AGI House",
      channel: "AGI House",
      kind: "talk",
    },
  },
  lastVerified: '2026-11-28',
})
