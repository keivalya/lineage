import { defineModel, na, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('li2026far', locator, quote)

export default defineModel({
  id: 'far',
  name: 'FAR',
  aliases: ['Feature-to-Action Regression', 'A Simple World Action Model'],
  org: ['uc-san-diego', 'adobe'],
  date: reported('2026-12-04', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['generalist-policy'] },
    actionRep: reported(
      { primary: 'continuous-regression', also: [] },
      P('Abstract', 'regresses actions directly from frozen visual features using only an L1 loss'),
    ),
    backbone: reported(
      { family: 'vision-encoder', name: 'I-JEPA-H / DINOv3-H+' },
      P('§1', 'instantiate FAR with seven frozen visual encoders pretrained for general visual tasks'),
    ),
  },
  summary: 'Minimal single-pass feature-to-action regression WAM freezing pretrained visual encoders and predicting action chunks via L1 loss without future imagination or denoising.',
  delta: 'Drops visual fine-tuning, future prediction, and iterative denoising to regress chunks in one pass from frozen features.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(1_000_000_000, P('§4.2, Table 3'), {
      asReported: '1B',
      confidence: 'medium',
      note: '1B total for the headline I-JEPA-H and DINOv3-H+ configurations (range 0.4B to 7B across seven frozen backbones, Table 3).',
    }),
  },
  inference: {
    executeSteps: reported(10, P('§4.1', 'FAR executes 10 actions between replans on LIBERO and 24 on RoboTwin 2.0'), {
      note: '10 actions on LIBERO; 24 actions on RoboTwin 2.0 (§4.1).',
    }),
    denoiseSteps: na({ note: 'Single-pass L1 action regression with no iterative denoising (§3.1).' }),
    latencyMs: reported(5.7, P('Abstract', 'median H100 latencies of 5.70 ms on LIBERO and 5.72 ms on RoboTwin 2.0'), {
      asReported: '5.70 ms',
      note: 'Hardware-accelerated I-JEPA-H (CUDA Graphs + compilation + precomputed task condition, I/O excluded); 7.81 ms E2E and 46.74 ms native eager (Table 5).',
    }),
    hardware: reported('NVIDIA H100 80GB', P('§4.1', 'one H100-80GB-HBM3 GPU at batch size 1')),
  },
  lineage: [
    {
      parent: 'light-wam',
      relation: 'inspired-by',
      delta: 'Further strips away training-time future prediction and visual fine-tuning beyond Light-WAM direct regression.',
      sources: [P('§2.2', 'Light-WAM directly regresses actions, with future prediction and visual fine-tuning during training')],
    },
  ],
  evals: [
    {
      benchmark: 'libero',
      protocol: 'libero/avg-4-suites',
      metric: 'success-rate',
      value: 98.5,
      trials: 2000,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'FAR (I-JEPA-H)',
      conditions: { training: 'multi-suite' },
      sources: [P('§4.2', 'FAR (I-JEPA-H) reaches an average SR of 98.50%')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/long',
      metric: 'success-rate',
      value: 96,
      trials: 500,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'FAR (I-JEPA-H)',
      conditions: { training: 'multi-suite' },
      sources: [P('§4.2', 'FAR (I-JEPA-H) achieves 96.00% SR on LIBERO Long')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 60,
      trials: 20,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'FAR (I-JEPA-H)',
      claim: 'Unitree G1 grasps a moving cup from a 6.0 cm/s conveyor belt in 12 of 20 trials.',
      sources: [P('§4.3, Table 4', 'achieves 80%, 70%, and 60% SR at 3.0, 4.5, and 6.0 cm/s')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2612.07966',
    project: 'https://haodong2000.github.io/FAR/',
  },
  lastVerified: '2026-12-12',
})
