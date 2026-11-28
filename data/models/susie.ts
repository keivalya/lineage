import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('black2023susie', locator, quote)

export default defineModel({
  id: 'susie',
  name: 'SuSIE',
  aliases: ['Subgoal Synthesis via Image Editing'],
  org: ['uc-berkeley', 'stanford'],
  date: reported('2023-10-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['hierarchical-system'] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Latent Diffusion (InstructPix2Pix)', ref: 'latent-diffusion' }, P('§3.1')),
    wamPattern: reported([{ pattern: 'video-plan-idm' }], P('§3')),
    reasoning: reported(['visual-subgoal'], P('§3')),
  },
  summary: 'Uses a fine-tuned image-editing latent diffusion model to hallucinate language-conditioned visual subgoals executed by a low-level goal-conditioned diffusion policy.',
  lineage: [
    { parent: 'diffusion-policy', relation: 'built-on', delta: 'Executes predicted visual subgoals with a low-level goal-conditioned diffusion policy.', sources: [P('§3.2')] },
    { parent: 'unipi', relation: 'inspired-by', delta: 'Replaces full video generation with single-frame image-editing subgoals for faster closed-loop control.', sources: [P('§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2310.10639',
  },
  lastVerified: '2026-11-28',
})
