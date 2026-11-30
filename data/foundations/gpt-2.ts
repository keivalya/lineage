import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'gpt-2',
  name: 'GPT-2',
  aliases: ['Generative Pre-trained Transformer 2'],
  org: ['openai'],
  family: 'llm',
  historical: true,
  summary: 'Decoder-only autoregressive Transformer demonstrating zero-shot multitask transfer, serving as the architectural template for Decision Transformer, Gato, and GR-1.',
  date: reported('2019-02-14', src('radford2019gpt2', 'OpenAI technical report release')),
  parents: [
    { parent: 'transformer-2017', relation: 'built-on', sources: [src('radford2019gpt2', '§2.3: Model')] },
  ],
  links: {
    paper: 'https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf',
    video: {
      url: "https://www.youtube.com/watch?v=BXv1m9Asl7I",
      title: "L19.5.2.4 GPT-v2: Language Models are Unsupervised Multitask Learners",
      channel: "Sebastian Raschka",
      kind: "lecture",
    },
  },
  lastVerified: '2026-11-28',
})
