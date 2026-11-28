import { defineBenchmark, src } from '@/schema/define'

const SUCCESS = { id: 'success-rate', label: 'Success rate', unit: '%' as const, range: [0, 100] as [number, number], higherIsBetter: true }

/** Individual Google Robot tasks plus two named averages over fixed task sets. */
const GOOGLE_TASKS = [
  {
    key: 'task',
    label: 'Task or named task average',
    values: [
      'pick-coke-can',
      'move-near',
      'open-close-drawer',
      'open-drawer',
      'close-drawer',
      'open-top-drawer-place-apple',
      'avg-3-coke-near-drawer',
      'avg-4-coke-near-drawer-apple',
    ],
  },
]

/** The four WidowX tasks plus their named average. */
const WIDOWX_TASKS = [
  {
    key: 'task',
    label: 'Task or named task average',
    values: [
      'put-spoon-on-towel',
      'put-carrot-on-plate',
      'stack-green-on-yellow-block',
      'put-eggplant-in-basket',
      'avg-4-spoon-carrot-block-eggplant',
    ],
  },
]

const GOOGLE_TASK_DEFS = src('li2024evaluating', 'App. B', 'For the Google Robot, we adopt the following language-conditioned tasks')
const WIDOWX_TASK_DEFS = src('li2024evaluating', 'App. B', 'For the WidowX + Bridge (with WidowX-250 6DOF robot), we adopt the following tasks')
const VISUAL_MATCHING = src('li2024evaluating', '§IV-B, Fig. 5', 'Visual Matching consists of (1) green screening')
const VARIANT_AGG = src('li2024evaluating', 'App. C-C', 'background, lighting, distractors, and table texture')
const RECOMMEND_VM = src('li2024evaluating', '§VI-B', 'we recommend SIMPLER-“Visual Matching” as the default')
const GRASP = src('li2024evaluating', 'Table V', 'We report both the final success rate (“Success”) along with partial success')
const VLAEVAL = src('allenai2026vlaevalprotocols', 'simpler_env.md')
const SEPARATE = src('choi2026vlaeval', '§IV-A', 'SimplerEnv spans three incomparable robot configurations')
const GROOT_FORK = src('choi2026vlaeval', '§III-B', 'this field exists only in an internal simulator fork, not in official SimplerEnv')
const STEP_LIMITS = src('jiang2026what', 'Table 4 caption', 'Several of these policies report under longer, easier episode step limits')
const SIGNIFICANCE = src('jiang2026what', '§1, Fig. 3', 'only 19.8% and 19.7% of SOTA claims, respectively, are provably significant')
const DATA_SOURCE = src('jiang2026what', '§6', 'Together they reach 94.8% (91/96)')
const IN_DIST = src('jiang2026what', '§5, Fig. 4', 'any drop shows overfitting rather than weak generalization')
const GRID_24 = src('jiang2026what', 'App. A.3', 'each task has only 24 trials')

const COMMON_PITFALLS = [
  'Google Robot visual matching, Google Robot variant aggregation and WidowX visual matching are separate protocols; never average across them.',
  'Report final task success, not the partial grasp success that the SimplerEnv paper also tabulates.',
  'Some policies are evaluated with longer episode step limits than the standard, which makes tasks easier.',
]

const GOOGLE_PITFALLS = [
  'Both a three-task average (Pick Coke Can, Move Near, Open/Close Drawer) and a four-task average adding Open Top Drawer and Place Apple are common; the task condition names which.',
  'Pick Coke Can averages three can orientations; Open/Close Drawer averages opening and closing three drawers.',
  'Models can depend on inputs missing from the official simulator: GR00T needs an end-effector pose field found only in an internal fork, and scores 0% without it.',
  ...COMMON_PITFALLS,
]

export default defineBenchmark({
  id: 'simplerenv',
  name: 'SimplerEnv',
  aliases: ['SIMPLER', 'Simpler Env', 'SimplerEnv benchmark'],
  kind: 'sim',
  summary:
    'Simulated replicas of the Google Robot (RT series) and WidowX BridgeData V2 setups, built so policies trained on real data can be ranked in simulation.',
  protocols: [
    {
      id: 'simplerenv/google-vm',
      label: 'Google Robot, visual matching',
      definition:
        'Success rate of a policy trained on real Google Robot data, evaluated in the visual-matching Google Robot environments (green-screened real backgrounds, matched textures, results averaged over tuned arm colours). The task condition gives the single task or the named task average.',
      metric: SUCCESS,
      conditions: GOOGLE_TASKS,
      comparable: true,
      pitfalls: GOOGLE_PITFALLS,
      sources: [GOOGLE_TASK_DEFS, VISUAL_MATCHING, GRASP, VLAEVAL, SEPARATE, GROOT_FORK, STEP_LIMITS],
    },
    {
      id: 'simplerenv/google-va',
      label: 'Google Robot, variant aggregation',
      definition:
        'Success rate of a policy trained on real Google Robot data, averaged over simulated environment variants that change background, lighting, distractors and table texture. The task condition gives the single task or the named task average.',
      metric: SUCCESS,
      conditions: GOOGLE_TASKS,
      comparable: true,
      pitfalls: [
        'Variant aggregation tracks real-world rankings less well than visual matching, which the SimplerEnv authors recommend as the default.',
        ...GOOGLE_PITFALLS,
      ],
      sources: [GOOGLE_TASK_DEFS, VARIANT_AGG, RECOMMEND_VM, GRASP, VLAEVAL, SEPARATE, GROOT_FORK, STEP_LIMITS],
    },
    {
      id: 'simplerenv/widowx-vm',
      label: 'WidowX + Bridge, visual matching',
      definition:
        'Success rate of a policy trained on real WidowX BridgeData V2 data on the four visual-matching WidowX tasks, each a fixed grid of 24 initial configurations. The task condition gives the single task or the four-task average.',
      metric: SUCCESS,
      conditions: WIDOWX_TASKS,
      comparable: true,
      pitfalls: [
        'Each task has only 24 trials, so one episode moves a task score by about 4 points, and only 19.7% of reported gains are provably significant.',
        'Training data is unrestricted: per-task 22M policies trained on 120 scripted simulator demonstrations beside the test grid reached 94.8% on the four-task average.',
        'Resampling block and arm start poses within the training distribution lowered stack-task success for all four policies tested.',
        ...COMMON_PITFALLS,
      ],
      sources: [WIDOWX_TASK_DEFS, VISUAL_MATCHING, GRASP, VLAEVAL, SEPARATE, STEP_LIMITS, SIGNIFICANCE, DATA_SOURCE, IN_DIST, GRID_24],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2405.05941',
    project: 'https://simpler-env.github.io',
  },
  sources: [
    src('li2024evaluating', '§V', 'for commonly used real robot evaluation setups: the Google Robot from the RT series'),
  ],
  lastVerified: '2026-11-28',
})
