import { defineModel, reported, src } from '@/schema/define'

const P = (locator: string, quote?: string) => src('sidorov2026greenwam', locator, quote)

export default defineModel({
  id: 'greenwam',
  name: 'GreenWAM',
  aliases: ['Green-WAM', 'GreenWAM 4B'],
  org: ['sber-robotics'],
  date: reported('2026-10-13', P('arXiv v1')),
  tier: 'C',
  facets: {
    class: { primary: 'wam', also: ['world-model-adjacent'] },
    wamPattern: reported(
      [{ pattern: 'joint-generation', actionEncoding: 'separate-head', planSpace: 'latents' }],
      P('§6.1', 'action tokens move to a dedicated transformer while video tokens remain in the generator'),
    ),
    actionRep: reported(
      { primary: 'joint-video-action', also: ['flow-matching'] },
      P('§4.3', 'robotics stage trains all seven modes with the rectified-flow objective'),
    ),
    backbone: reported(
      { family: 'unified-multimodal', name: 'Cosmos3-Edge (4B)', ref: 'cosmos3-edge' },
      P('§3.1', 'We initialize GreenWAM from the released Cosmos 3 Edge 4B checkpoint'),
    ),
    memory: reported(['frame-history'], P('§3.4', 'generator receives four RGB anchors; ours sit at the same fixed positions')),
  },
  summary: 'Cross-embodiment robotics world foundation model built on Cosmos 3 Edge 4B mapping 20 robot families into a 79-slot anatomical action space for prediction and distilled 28.3 Hz humanoid control.',
  delta: 'Moves Sber Robotics from staged VLM-based Green-VLA to a unified Cosmos 3 Edge world foundation model with a 79-slot anatomical action space.',
  architecture: {
    components: [],
    edges: [],
    systems: [],
    totalParams: reported(4_000_000_000, P('§3.1', 'We initialize GreenWAM from the released Cosmos 3 Edge 4B checkpoint'), {
      asReported: '4B',
      confidence: 'medium',
      note: 'Base world-model checkpoint initialized from Cosmos 3 Edge 4B; adapted policies copy the generator tower into a split action expert (§6.1).',
    }),
  },
  inference: {
    chunk: reported(16, P('§6.5', 'GreenWAM, its distilled student and the Cosmos 3 Edge policy predict 16 actions per call'), {
      note: '16 steps on Green humanoid and RoboTwin 2.0 (App. B.5); 20 steps (execute 10) on CALVIN.',
    }),
    denoiseSteps: reported(1, P('§6.4', 'Distillation then replaces the four guided denoising steps with one consistency step'), {
      confidence: 'medium',
      note: '1 step for the consistency-distilled student; teacher uses 4 guided steps (humanoid/CALVIN) or 8 steps (RoboTwin 2.0).',
    }),
    latencyMs: reported(35.4, P('§6.4', 'distilled policy answers in 35.4 ms, 3.8 times faster than the optimized teacher'), {
      asReported: '35.4 ms',
      note: 'Distilled 1-step student median latency on RTX 4090 (28.3 Hz); optimized teacher is 134.6 ms (Table 10).',
    }),
    hardware: reported('NVIDIA RTX 4090', P('§6.4, Fig. 15', 'Policy inference latency on one NVIDIA RTX 4090')),
  },
  lineage: [
    {
      parent: 'green-vla',
      relation: 'successor',
      delta: 'Transitions Sber Robotics unified cross-embodiment interface from a staged VLA to a joint video-action world foundation model.',
      sources: [P('§2', 'Green-VLA uses a unified, embodiment-aware action interface')],
    },
    {
      parent: 'cosmos3-edge',
      relation: 'built-on',
      delta: 'Retrains Cosmos 3 Edge 4B across 20 robot families in a shared 79-slot anatomical space and splits an action expert.',
      sources: [P('§3.1', 'initialize GreenWAM from the released Cosmos 3 Edge 4B checkpoint')],
    },
  ],
  evals: [
    {
      benchmark: 'calvin',
      protocol: 'calvin/abc-d',
      metric: 'avg-len',
      value: 4.64,
      trials: 1000,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      sources: [P('§6.3.2, Table 12', 'GreenWAM completes 4.64 instructions per chain on average')],
    },
    {
      benchmark: 'libero',
      protocol: 'libero/avg-4-suites',
      metric: 'success-rate',
      value: 97.4,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      conditions: { training: 'multi-suite' },
      sources: [P('§6.3.4, Table 14', 'With one policy, GreenWAM is close to the dedicated policies on LIBERO')],
    },
    {
      benchmark: 'real-world',
      protocol: 'real-world/author-reported',
      metric: 'reported',
      value: 95.6,
      trials: 45,
      setting: 'fine-tuned',
      reportedBy: 'authors',
      variant: 'teacher (ID)',
      claim: 'Green humanoid packing task achieves 95.6% in-distribution and 84.0% out-of-distribution instruction success (distilled student: 91.1% ID, 80.0% OOD).',
      sources: [P('§6.5, Fig. 17', 'GreenWAM succeeds in 95.6% of ID and 84.0% of OOD trials')],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2610.18774',
    project: 'https://greenvla.github.io/GreenWAM',
  },
  lastVerified: '2026-12-12',
})
