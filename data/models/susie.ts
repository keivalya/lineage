import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('black2023susie', locator, quote)

export default defineModel({
  id: 'susie',
  name: 'SuSIE',
  aliases: ['Subgoal Synthesis via Image Editing'],
  org: ['uc-berkeley', 'stanford', 'google-deepmind'],
  date: reported('2023-10-16', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['hierarchical-system'] },
    actionRep: reported({ primary: 'diffusion', also: [] }, P('§4.3', 'we use a diffusion policy')),
    backbone: reported({ family: 'video-generation', name: 'InstructPix2Pix', ref: 'latent-diffusion' }, P('§4.3', 'we utilize the pretrained initialization from the InstructPix2Pix model')),
    wamPattern: reported([{ pattern: 'video-plan-idm' }], P('§4', 'decouple the robot control problem into two phases')),
    reasoning: reported(['visual-subgoal'], P('§4.1', 'train a generative model to produce an immediate next subgoal image')),
  },
  summary: 'Uses a fine-tuned image-editing diffusion model to hallucinate language-conditioned visual subgoals executed by a low-level goal-conditioned diffusion policy.',
  lineage: [
    { parent: 'diffusion-policy', relation: 'built-on', delta: 'Executes predicted visual subgoals with a low-level goal-conditioned diffusion policy.', sources: [P('§4.3', 'we use a diffusion policy')] },
    { parent: 'unipi', relation: 'inspired-by', delta: 'Replaces full video generation with single-frame image-editing subgoals.', sources: [P('§2', 'but only the next waypoint that a low-level policy must achieve')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2310.10639',
  },
  lastVerified: '2026-11-28',
})
