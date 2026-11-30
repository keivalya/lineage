import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('kim2026cosmospolicy', locator, quote)
const CARD = (locator: string, quote?: string) => src('nvidia2026cosmospolicyaloha', locator, quote)
const CODE = (locator: string, quote?: string) => src('nvidia2026cosmospolicycode', locator, quote)

export default defineModel({
  id: 'cosmos-policy',
  name: 'Cosmos Policy',
  aliases: ['Cosmos-Policy'],
  org: ['nvidia', 'stanford'],
  date: reported('2026-01-22', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: [] },
    actionRep: reported({ primary: 'joint-video-action', also: [] }, P('§3')),
    backbone: reported({ family: 'video-generation', name: 'Cosmos-Predict2-2B', ref: 'cosmos-predict2-2b' }, P('§3')),
  },
  summary: 'Video world model fine-tuned from Cosmos-Predict2-2B so actions, future visual states, and values are latent frames.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(2e9, CARD('README: Number of model parameters', '2B (inherited from base model)'), {
      asReported: '2B',
      note: 'The released checkpoints are PyTorch .pt files without safetensors metadata, so no exact count is published. The LIBERO and RoboCasa cards give the same 2B.',
    }),
  },
  inference: {
    controlHz: reported(25, [P('§5.1', 'We reduce the controller frequency from 50 Hz to 25 Hz'), CARD('config.json: output_spec.actions.control_frequency_hz', '"control_frequency_hz": 25')], {
      note: 'ALOHA 2, the paper’s only real-robot setup; LIBERO and RoboCasa are simulated.',
    }),
    chunk: reported(50, P('§5.1', 'predicting action chunks of 50 timesteps (2 seconds)'), {
      note: 'ALOHA. LIBERO uses 16-step chunks (App. A.2.2) and RoboCasa 32-step chunks (App. A.2.3).',
    }),
    executeSteps: reported(50, P('§5.1', 'We deploy the full action chunk before requerying the policy.'), {
      note: 'ALOHA. LIBERO also executes its full 16-step chunk; RoboCasa executes 16 of 32 steps (App. A.2.2, A.2.3).',
    }),
  },
  lineage: [
    { parent: 'edm', relation: 'built-on', delta: 'Uses EDM diffusion preconditioning and noise schedules inherited from Cosmos-Predict2.', sources: [P('§3'), src('karras2022edm', '§5: Preconditioning')] },
    { parent: 'unipi', relation: 'inspired-by', delta: 'Unifies video generation, action prediction, and value estimation in latent frames.', sources: [P('§2')] },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2601.16163',
    code: 'https://github.com/NVlabs/cosmos-policy',
    weights: 'https://huggingface.co/nvidia/Cosmos-Policy-ALOHA-Predict2-2B',
    license: reported('NVIDIA One-Way Noncommercial License (NSCLv1) (weights); Apache-2.0 (code)', [
      CARD('README: License', 'NVIDIA One-Way Noncommercial License (NSCLv1)'),
      CODE('LICENSE', 'Apache License'),
    ]),
    video: {
      url: "https://www.youtube.com/watch?v=gUs8VjnpE8g",
      title: "Cosmos Policy: Fine-Tuning Video Models for Visuomotor Control and Planning",
      channel: "성균관대학교 스마트팩토리융합학과",
      kind: "explainer",
    },
  },
  lastVerified: '2026-11-28',
})
