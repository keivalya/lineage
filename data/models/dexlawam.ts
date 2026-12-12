import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('zhao2026dexlawam', locator, quote)

export default defineModel({
  id: 'dexlawam',
  name: 'DexLaWAM',
  aliases: ['Geometry-Grounded Latent World Action Model'],
  org: ['elastic-robotics', 'sjtu'],
  date: reported('2026-12-01', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['vla'] },
    wamPattern: reported(
      [{ pattern: 'predictive-features', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('§3', 'augments a latent-predictive VLA with geometry-supervised interaction tokens for bimanual dexterous manipulation'),
    ),
    actionRep: reported(
      { primary: 'flow-matching', also: [] },
      P('§3.4', 'diffusion transformers then conduct flow-matching using predicted r_t and z_t+Δ'),
    ),
    backbone: reported(
      { family: 'vlm', name: 'LaWAM (VLM + frozen DINO latent world model)' },
      P('§3', 'Current egocentric observation I_t is converted into latent world state z_t with frozen DINO encoders'),
    ),
  },
  summary: 'Geometry-supervised latent world-action model compressing current and predicted DINO visual latents via a Q-Former into hand-object interaction tokens for bimanual dexterous flow-matching.',
  delta: 'Adds a Q-Former supervised by future object poses and hand-object displacements to latent-predictive WAMs without inference-time pose inputs.',
  inference: {
    controlHz: reported(30, P('§4.1, Table 1', 'Data/control rate 30 Hz')),
    chunk: reported(30, P('§4.1, Table 1', 'Action horizon H 30')),
    executeSteps: reported(8, P('§4.1', 'executes the first 8 actions of the predicted chunks before receiving a new observation')),
    denoiseSteps: reported(10, P('§4.1, Table 1', 'Flow integration steps 10')),
  },
  lineage: [
    {
      parent: 'pi05',
      relation: 'inspired-by',
      delta: 'Augments flow-matching VLA action experts with latent world-model predictions and geometry-supervised interaction tokens.',
      sources: [P('§2'), P('§4.2')],
    },
    {
      parent: 'lingbot-vla',
      relation: 'inspired-by',
      delta: 'Adapts learnable query distillation of spatial and future priors to bimanual hand-object geometry.',
      sources: [P('§2', 'Lingbot-VLA series incorporates priors for depth and future visual features via learnable queries')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.00916',
    project: 'https://dexlawam.github.io/',
    code: 'https://github.com/jiduster/DexLaWAM',
    weights: 'https://huggingface.co/jiduster/DexLaWAM',
  },
  lastVerified: '2026-12-12',
})
