import { defineBenchmark, src } from '@/schema/define'

const SUCCESS = { id: 'success-rate', label: 'Success rate', unit: '%' as const, range: [0, 100] as [number, number], higherIsBetter: true }

const CONDITIONS = [
  { key: 'training', label: 'Training regime', values: ['single-task', 'multi-task', 'not-stated'] },
  {
    key: 'demos',
    label: 'Demonstrations per task',
    values: ['50-clean', '50-clean-500-randomized', 'other', 'not-stated'],
  },
  { key: 'tasks', label: 'Task coverage', values: ['all-50', 'subset'] },
]

const PAPER_PROTOCOL = src('chen2025robotwin', '§4.5', 'For each task, 50 clean expert demonstrations are used for training')
const PAPER_EASY_HARD = src('chen2025robotwin', '§4.5', 'tested with 100 rollouts under two conditions: Easy (clean) and Hard')
const LEADERBOARD = src('robotwin2026leaderboard', 'Benchmark Setting', 'Co-train and Single-task SFT share one board')
const LEADERBOARD_DATA = src('robotwin2026leaderboard', 'Benchmark Setting', 'Training data is fixed to 50 demo_clean trajectories × 50 tasks')
const LEADERBOARD_POLICY = src('robotwin2026leaderboard', 'Submission & listing policy', 'a model must provide publicly released code, publicly released weights')
const AUDIT_PROTOCOL = src('jiang2026what', 'App. A.1', 'we use 50 demonstrations collected in the clean environment and 500')
const VLAEVAL_MIXED = src('allenai2026vlaevalprotocols', 'robotwin_v2.md', 'clean + domain-randomized demos, where Hard becomes in-distribution')
const VLAEVAL_SUBSETS = src('allenai2026vlaevalprotocols', 'robotwin_v2.md', 'only ~31 of 395 rows were mutually comparable')

const PITFALLS = [
  'Training on domain-randomized demonstrations makes the randomized setting in-distribution, so clean-only and clean-plus-randomized results are not comparable.',
  'The paper trains single-task policies on 50 clean demonstrations per task, while many later papers train one multi-task policy on 50 clean plus 500 randomized demonstrations per task.',
  'Papers report subsets of 3 to 50 tasks, and self-reported numbers sometimes disagree with official reproductions; one curation found only about 31 of 395 rows mutually comparable.',
  'The official leaderboard ranks single-task and co-trained models on one board and lists only models with public code, weights and a report.',
]

const SOURCES = [PAPER_PROTOCOL, PAPER_EASY_HARD, LEADERBOARD, LEADERBOARD_DATA, LEADERBOARD_POLICY, AUDIT_PROTOCOL, VLAEVAL_MIXED, VLAEVAL_SUBSETS]

export default defineBenchmark({
  id: 'robotwin-2',
  name: 'RoboTwin 2.0',
  aliases: ['RoboTwin2', 'RoboTwin 2', 'RoboTwin2.0'],
  kind: 'sim',
  summary:
    'Simulated bimanual manipulation benchmark of 50 dual-arm tasks with strong domain randomization, scored separately in clean and randomized scenes.',
  protocols: [
    {
      id: 'robotwin-2/clean',
      label: 'Clean (Easy)',
      definition:
        'Mean success over the 50 RoboTwin 2.0 tasks on the Aloha-AgileX embodiment, 100 trials per task in the clean evaluation setting. Conditions record the training regime, the demonstrations per task and whether all 50 tasks were evaluated.',
      metric: SUCCESS,
      conditions: CONDITIONS,
      comparable: true,
      pitfalls: PITFALLS,
      sources: SOURCES,
    },
    {
      id: 'robotwin-2/randomized',
      label: 'Randomized (Hard)',
      definition:
        'Mean success over the 50 RoboTwin 2.0 tasks on the Aloha-AgileX embodiment, 100 trials per task in the domain-randomized setting with clutter, lighting, texture and table-height changes. Conditions record the training regime, the demonstrations per task and whether all 50 tasks were evaluated.',
      metric: SUCCESS,
      conditions: CONDITIONS,
      comparable: true,
      pitfalls: PITFALLS,
      sources: SOURCES,
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2506.18088',
    project: 'https://robotwin-platform.github.io',
  },
  sources: [src('chen2025robotwin', 'Fig. 1', 'integrating an expert data generation pipeline with a 50-task benchmark')],
  lastVerified: '2026-11-28',
})
