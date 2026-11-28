import { defineBenchmark, src } from '@/schema/define'

const SUCCESS = { id: 'success-rate', label: 'Success rate', unit: '%' as const, range: [0, 100] as [number, number], higherIsBetter: true }
const TRAINING = [{ key: 'training', label: 'Training regime', values: ['per-suite', 'multi-suite', 'not-stated'] }]

const PAPER_SUITES = src('liu2023libero', '§4.2', 'LIBERO-SPATIAL, LIBERO-OBJECT, and LIBERO-GOAL all have 10 tasks')
const PAPER_LONG = src('liu2023libero', '§4.2', 'we split LIBERO-100 into 90 short-horizon tasks (LIBERO-90) and 10 long-horizon tasks')
const PAPER_DEMOS = src('liu2023libero', '§4.4', 'we provide 50 trajectories of high-quality demonstrations for every single task')
const AUDIT_PROTOCOL = src('jiang2026what', 'App. A.1', 'evaluate under the official protocol with 50 trials per task and 500 per suite')
const AUDIT_PER_SUITE = src('jiang2026what', 'App. A.1', 'Training one model per suite is standard practice')
const AUDIT_SHORTCUT = src('jiang2026what', '§3, Table 1', 'the probe performs within one percentage point of the best published result')
const AUDIT_SIGNIFICANCE = src('jiang2026what', '§1, Fig. 3', 'only 19.8% and 19.7% of SOTA claims, respectively, are provably significant')
const AUDIT_CHECKPOINT = src('jiang2026what', 'App. A.1, Table 2', 'Keeping the checkpoint that scores best on it is therefore selection on the test set')
const AUDIT_HARDWARE = src('jiang2026what', 'App. B.2, Table 10', 'changing CPU hardware broke bitwise determinism and sometimes changed the final outcome')
const HARNESS_PITFALL = src('choi2026vlaeval', '§I', 'a single undocumented parameter can shift success rates by up to 55 percentage points')
const HARNESS_SCOPE = src('choi2026vlaeval', '§III-A', 'LIBERO: 4 suites × 10 tasks × 50 episodes (2,000 total)')
const PRO_MEMORIZATION = src('zhou2025liberopro', '§1', 'the evaluation tasks are identical to the training tasks')
const PLUS_DROP = src('fei2025liberoplus', 'Abstract', 'performance dropping from 95% to below 30% under modest perturbations')
const PLUS_MIXED = src('fei2025liberoplus', '§2.2', 'OpenVLA-OFT_m (mix-sft version, trained on all 4 suites)')
const VLAEVAL = src('allenai2026vlaevalprotocols', 'libero.md')

const COMMON_PITFALLS = [
  'A 0.09B DINOv2 probe with no language encoder scores within one point of the best published result on three of the four suites.',
  'Only 19.8% of reported state-of-the-art gains on LIBERO are provably significant from the published averages.',
  'There is no validation split, so reporting the best checkpoint selects on the test set; best and final checkpoints of one probe differed by 0.6 to 4.4 points.',
  'Single undocumented evaluation settings, such as the proprioceptive state source or the action mode, have moved LIBERO scores by up to 55 points.',
  'Test tasks are the training tasks with small changes in initial state, so high scores can reflect memorized trajectories; camera or initial-pose perturbations drop scores from about 95% to below 30%.',
  'Some papers fine-tune one policy per suite and others one policy on all suites; record which in the training condition.',
  'Reduced demonstration budgets, such as 10 per task, are not comparable with the standard 50 per task.',
  'Closed-loop rollouts are not bitwise reproducible across CPUs or GPUs, so reruns of one checkpoint can differ.',
]

const COMMON_SOURCES = [
  PAPER_DEMOS,
  AUDIT_PROTOCOL,
  AUDIT_PER_SUITE,
  AUDIT_SHORTCUT,
  AUDIT_SIGNIFICANCE,
  AUDIT_CHECKPOINT,
  AUDIT_HARDWARE,
  HARNESS_PITFALL,
  PRO_MEMORIZATION,
  PLUS_DROP,
  PLUS_MIXED,
  VLAEVAL,
]

const suite = (id: string, label: string, scope: string, sources = [PAPER_SUITES]) => ({
  id: `libero/${id}`,
  label,
  definition: `Success rate over the ${scope}, 50 rollouts per task, after fine-tuning on the suite's 50 human demonstrations per task. The training condition records whether one policy was trained per suite or across suites.`,
  metric: SUCCESS,
  setting: 'fine-tuned' as const,
  conditions: TRAINING,
  comparable: true,
  pitfalls: COMMON_PITFALLS,
  sources: [...sources, ...COMMON_SOURCES],
})

export default defineBenchmark({
  id: 'libero',
  name: 'LIBERO',
  aliases: ['LIBERO benchmark', 'LIBERO sim'],
  kind: 'sim',
  summary:
    'Simulated language-conditioned tabletop manipulation benchmark from UT Austin with 130 tasks in four suites, widely used to compare fine-tuned VLAs.',
  protocols: [
    suite('spatial', 'LIBERO-Spatial', '10 LIBERO-Spatial tasks (500 episodes)'),
    suite('object', 'LIBERO-Object', '10 LIBERO-Object tasks (500 episodes)'),
    suite('goal', 'LIBERO-Goal', '10 LIBERO-Goal tasks (500 episodes)'),
    suite('long', 'LIBERO-Long (LIBERO-10)', '10 long-horizon LIBERO-10 tasks (500 episodes)', [PAPER_LONG]),
    {
      id: 'libero/avg-4-suites',
      label: 'Average of four suites',
      definition:
        'Arithmetic mean of the Spatial, Object, Goal and Long success rates, 50 rollouts per task and 2,000 episodes in total, after fine-tuning on 50 human demonstrations per task. Valid only when all four suites are reported; LIBERO-90 is excluded.',
      metric: SUCCESS,
      setting: 'fine-tuned',
      conditions: TRAINING,
      comparable: true,
      pitfalls: [
        'The four-suite average excludes LIBERO-90 even when a paper reports it as a fifth suite.',
        'An average over fewer than four suites is not this protocol.',
        ...COMMON_PITFALLS,
      ],
      sources: [PAPER_SUITES, PAPER_LONG, HARNESS_SCOPE, ...COMMON_SOURCES],
    },
    {
      id: 'libero/90',
      label: 'LIBERO-90',
      definition:
        'Success rate over the 90 short-horizon LIBERO-90 tasks after fine-tuning on their 50 human demonstrations per task. The LIBERO paper uses this suite as pretraining data, so few papers report it.',
      metric: SUCCESS,
      setting: 'fine-tuned',
      conditions: TRAINING,
      comparable: true,
      pitfalls: [
        'LIBERO-90 is not part of the standard four-suite average.',
        'Rollouts per task are less standardized than for the four main suites; check the paper.',
        ...COMMON_PITFALLS,
      ],
      sources: [PAPER_LONG, ...COMMON_SOURCES],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2306.03310',
    project: 'https://libero-project.github.io',
    code: 'https://github.com/Lifelong-Robot-Learning/LIBERO',
  },
  sources: [src('liu2023libero', 'Abstract', 'we create four task suites (130 tasks in total)'), AUDIT_PER_SUITE],
  lastVerified: '2026-11-28',
})
