import { defineBenchmark, src } from '@/schema/define'

const SUCCESS = { id: 'success-rate', label: 'Success rate', unit: '%' as const, range: [0, 100] as [number, number], higherIsBetter: true }

const PAPER_ATOMIC = src('nasiriany2024robocasa', '§V-A', 'Generated-3000: A dataset of 72,000 demonstrations synthesized by MimicGen across 24 atomic tasks')
const PAPER_ROBOT = src('nasiriany2024robocasa', '§V-A', 'specifically on a Franka Panda robot with an Omron mobile base')
const PAPER_EVAL = src('nasiriany2024robocasa', '§V-A', 'we evaluate the model performance across 50 trials across five fixed evaluation scenes')
const PAPER_DATA_SOURCE = src('nasiriany2024robocasa', '§V-A', 'The overall performance on human data is 28.8% success rate')
const AUDIT_RSS24 = src('jiang2026what', 'App. A.1', 'We train one probe per task on 50 human demonstrations')
const GROOT_KITCHEN = src('nvidia2025gr00t', '§4.1', 'We focus on 24 “atomic” tasks')
const GROOT_GR1 = src('nvidia2025gr00t', '§4.1', 'We model a total of 18 rearrangement tasks')
const GROOT_EVAL = src('nvidia2025gr00t', '§4.3: Evaluation Protocol', 'taking the maximum score of the last 5 checkpoints')
const GROOT_DEMOS = src('nvidia2025gr00t', '§4.4', 'we post-train using 30, 100, and 300 demonstrations per task')
const VLAEVAL = src('allenai2026vlaevalprotocols', 'robocasa.md', 'Scores across different budgets are not directly comparable')
const VLAEVAL_SPLIT = src('allenai2026vlaevalprotocols', 'robocasa.md', 'Scores across embodiments are not directly comparable')

const SEPARATE = 'The kitchen and GR-1 tabletop protocols use different robots and tasks; never average them, and route results on the RoboCasa365 successor elsewhere.'

export default defineBenchmark({
  id: 'robocasa',
  name: 'RoboCasa',
  aliases: ['RoboCasa kitchen', 'RoboCasa benchmark'],
  kind: 'sim',
  summary:
    'Simulated household-kitchen benchmark from UT Austin and NVIDIA with 120 kitchen scenes, 25 atomic and 75 composite tasks, and MimicGen-generated demonstrations.',
  protocols: [
    {
      id: 'robocasa/atomic-24',
      label: 'Kitchen atomic tasks (24)',
      definition:
        'Mean success over the 24 atomic kitchen tasks (all atomic tasks except navigation) with a Franka Panda on a mobile base, on unseen object instances in fixed evaluation scenes. Conditions record demonstrations per task and whether they are human or MimicGen-generated.',
      metric: SUCCESS,
      conditions: [
        { key: 'demos', label: 'Demonstrations per task', values: ['30', '50', '100', '300', '3000', 'other', 'not-stated'] },
        { key: 'demo-source', label: 'Demonstration source', values: ['human', 'mimicgen', 'mixed', 'not-stated'] },
      ],
      comparable: true,
      pitfalls: [
        'Demonstration budgets range from 30 to 3,000 per task across papers; compare only equal budgets.',
        'Data source matters: the RoboCasa paper reports 28.8% with 50 human demonstrations per task and 47.6% with 3,000 MimicGen demonstrations.',
        'Evaluation details differ: the RoboCasa paper uses 50 trials per task across five scenes, while GR00T N1 reports 100 trials and the best of the last five checkpoints.',
        'Subsets, supersets or relabelled task sets are not comparable with the 24-task mean.',
        SEPARATE,
      ],
      sources: [PAPER_ATOMIC, PAPER_ROBOT, PAPER_EVAL, PAPER_DATA_SOURCE, AUDIT_RSS24, GROOT_KITCHEN, GROOT_EVAL, GROOT_DEMOS, VLAEVAL, VLAEVAL_SPLIT],
    },
    {
      id: 'robocasa/gr1-tabletop-24',
      label: 'GR-1 tabletop tasks (24)',
      definition:
        'Mean success over the 24 Fourier GR-1 humanoid tabletop tasks introduced with GR00T N1 (18 rearrangement and 6 place-and-close tasks), 100 trials per task, taking the maximum of the last five checkpoints. The demos condition records demonstrations per task.',
      metric: SUCCESS,
      conditions: [
        { key: 'demos', label: 'Demonstrations per task', values: ['30', '100', '300', '1000', 'other', 'not-stated'] },
      ],
      comparable: true,
      pitfalls: [
        'Scores at different demonstration budgets are not comparable.',
        'Lower trial counts, a single checkpoint or partial task coverage break comparability with the 24-task mean.',
        SEPARATE,
      ],
      sources: [GROOT_GR1, GROOT_EVAL, GROOT_DEMOS, VLAEVAL, VLAEVAL_SPLIT],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2406.02523',
    project: 'https://robocasa.ai',
  },
  sources: [
    src('nasiriany2024robocasa', 'Fig. 1', 'including 120 kitchen scenes and 2,500+ 3D objects'),
    src('nasiriany2024robocasa', '§I', 'The first 25 are atomic tasks'),
  ],
  lastVerified: '2026-11-28',
})
