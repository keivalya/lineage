import { defineBenchmark, src } from '@/schema/define'

const PERTURBATIONS = src('fei2025liberoplus', 'Abstract', 'controlled perturbations across seven dimensions')
const SIZE = src('fei2025liberoplus', '§6.1', 'The resulting benchmark comprises 10,030 tasks')
const TOTAL = src('fei2025liberoplus', 'Table 2', 'Camera Robot Language Light Background Noise Layout Total')
const PLUS_DATA = src('fei2025liberoplus', '§6.2', 'an extensive training dataset comprising over 20,000 successful trajectories')
const VLAEVAL = src('allenai2026vlaevalprotocols', 'libero_plus.md', 'overall_score = arithmetic mean of the 7 perturbation dimensions')
const AUDIT = src('jiang2026what', '§2.2', 'their changed inputs fall outside the benchmark’s training distribution')

export default defineBenchmark({
  id: 'libero-plus',
  name: 'LIBERO-Plus',
  aliases: ['LIBERO Plus', 'LIBERO+'],
  kind: 'sim',
  summary:
    'Robustness extension of LIBERO that perturbs camera, robot initial state, language, light, background, sensor noise and object layout across 10,030 tasks.',
  protocols: [
    {
      id: 'libero-plus/total',
      label: 'Total over seven perturbation dimensions',
      definition:
        'Overall success on the LIBERO-Plus benchmark as given in the Total column of the paper’s Table 2, alongside the seven per-dimension scores. The training condition records whether the policy also trained on LIBERO-Plus data.',
      metric: { id: 'success-rate', label: 'Success rate', unit: '%', range: [0, 100], higherIsBetter: true },
      conditions: [{ key: 'training', label: 'Training data', values: ['libero-only', 'libero-plus-data', 'not-stated'] }],
      comparable: true,
      pitfalls: [
        'The paper’s Total is not the unweighted mean of the seven dimension scores (OpenVLA: 15.6 against 16.3), while the vla-eval leaderboard uses the unweighted mean; check which a number is.',
        'Policies fine-tuned on the 20,000-plus LIBERO-Plus training trajectories are not comparable with policies trained only on LIBERO.',
        'Entries that report fewer than seven dimensions have no total.',
        'Perturbed inputs fall outside LIBERO’s training distribution, so drops mix weak generalization with overfitting.',
        'LIBERO-Plus and LIBERO-PRO use different perturbations and are separate benchmarks.',
      ],
      sources: [PERTURBATIONS, SIZE, TOTAL, PLUS_DATA, VLAEVAL, AUDIT],
    },
  ],
  links: {
    paper: 'https://arxiv.org/abs/2510.13626',
    project: 'https://sylvestf.github.io/LIBERO-plus/',
    code: 'https://github.com/sylvestf/LIBERO-plus',
  },
  sources: [PERTURBATIONS, SIZE],
  lastVerified: '2026-11-28',
})
