import { defineBenchmark, src } from '@/schema/define'

const AVG_LEN = { id: 'avg-len', label: 'Average length', unit: 'tasks' as const, range: [0, 5] as [number, number], higherIsBetter: true }

const ENVS = src('mees2021calvin', '§III-C.1', 'CALVIN offers three combinations of training and test environments')
const CHAINS = src('mees2021calvin', '§III-C.2', 'compute valid sequences consisting of five sequential tasks')
const CHAINS_1000 = src('mees2021calvin', '§III-C.2', 'arrive at 1000 unique instruction chains')
const ATC = src('jiang2026what', '§5', 'scored as the average number completed (ATC)')
const POSES = src('jiang2026what', '§5', 'the released scene-D evaluation fixes them at the same poses')
const SHORTCUT = src('jiang2026what', '§3', 'the probe matches the performance of widely-used policies but not the current best')
const SEGMENTS = src('jiang2026what', 'App. A.1', 'a segment often begins partway through the motion')
const VLAEVAL = src('allenai2026vlaevalprotocols', 'calvin.md')
const HARNESS = src('choi2026vlaeval', '§IV-A', 'CALVIN ABC→D and ABCD→D splits are not comparable')

const COMMON_PITFALLS = [
  'ABC→D, ABCD→D and D→D are different protocols; the last two train on the test environment, so never rank them together.',
  'The metric is the average number of completed tasks in a five-task chain (0 to 5), not a success rate; per-chain-length success rates alone do not give it.',
  'Note any deviation from the 1,000 official evaluation chains.',
  'Note whether training used only the language-annotated segments or all of the play data.',
  'A task-id probe with no language encoder matches widely used policies, though not the best ones.',
]

const COMMON_SOURCES = [CHAINS, CHAINS_1000, ATC, SHORTCUT, VLAEVAL, HARNESS]

export default defineBenchmark({
  id: 'calvin',
  name: 'CALVIN',
  aliases: ['Composing Actions from Language and Vision', 'CALVIN benchmark'],
  kind: 'sim',
  summary:
    'Simulated long-horizon, language-conditioned Franka Panda benchmark from the University of Freiburg with four environments and 34 tasks chained five at a time.',
  protocols: [
    {
      id: 'calvin/abc-d',
      label: 'ABC→D',
      definition:
        'Train on environments A, B and C and evaluate in the unseen environment D on the 1,000 official five-instruction chains; report the average number of chained tasks completed (0 to 5).',
      metric: AVG_LEN,
      comparable: true,
      pitfalls: [
        'Block start poses in the released environment-D evaluation are fixed; resampling them within the training range cut average length by 0.50 to 1.03 for three policies.',
        ...COMMON_PITFALLS,
      ],
      sources: [ENVS, POSES, ...COMMON_SOURCES],
    },
    {
      id: 'calvin/abcd-d',
      label: 'ABCD→D',
      definition:
        'Train on all four environments A, B, C and D and evaluate in environment D on the 1,000 official five-instruction chains; report the average number of chained tasks completed (0 to 5).',
      metric: AVG_LEN,
      comparable: true,
      pitfalls: COMMON_PITFALLS,
      sources: [ENVS, ...COMMON_SOURCES],
    },
    {
      id: 'calvin/d-d',
      label: 'D→D',
      definition:
        'Train and evaluate in environment D on the 1,000 official five-instruction chains; report the average number of chained tasks completed (0 to 5).',
      metric: AVG_LEN,
      comparable: true,
      pitfalls: [
        'Training segments often start partway through a motion, which can make D→D score lower than ABC→D for simple policies.',
        ...COMMON_PITFALLS,
      ],
      sources: [ENVS, SEGMENTS, ...COMMON_SOURCES],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2112.03227',
    project: 'http://calvin.cs.uni-freiburg.de',
  },
  sources: [
    src('mees2021calvin', 'Abstract', 'an open-source simulated benchmark to learn long-horizon language-conditioned tasks'),
    src('mees2021calvin', '§III-A.2', 'We define 34 specific tasks'),
  ],
  lastVerified: '2026-11-28',
})
