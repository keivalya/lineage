import { defineBenchmark, src } from '@/schema/define'

const NO_TASK_SET = src('jiang2026what', '§1', 'there is no agreed-upon real-world task set to evaluate on')
const NOT_SCALABLE = src('li2024evaluating', 'Abstract', 'real-world evaluation of such policies is not scalable and faces reproducibility challenges')
const PARTIAL_GROOT = src('nvidia2025gr00t', '§4.3: Evaluation Protocol', 'we employ a partial scoring system')
const PARTIAL_SIMPLER = src('li2024evaluating', 'Table V', 'We report both the final success rate (“Success”) along with partial success')

export default defineBenchmark({
  id: 'real-world',
  name: 'Real-world evaluations',
  aliases: ['real robot evaluation', 'author-reported real-world results'],
  kind: 'real',
  summary:
    'Container for results that model authors report on their own physical robots and tasks; kept off shared rankings because no two papers use the same setup.',
  protocols: [
    {
      id: 'real-world/author-reported',
      label: 'Author-reported real-world result',
      definition:
        'A success rate or task score that a model’s authors report on their own real-robot tasks. Robots, tasks, objects, trial counts and scoring rules differ between papers, so results are never comparable across papers.',
      metric: { id: 'reported', label: 'Reported score', unit: '%', range: [0, 100], higherIsBetter: true },
      comparable: false,
      pitfalls: [
        'Each paper chooses its own robots, tasks, objects and trial counts, and there is no agreed real-world task set, so numbers from different papers measure different things.',
        'Scoring rules differ: some papers give partial credit for completed stages or report grasp success, while others count only full task success.',
        'Real-world evaluations do not scale and are hard to reproduce, which is why simulated proxies such as SimplerEnv exist.',
      ],
      sources: [NO_TASK_SET, NOT_SCALABLE, PARTIAL_GROOT, PARTIAL_SIMPLER],
    },
  ],
  links: {},
  sources: [NO_TASK_SET, NOT_SCALABLE],
  lastVerified: '2026-11-28',
})
