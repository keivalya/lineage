import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('miao2026internw0delta', locator, quote)

export default defineModel({
  id: 'internw0-delta',
  name: 'InternW0-Δ',
  aliases: ['InternW0-Delta', 'InternW0 Delta'],
  org: ['shanghai-ai-lab'],
  date: reported('2026-09-25', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    wamPattern: reported(
      [{ pattern: 'aux-video-objective', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('§3.8', 'InternW0-Δ generates action chunks without sampling future video'),
    ),
    actionRep: reported(
      { primary: 'flow-matching', also: [] },
      P('§3.7', 'apply this objective to both future video generation and action prediction'),
    ),
    backbone: reported(
      { family: 'video-generation', name: 'Wan2.2-TI2V-5B', ref: 'wan2-2-5b' },
      P('§3.1', 'pretrained Wan2.2-TI2V-5B video expert and the ActionDiT action expert are coupled'),
    ),
    memory: reported(['frame-history'], P('§3.3', 'sparse visual memory consisting of an episode-level global memory, a short-term memory, and current')),
  },
  summary: 'Directed MoT world-action model on Wan2.2-5B combining sparse visual memory, Causal Imprint future-change tokens, frozen VLM semantics, and training-only 4D distillation over 20K+ open hours.',
  delta: 'Adds Causal Imprint tokens, sparse anchor-recent-current memory, training-only Track4World 4D distillation, and 20K+ open-data pretraining without test-time video rollouts.',
  inference: {
    chunk: reported(32, P('§3.8', 'initialize a noisy action chunk with shape H_a × D_a, where H_a=32 and D_a=80')),
  },
  lineage: [
    {
      parent: 'internw0',
      relation: 'variant',
      delta: 'Introduces Causal Imprint future-change tokens, frozen VLM semantics, and 4D geometric distillation for action-only inference.',
      sources: [P('§1', 'aligns with the broader goal of the InternW series: connecting perception, physical prediction, and action')],
    },
    {
      parent: 'internvla-a1-5',
      relation: 'inspired-by',
      delta: 'Replaces frozen video distillation into a VLA with a trainable Wan2.2-5B MoT video expert and Causal Imprint.',
      sources: [P('§2.2', 'InternVLA-A1.5 distills a frozen video generator into foresight queries attached to a VLM-based policy')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2609.31394',
    project: 'https://internrobotics.github.io/InternW0-Delta/',
    code: 'https://github.com/InternRobotics/InternManip',
  },
  lastVerified: '2026-12-12',
})
