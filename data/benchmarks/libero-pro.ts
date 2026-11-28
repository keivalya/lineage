import { defineBenchmark, src } from '@/schema/define'

const DIMENSIONS = src('zhou2025liberopro', '§5.1', 'applies controlled perturbations from four perspectives')
const EPISODES = src('zhou2025liberopro', '§5.1', 'we set the number of evaluation episodes to 50 per task')
const COLLAPSE = src('zhou2025liberopro', 'Abstract', 'their performance collapses to 0.0% under our generalized setting')
const VLAEVAL = src('allenai2026vlaevalprotocols', 'libero_pro.md', 'overall_score = arithmetic mean of the 20 core cells')
const AUDIT = src('jiang2026what', '§2.2', 'their changed inputs fall outside the benchmark’s training distribution')

export default defineBenchmark({
  id: 'libero-pro',
  name: 'LIBERO-PRO',
  aliases: ['LIBERO PRO', 'LIBERO-Pro'],
  kind: 'sim',
  summary:
    'Perturbed version of LIBERO that changes manipulated objects, initial positions, instructions, tasks and environments to test whether high LIBERO scores reflect memorization.',
  protocols: [
    {
      id: 'libero-pro/core-20',
      label: 'Mean of 20 core cells',
      definition:
        'Arithmetic mean of success over the four LIBERO suites (Goal, Spatial, Long, Object) crossed with five conditions (original, object, position, semantic instruction, task), 50 episodes per task; the environment perturbation is excluded.',
      metric: { id: 'success-rate', label: 'Success rate', unit: '%', range: [0, 100], higherIsBetter: true },
      comparable: true,
      pitfalls: [
        'The LIBERO-PRO paper reports per-suite, per-perturbation results without one aggregate; this 20-cell mean is the vla-eval leaderboard’s definition.',
        'Entries missing any of the 20 cells have no mean, and extra perturbation types such as augmented language or vision are excluded.',
        'Models above 90% on standard LIBERO can fall to 0% under some perturbations, so per-cell results matter more than the mean.',
        'Perturbed inputs fall outside LIBERO’s training distribution, so drops mix weak generalization with overfitting.',
      ],
      sources: [DIMENSIONS, EPISODES, COLLAPSE, VLAEVAL, AUDIT],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2510.03827',
    code: 'https://github.com/Zxy-MLlab/LIBERO-PRO',
  },
  sources: [src('zhou2025liberopro', 'Abstract', 'systematically evaluates model performance under reasonable perturbations across four dimensions'), COLLAPSE],
  lastVerified: '2026-11-28',
})
