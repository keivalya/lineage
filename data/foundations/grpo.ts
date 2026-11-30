import { defineFoundation, reported, src } from '@/schema/define'

export default defineFoundation({
  id: 'grpo',
  name: 'GRPO',
  aliases: ['Group Relative Policy Optimization'],
  org: ['deepseek'],
  family: 'architecture',
  historical: true,
  summary: 'Critic-free variant of PPO that estimates advantages from group-normalized rollout rewards, widely adopted for RL post-training of reasoning VLAs and robot harnesses.',
  date: reported('2024-02-05', src('shao2024deepseekmath', 'arXiv v1')),
  parents: [
    { parent: 'ppo', relation: 'built-on', sources: [src('shao2024deepseekmath', '§4.1: Group Relative Policy Optimization')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2402.03300',
    video: {
      url: "https://www.youtube.com/watch?v=bAWV_yrqx4w",
      title: "[GRPO Explained] DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models",
      channel: "Yannic Kilcher",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
