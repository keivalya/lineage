import { defineBenchmark, src } from '@/schema/define'

const SUCCESS = { id: 'success-rate', label: 'Success rate', unit: '%' as const, range: [0, 100] as [number, number], higherIsBetter: true }

const PERACT_TASKS = src('shridhar2022perceiver', '§4.1', 'There are a total of 249 variations across 18 tasks')
const PERACT_EVAL = src('shridhar2022perceiver', '§4.1', '25 evaluation episodes per task (25 × 18 = 450 total episodes)')
const PERACT_DEMOS = src('shridhar2022perceiver', '§4.1', 'for agents trained with n = 10, 100 demonstrations per task')
const PERACT_MULTI = src('shridhar2022perceiver', '§4.1', 'evaluate the performance of a single multi-task agent trained on all tasks and variants')
const VLAEVAL = src('allenai2026vlaevalprotocols', 'rlbench.md', 'Multi-variation vs single-variation significantly affects scores')
const VLAEVAL_SUBSET = src('allenai2026vlaevalprotocols', 'rlbench.md', 'Only 18-task entries have a sortable overall score')

export default defineBenchmark({
  id: 'rlbench',
  name: 'RLBench',
  aliases: ['Robot Learning Benchmark', 'RLBench benchmark'],
  kind: 'sim',
  summary:
    'Simulated Franka Panda benchmark from Imperial College London with 100 hand-designed manipulation tasks and motion-planned demonstrations; VLA papers mostly report the 18-task PerAct subset.',
  protocols: [
    {
      id: 'rlbench/peract-18',
      label: 'PerAct 18-task subset',
      definition:
        'Mean success over the 18 RLBench tasks and 249 language-goal variations used by PerAct, 25 evaluation episodes per task (450 in total), each scored 0 or 100. Conditions record the training regime and demonstrations per task.',
      metric: SUCCESS,
      conditions: [
        { key: 'training', label: 'Training regime', values: ['multi-task', 'single-task', 'not-stated'] },
        { key: 'demos', label: 'Demonstrations per task', values: ['10', '100', 'other', 'not-stated'] },
      ],
      comparable: true,
      pitfalls: [
        'RLBench has 100 tasks; results on other task subsets are not comparable with the 18-task mean.',
        'Evaluating all variations or a single variation per task changes scores substantially.',
        'One policy per task is not comparable with one multi-task policy for all 18 tasks.',
        'PerAct reports results with both 10 and 100 demonstrations per task; the demos condition says which.',
      ],
      sources: [PERACT_TASKS, PERACT_EVAL, PERACT_DEMOS, PERACT_MULTI, VLAEVAL, VLAEVAL_SUBSET],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/1909.12271',
  },
  sources: [
    src('james2019rlbench', 'Abstract', 'The benchmark features 100 completely unique, hand-designed tasks'),
    src('james2019rlbench', '§I', 'Franka Emika Panda robot arm'),
  ],
  lastVerified: '2026-11-28',
})
